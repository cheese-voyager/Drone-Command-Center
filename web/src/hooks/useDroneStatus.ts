import { useEffect } from "react";
import { createDroneClient, type DroneClient, type DroneStatus } from "../api/droneMqtt";
import { fetchStatus } from "../api/client";
import { useDroneStore } from "../store/droneStore";
import { useBackendUrl } from "./useBackendUrl";
import type { DropRecord } from "../types";

const STALE_AFTER_MS = 3000;
const RETRY_DELAY_MS = 3000;

export interface UseDroneStatusResult {
  client: DroneClient | null;
  status: DroneStatus | null;
  backendOnline: boolean;
  pixhawkConnected: boolean;
  stale: boolean;
  lastDrop: DropRecord | null;
  error: string | null;
  connecting: boolean;
}

export function useDroneStatus(): UseDroneStatusResult {
  const status = useDroneStore((state) => state.status);
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const stale = useDroneStore((state) => state.stale);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const error = useDroneStore((state) => state.error);
  const connecting = useDroneStore((state) => state.connecting);
  const client = useDroneStore((state) => state.client);

  const setClient = useDroneStore((state) => state.setClient);
  const setBackendOnline = useDroneStore((state) => state.setBackendOnline);
  const setConnecting = useDroneStore((state) => state.setConnecting);
  const setMqttConnected = useDroneStore((state) => state.setMqttConnected);
  const setBridgeOnline = useDroneStore((state) => state.setBridgeOnline);
  const setStatus = useDroneStore((state) => state.setStatus);
  const setLastDrop = useDroneStore((state) => state.setLastDrop);
  const setError = useDroneStore((state) => state.setError);

  const backendUrl = useBackendUrl();

  useEffect(() => {
    let disposed = false;
    let retryTimer: number | undefined;
    let activeClient: DroneClient | null = null;

    setConnecting(true);
    setError(null);
    setBackendOnline(false);
    setMqttConnected(false);
    setBridgeOnline(false);

    // Load a one-time snapshot first so the dashboard can show the latest REST
    // state while the primary MQTT stream is negotiating its browser connection.
    void fetchStatus(backendUrl.apiUrl)
      .then((initialStatus) => {
        if (disposed) return;
        setStatus(initialStatus);
        setBackendOnline(true);
      })
      .catch(() => {
        if (!disposed) setBackendOnline(false);
      });

    const connect = async () => {
      if (disposed) return;
      try {
        const nextClient = await createDroneClient({
          apiUrl: backendUrl.apiUrl,
          username: backendUrl.username || undefined,
          password: backendUrl.password || undefined,
          brokerHost: backendUrl.brokerHost || undefined,
        });

        // Each effect owns its own disposed flag. A connection resolving after
        // settings changed must never replace the newer connection.
        if (disposed) {
          nextClient.close();
          return;
        }

        activeClient = nextClient;
        setClient(nextClient);
        setBackendOnline(true);
        setConnecting(false);
        setError(null);

        nextClient.onStatus((nextStatus) => {
          if (!disposed) setStatus(nextStatus);
        });
        nextClient.onOnline((online) => {
          if (!disposed) setBridgeOnline(online);
        });
        nextClient.onConnection((connected) => {
          if (!disposed) setMqttConnected(connected);
        });
        nextClient.onDrop((drop) => {
          if (!disposed) setLastDrop(drop);
        });
      } catch (err) {
        if (disposed) return;
        activeClient = null;
        setClient(null);
        // An MQTT handshake failure is not proof that the REST API is offline.
        // API reachability is tracked separately by GET /status and the /ws fallback.
        setMqttConnected(false);
        setBridgeOnline(false);
        setConnecting(false);
        setError(err instanceof Error ? err.message : String(err));
        retryTimer = window.setTimeout(() => {
          retryTimer = undefined;
          void connect();
        }, RETRY_DELAY_MS);
      }
    };

    void connect();

    const staleTimer = window.setInterval(() => {
      const current = useDroneStore.getState();
      const nextStale = current.status === null || Date.now() - current.lastStatusAt > STALE_AFTER_MS;
      if (nextStale !== current.stale) current.setStale(nextStale);
    }, 1000);

    return () => {
      disposed = true;
      window.clearInterval(staleTimer);
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      if (activeClient) {
        activeClient.close();
        if (useDroneStore.getState().client === activeClient) setClient(null);
      }
      setMqttConnected(false);
      setBridgeOnline(false);
    };
  }, [
    backendUrl.apiUrl,
    backendUrl.username,
    backendUrl.password,
    backendUrl.brokerHost,
    setClient,
    setBackendOnline,
    setConnecting,
    setError,
    setMqttConnected,
    setBridgeOnline,
    setStatus,
    setLastDrop,
  ]);

  return {
    client,
    status,
    backendOnline,
    pixhawkConnected: status?.connected ?? false,
    stale,
    lastDrop,
    error,
    connecting,
  };
}
