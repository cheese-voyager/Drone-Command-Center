import { useEffect, useState } from "react";
import {
  createDroneClient,
  type DroneClient,
  type DroneStatus,
  type DropRecord,
} from "../api/droneMqtt";
import { createDemoClient, type DemoClient } from "../api/demo";

const STALE_AFTER_MS = 3000;

export interface DroneConnection {
  apiUrl: string;
  username: string;
  password: string;
  /** true = pakai backend palsu di browser (tanpa drone) */
  demo: boolean;
}

export function useDrone(conn: DroneConnection) {
  const [client, setClient] = useState<DroneClient | DemoClient | null>(null);
  const [status, setStatus] = useState<DroneStatus | null>(null);
  const [backendOnline, setBackendOnline] = useState(false);
  const [lastDrop, setLastDrop] = useState<DropRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [lastStatusAt, setLastStatusAt] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const apiUrl = conn.apiUrl.trim().replace(/\/$/, "");
    if (!conn.demo && !apiUrl) {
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

    const attach = (c: DroneClient) => {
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
    };

    if (conn.demo) {
      attach(createDemoClient());
    } else {
      createDroneClient({
        apiUrl,
        username: conn.username.trim() || undefined,
        password: conn.password || undefined,
      })
        .then(attach)
        .catch((e: Error) => {
          if (closed) return;
          setError(e.message);
          setConnecting(false);
        });
    }

    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      closed = true;
      current?.close();
      clearInterval(tick);
    };
  }, [conn.apiUrl, conn.username, conn.password, conn.demo]);

  const stale = lastStatusAt > 0 && now - lastStatusAt > STALE_AFTER_MS;
  return { client, status, backendOnline, stale, lastDrop, error, connecting };
}
