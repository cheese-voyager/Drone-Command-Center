import { useEffect } from "react";
import { createDroneClient, type DroneClient, type DroneStatus } from "../api/droneMqtt";
import { createDummyClient } from "../api/dummyDrone";
import { useDroneStore } from "../store/droneStore";
import { useSettingsStore } from "../store/settingsStore";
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
  const setConnecting = useDroneStore((state) => state.setConnecting);
  const setBackendOnline = useDroneStore((state) => state.setBackendOnline);
  const setStatus = useDroneStore((state) => state.setStatus);
  const setLastDrop = useDroneStore((state) => state.setLastDrop);
  const setError = useDroneStore((state) => state.setError);

  const resetSession = useDroneStore((state) => state.resetSession);

  const backendUrl = useBackendUrl();
  const dummyMode = useSettingsStore((state) => state.dummyMode);

  useEffect(() => {
    // Lokal per effect: pesan atau koneksi yang terlambat dari sumber lama tidak boleh masuk ke sumber baru.
    let closed = false;
    let active: DroneClient | null = null;
    let retry: number | undefined;
    resetSession();

    const attach = (c: DroneClient) => {
      active = c;
      setClient(c);
      setConnecting(false);
      setError(null);
      c.onStatus((next) => {
        if (!closed) setStatus(next);
      });
      c.onOnline((online) => {
        if (!closed) setBackendOnline(online);
      });
      c.onDrop((drop) => {
        if (!closed) setLastDrop(drop);
      });
    };

    const connect = async () => {
      try {
        const c = await createDroneClient({
          apiUrl: backendUrl.apiUrl,
          username: backendUrl.username || undefined,
          password: backendUrl.password || undefined,
          brokerHost: backendUrl.brokerHost || undefined,
        });
        if (closed) {
          c.close();
          return;
        }
        attach(c);
      } catch (err) {
        if (closed) return;
        setClient(null);
        setConnecting(false);
        setError(err instanceof Error ? err.message : String(err));
        retry = window.setTimeout(() => void connect(), RETRY_DELAY_MS);
      }
    };

    if (dummyMode) attach(createDummyClient());
    else void connect();

    const timer = setInterval(() => {
      const nextNow = Date.now();
      const current = useDroneStore.getState();
      const nextStale = current.status === null || nextNow - current.lastStatusAt > STALE_AFTER_MS;
      if (nextStale !== current.stale) {
        current.setStale(nextStale);
      }
    }, 1000);
    return () => {
      closed = true;
      clearInterval(timer);
      window.clearTimeout(retry);
      active?.close();
      setClient(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dummyMode]);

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
