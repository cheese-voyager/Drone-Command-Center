import { useDroneStore } from "../../store/droneStore";

export function ConnectionBadge() {
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const mqttConnected = useDroneStore((state) => state.mqttConnected);
  const status = useDroneStore((state) => state.status);
  const connecting = useDroneStore((state) => state.connecting);

  const items = [
    {
      label: "API",
      value: backendOnline ? "online" : connecting ? "connecting" : "offline",
      tone: backendOnline ? "ok" : connecting ? "warn" : "error",
    },
    {
      label: "MQTT",
      value: mqttConnected ? "connected" : connecting ? "connecting" : "disconnected",
      tone: mqttConnected ? "ok" : connecting ? "warn" : "error",
    },
    {
      label: "Pixhawk",
      value: status === null ? "waiting" : status.connected ? "connected" : "disconnected",
      tone: status === null ? "warn" : status.connected ? "ok" : "error",
    },
  ];

  return (
    <div className="status-group" aria-label="Status konektivitas sistem">
      {items.map((item) => (
        <span className="status-pill" key={item.label}>
          <span className={`status-dot ${item.tone}`} />
          {item.label} <strong>{item.value}</strong>
        </span>
      ))}
    </div>
  );
}
