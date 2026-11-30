import { useState } from "react";
import { Header, loadConnection, saveConnection } from "./components/Header";
import { Telemetry } from "./components/Telemetry";
import { DropMap } from "./components/DropMap";
import { Controls } from "./components/Controls";
import { useDrone, type DroneConnection } from "./hooks/useDrone";
import { useDrops } from "./hooks/useDrops";

export function App() {
  const [conn, setConn] = useState<DroneConnection>(() => loadConnection());
  const drone = useDrone(conn);
  const drops = useDrops(conn.apiUrl, drone.lastDrop);

  return (
    <div className="app">
      <Header
        conn={conn}
        onSave={(next) => {
          saveConnection(next);
          setConn(next);
        }}
        client={drone.client}
        status={drone.status}
        backendOnline={drone.backendOnline}
        stale={drone.stale}
        connecting={drone.connecting}
        error={drone.error}
      />
      <main className="workspace">
        <DropMap status={drone.status} drops={drops} />
        <div className="side">
          <Telemetry status={drone.status} stale={drone.stale} />
          <Controls client={drone.client} status={drone.status} apiUrl={conn.apiUrl} />
        </div>
      </main>
    </div>
  );
}
