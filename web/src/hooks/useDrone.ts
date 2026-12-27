import { useEffect, useState } from "react";
import {
  createDroneClient,
  type DroneClient,
  type DroneStatus,
  type DropRecord,
} from "../api/droneMqtt";

const STALE_AFTER_MS = 3000;

export interface DroneConnection {
  apiUrl: string;
  username: string;
  password: string;
}

export function useDrone(conn: DroneConnection) {
  const [client, setClient] = useState<DroneClient | null>(null);
  const [status, setStatus] = useState<DroneStatus | null>(null);
  const [backendOnline, setBackendOnline] = useState(false);
  const [lastDrop, setLastDrop] = useState<DropRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [lastStatusAt, setLastStatusAt] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const apiUrl = conn.apiUrl.trim().replace(/\/$/, "");
    if (!apiUrl) {
      setError("Isi alamat backend dulu");
      setClient(null);
      setConnecting(false);
      return;
    }

    let closed = false;
    let current: DroneClient | null = null;
    setConnecting(true);
    setError(null);
    setClient(null);
    setStatus(null);
    setBackendOnline(false);
    setLastStatusAt(0);

    createDroneClient({
      apiUrl,
      username: conn.username.trim() || undefined,
      password: conn.password || undefined,
    })
      .then((c) => {
        if (closed) {
          c.close();
          return;
        }
        current = c;
        c.onStatus((s) => {
          setStatus(s);
          setLastStatusAt(Date.now());
        });
        c.onOnline(setBackendOnline);
        c.onDrop(setLastDrop);
        setClient(c);
        setConnecting(false);
      })
      .catch((e: Error) => {
        if (closed) return;
        setError(e.message);
        setConnecting(false);
      });

    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      closed = true;
      current?.close();
      clearInterval(tick);
    };
  }, [conn.apiUrl, conn.username, conn.password]);

  const stale = lastStatusAt > 0 && now - lastStatusAt > STALE_AFTER_MS;
  return { client, status, backendOnline, stale, lastDrop, error, connecting };
}
