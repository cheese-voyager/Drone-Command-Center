import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { CommandName, DroneClient, DroneStatus, DropRecord } from "../api/droneMqtt";
import type { DemoClient } from "../api/demo";
import { useDrone, type DroneConnection } from "../hooks/useDrone";
import { useDrops } from "../hooks/useDrops";
import { errorMessage } from "../lib/errors";

const STORAGE_KEY = "drone-cc-connection";
const HISTORY_MAX = 240; // ~2 menit pada 2 Hz

export interface Sample {
  t: number;
  pct: number | null;
  volt: number | null;
  amp: number | null;
  alt: number | null;
  speed: number | null;
  pitch: number | null;
  roll: number | null;
  yaw: number | null;
  m: (number | null)[];
}

export interface Toast {
  id: number;
  tone: "ok" | "bad";
  text: string;
}

export type RunResult<T> = { ok: true; data: T } | { ok: false; message: string };

interface Live {
  conn: DroneConnection;
  setConn: (c: DroneConnection) => void;
  client: DroneClient | DemoClient | null;
  status: DroneStatus | null;
  backendOnline: boolean;
  stale: boolean;
  connecting: boolean;
  error: string | null;
  drops: DropRecord[];
  lastDrop: DropRecord | null;
  history: Sample[];
  trail: [number, number][];
  toasts: Toast[];
  /** Kirim perintah dan tampilkan hasilnya sebagai toast. */
  run: <T = unknown>(label: string, cmd: CommandName, body?: object) => Promise<RunResult<T>>;
  stop: () => Promise<void>;
  dismissToast: (id: number) => void;
}

const Ctx = createContext<Live | null>(null);

function loadConnection(): DroneConnection {
  const fallback: DroneConnection = {
    apiUrl: import.meta.env.VITE_API_URL || "http://localhost:8000",
    username: import.meta.env.VITE_MQTT_USER || "",
    password: import.meta.env.VITE_MQTT_PASSWORD || "",
    demo: false,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<DroneConnection>;
    return {
      apiUrl: saved.apiUrl || fallback.apiUrl,
      username: saved.username ?? fallback.username,
      password: saved.password ?? fallback.password,
      demo: saved.demo ?? false,
    };
  } catch {
    return fallback;
  }
}

export function LiveProvider({ children }: { children: ReactNode }) {
  const [conn, setConnState] = useState<DroneConnection>(loadConnection);
  const drone = useDrone(conn);
  const drops = useDrops(conn.apiUrl, drone.lastDrop, !conn.demo);
  const [history, setHistory] = useState<Sample[]>([]);
  const [trail, setTrail] = useState<[number, number][]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  const setConn = useCallback((c: DroneConnection) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
    } catch {
      /* penyimpanan tidak tersedia: tetap jalan tanpa menyimpan */
    }
    setConnState(c);
    setHistory([]);
    setTrail([]);
  }, []);

  // Rekam riwayat singkat untuk grafik
  useEffect(() => {
    const s = drone.status;
    if (!s) return;
    const sample: Sample = {
      t: Date.now(),
      pct: s.battery.remaining_percent,
      volt: s.voltage,
      amp: s.current,
      alt: s.alt,
      speed: s.speed,
      pitch: s.pitch,
      roll: s.roll,
      yaw: s.yaw,
      m: [1, 2, 3, 4].map((id) => s.motors?.find((m) => m.id === id)?.percent ?? null),
    };
    setHistory((h) => [...h.slice(-(HISTORY_MAX - 1)), sample]);
    if (s.lat != null && s.lon != null) {
      setTrail((tr) => {
        const last = tr[tr.length - 1];
        if (last && last[0] === s.lat && last[1] === s.lon) return tr;
        return [...tr.slice(-499), [s.lat!, s.lon!]];
      });
    }
  }, [drone.status]);

  const pushToast = useCallback((tone: Toast["tone"], text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-3), { id, tone, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const client = drone.client;

  const run = useCallback(
    async <T,>(label: string, cmd: CommandName, body?: object): Promise<RunResult<T>> => {
      if (!client) {
        const message = "Belum tersambung ke backend";
        pushToast("bad", `${label}: ${message}`);
        return { ok: false, message };
      }
      try {
        const data = await client.send<T>(cmd, body);
        pushToast("ok", `${label} berhasil`);
        return { ok: true, data };
      } catch (e) {
        const message = errorMessage(e);
        pushToast("bad", `${label}: ${message}`);
        return { ok: false, message };
      }
    },
    [client, pushToast],
  );

  const stop = useCallback(async () => {
    // Stop darurat: tanpa konfirmasi dan tidak pernah dimatikan
    if (!client) {
      pushToast("bad", "STOP tidak terkirim: belum tersambung ke backend");
      return;
    }
    try {
      const r = await client.send<{ stopped: boolean }>("thruster-stop");
      if (r?.stopped === false) pushToast("bad", "STOP tidak sampai ke Pixhawk. Putuskan daya secara manual");
      else pushToast("ok", "Thruster dihentikan");
    } catch (e) {
      pushToast("bad", `STOP gagal: ${errorMessage(e)}`);
    }
  }, [client, pushToast]);

  const value = useMemo<Live>(
    () => ({
      conn,
      setConn,
      client,
      status: drone.status,
      backendOnline: drone.backendOnline,
      stale: drone.stale,
      connecting: drone.connecting,
      error: drone.error,
      drops,
      lastDrop: drone.lastDrop,
      history,
      trail,
      toasts,
      run,
      stop,
      dismissToast,
    }),
    [
      conn,
      setConn,
      client,
      drone.status,
      drone.backendOnline,
      drone.stale,
      drone.connecting,
      drone.error,
      drone.lastDrop,
      drops,
      history,
      trail,
      toasts,
      run,
      stop,
      dismissToast,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLive(): Live {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLive harus di dalam LiveProvider");
  return v;
}
