import { useState } from "react";
import type { DroneClient, DroneStatus } from "../api/droneMqtt";
import type { DroneConnection } from "../hooks/useDrone";
import { errorMessage } from "../lib/errors";

const STORAGE_KEY = "drone-cc-connection";

export function loadConnection(): DroneConnection {
  const fallback: DroneConnection = {
    apiUrl: import.meta.env.VITE_API_URL || "http://localhost:8000",
    username: import.meta.env.VITE_MQTT_USER || "",
    password: import.meta.env.VITE_MQTT_PASSWORD || "",
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<DroneConnection>;
    return {
      apiUrl: saved.apiUrl || fallback.apiUrl,
      username: saved.username ?? fallback.username,
      password: saved.password ?? fallback.password,
    };
  } catch {
    return fallback;
  }
}

export function saveConnection(conn: DroneConnection) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(conn));
}

interface HeaderProps {
  conn: DroneConnection;
  onSave: (conn: DroneConnection) => void;
  client: DroneClient | null;
  status: DroneStatus | null;
  backendOnline: boolean;
  stale: boolean;
  connecting: boolean;
  error: string | null;
}

export function Header({
  conn,
  onSave,
  client,
  status,
  backendOnline,
  stale,
  connecting,
  error,
}: HeaderProps) {
  const [draft, setDraft] = useState(conn);
  const [stopMsg, setStopMsg] = useState("");

  const backendTone = !client || error ? "bad" : !backendOnline || stale ? "warn" : "ok";
  const pixhawkTone = status?.connected ? "ok" : "bad";

  async function emergencyStop() {
    setStopMsg("");
    if (!client) {
      setStopMsg("Belum tersambung ke broker. Putuskan daya secara manual jika thruster menyala.");
      return;
    }
    try {
      const data = await client.send<{ stopped?: boolean }>("thruster-stop");
      if (data && data.stopped === false) {
        setStopMsg("Stop tidak terkirim ke Pixhawk. Putuskan daya secara manual.");
      } else {
        setStopMsg("Thruster dihentikan.");
      }
    } catch (e) {
      setStopMsg(`${errorMessage(e)}. Putuskan daya secara manual jika perlu.`);
    }
  }

  return (
    <header className="topbar">
      <div className="brand">
        <span className="mark" aria-hidden />
        <div>
          <p className="eyebrow">Penebar benih</p>
          <h1>Drone Command Center</h1>
        </div>
      </div>

      <div className="chips">
        <span className={`chip ${backendTone}`}>
          {connecting
            ? "Menyambung…"
            : error
              ? "Broker gagal"
              : !client
                ? "Broker putus"
                : !backendOnline
                  ? "Backend mati"
                  : stale
                    ? "Data basi"
                    : "Backend hidup"}
        </span>
        <span className={`chip ${status ? pixhawkTone : "muted"}`}>
          {status?.connected ? "Pixhawk terhubung" : "Pixhawk putus"}
        </span>
        {status?.mode && <span className="chip muted">{status.mode}</span>}
        {status && (
          <span className={`chip ${status.armed ? "warn" : "muted"}`}>
            {status.armed ? "ARMED" : "DISARM"}
          </span>
        )}
      </div>

      <div className="stop-wrap">
        <button type="button" className="stop" onClick={emergencyStop}>
          STOP DARURAT
        </button>
        {stopMsg && <p className="stop-msg">{stopMsg}</p>}
      </div>

      <details className="conn">
        <summary>Koneksi</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const next = {
              apiUrl: draft.apiUrl.trim(),
              username: draft.username.trim(),
              password: draft.password,
            };
            saveConnection(next);
            onSave(next);
          }}
        >
          <label>
            Backend
            <input
              value={draft.apiUrl}
              onChange={(e) => setDraft({ ...draft, apiUrl: e.target.value })}
              placeholder="http://localhost:8000"
            />
          </label>
          <label>
            User MQTT
            <input
              value={draft.username}
              onChange={(e) => setDraft({ ...draft, username: e.target.value })}
              placeholder="kosong di mode laptop"
              autoComplete="off"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={draft.password}
              onChange={(e) => setDraft({ ...draft, password: e.target.value })}
              autoComplete="off"
            />
          </label>
          <button type="submit" className="ghost">
            Sambungkan
          </button>
        </form>
        {error && <p className="form-error">{error}</p>}
      </details>
    </header>
  );
}
