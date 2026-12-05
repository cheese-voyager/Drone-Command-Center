import { useEffect, useState } from "react";
import type { DropRecord } from "../api/droneMqtt";

/** Riwayat drop: yang lama dari GET /drops, yang baru dari event MQTT. */
export function useDrops(apiUrl: string, lastDrop: DropRecord | null, enabled = true) {
  const [drops, setDrops] = useState<DropRecord[]>([]);

  useEffect(() => {
    const base = apiUrl.trim().replace(/\/$/, "");
    if (!base || !enabled) return;
    let cancel = false;
    fetch(`${base}/drops`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((old: DropRecord[]) => {
        if (cancel || !Array.isArray(old)) return;
        setDrops((now) => [...old, ...now.filter((d) => !old.some((o) => o.time === d.time))]);
      })
      .catch(() => {});
    return () => {
      cancel = true;
    };
  }, [apiUrl, enabled]);

  useEffect(() => {
    if (!lastDrop) return;
    setDrops((d) => (d.some((x) => x.time === lastDrop.time) ? d : [...d, lastDrop]));
  }, [lastDrop]);

  return drops;
}
