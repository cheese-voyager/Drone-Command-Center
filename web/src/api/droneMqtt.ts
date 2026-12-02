import mqtt, { type MqttClient } from "mqtt";
import type { CommandName, CommandResponse, DropRecord, DroneStatus, MqttInfo } from "../types";

export type { CommandName, CommandResponse, DroneStatus, DropRecord, MqttInfo };

export interface DroneClientOptions {
  apiUrl: string;
  username?: string;
  password?: string;
  brokerHost?: string;
}

export interface DroneClient {
  info: MqttInfo;
  onStatus(cb: (status: DroneStatus) => void): void;
  onOnline(cb: (online: boolean) => void): void;
  onDrop(cb: (drop: DropRecord) => void): void;
  onConnection(cb: (connected: boolean) => void): void;
  send<T = unknown>(cmd: CommandName, body?: object, timeoutMs?: number): Promise<T>;
  close(): void;
}

export class CommandError extends Error {
  code: string;

  constructor(code: string, detail: string) {
    super(detail);
    this.name = "CommandError";
    this.code = code;
  }
}

interface PendingCommand {
  resolve: (response: CommandResponse) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

function safeJson<T>(payload: Uint8Array): T | null {
  try {
    return JSON.parse(new TextDecoder().decode(payload)) as T;
  } catch {
    return null;
  }
}

export async function createDroneClient(opts: DroneClientOptions): Promise<DroneClient> {
  const apiUrl = opts.apiUrl.trim().replace(/\/+$/, "");
  const response = await fetch(`${apiUrl}/mqtt`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`GET /mqtt gagal: HTTP ${response.status}`);

  const info = (await response.json()) as MqttInfo;
  if (!info.enabled) throw new Error("MQTT dinonaktifkan pada backend (MQTT_ENABLED=false).");
  if (!info.topics?.status || !info.topics?.online || !info.topics?.response || !info.topics?.drop_event) {
    throw new Error("Konfigurasi topic MQTT dari GET /mqtt tidak lengkap.");
  }

  const api = new URL(apiUrl);
  const host = opts.brokerHost?.trim() || (info.host === "localhost" || info.host === "127.0.0.1" ? api.hostname : info.host);
  const protocol = api.protocol === "https:" ? "wss:" : "ws:";
  const client: MqttClient = mqtt.connect(`${protocol}//${host}:${info.ws_port}`, {
    username: opts.username || undefined,
    password: opts.password || undefined,
    reconnectPeriod: 2000,
    connectTimeout: 8000,
    clean: true,
  });

  const topics = info.topics;
  const statusCallbacks: Array<(status: DroneStatus) => void> = [];
  const onlineCallbacks: Array<(online: boolean) => void> = [];
  const dropCallbacks: Array<(drop: DropRecord) => void> = [];
  const connectionCallbacks: Array<(connected: boolean) => void> = [];
  const pending = new Map<string, PendingCommand>();
  let counter = 0;
  let closed = false;

  const setConnection = (connected: boolean) => connectionCallbacks.forEach((callback) => callback(connected));
  const rejectPending = (error: Error) => {
    for (const [id, command] of pending) {
      clearTimeout(command.timer);
      command.reject(error);
      pending.delete(id);
    }
  };

  client.on("connect", () => {
    setConnection(true);
    client.subscribe([topics.status, topics.online, topics.drop_event, topics.response], { qos: 1 });
  });
  client.on("reconnect", () => setConnection(false));
  client.on("offline", () => setConnection(false));
  client.on("close", () => {
    setConnection(false);
    rejectPending(new Error("Koneksi MQTT terputus sebelum perintah selesai."));
  });
  client.on("error", () => setConnection(false));

  client.on("message", (topic, payload) => {
    const text = payload.toString();
    if (topic === topics.online) {
      onlineCallbacks.forEach((callback) => callback(text.trim().toLowerCase() === "online"));
      return;
    }
    if (topic === topics.status) {
      const status = safeJson<DroneStatus>(payload);
      if (status) statusCallbacks.forEach((callback) => callback(status));
      return;
    }
    if (topic === topics.drop_event) {
      const drop = safeJson<DropRecord>(payload);
      if (drop) dropCallbacks.forEach((callback) => callback(drop));
      return;
    }
    if (topic === topics.response) {
      const result = safeJson<CommandResponse>(payload);
      if (!result || result.request_id === undefined) return;
      const id = String(result.request_id);
      const command = pending.get(id);
      if (!command) return;
      clearTimeout(command.timer);
      pending.delete(id);
      command.resolve(result);
    }
  });

  return {
    info,
    onStatus: (callback) => { statusCallbacks.push(callback); },
    onOnline: (callback) => { onlineCallbacks.push(callback); },
    onDrop: (callback) => { dropCallbacks.push(callback); },
    onConnection: (callback) => { connectionCallbacks.push(callback); callback(client.connected); },
    send<T>(cmd: CommandName, body: object = {}, timeoutMs = 5000): Promise<T> {
      if (closed) return Promise.reject(new Error("Koneksi MQTT sudah ditutup."));
      if (!info.commands_enabled) return Promise.reject(new CommandError("commands_disabled", "Perintah dinonaktifkan pada backend."));
      if (!client.connected) return Promise.reject(new CommandError("mqtt_disconnected", "Broker MQTT belum terhubung."));
      const topic = topics.commands?.[cmd];
      if (!topic) return Promise.reject(new CommandError("unknown_command", `Topic untuk perintah ${cmd} tidak tersedia pada GET /mqtt.`));

      const id = `web-${Date.now()}-${++counter}`;
      return new Promise<T>((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`Backend tidak menjawab perintah "${cmd}" dalam ${timeoutMs} ms.`));
        }, timeoutMs);
        pending.set(id, {
          timer,
          resolve: (result) => {
            if (result.ok) resolve(result.data as T);
            else reject(new CommandError(result.error?.code ?? "command_failed", result.error?.detail ?? "Perintah ditolak backend."));
          },
          reject,
        });
        client.publish(topic, JSON.stringify({ ...body, request_id: id }), { qos: 1 }, (error) => {
          if (!error) return;
          const command = pending.get(id);
          if (!command) return;
          clearTimeout(command.timer);
          pending.delete(id);
          command.reject(error);
        });
      });
    },
    close() {
      if (closed) return;
      closed = true;
      setConnection(false);
      rejectPending(new Error("Koneksi MQTT ditutup."));
      client.end(true);
    },
  };
}
