import { useDroneStore } from "../../store/droneStore";
import { StatusIndicator, type Tone } from "../av/StatusIndicator";

export function ConnectionStatus() {
  const error = useDroneStore((state) => state.error);
  const connecting = useDroneStore((state) => state.connecting);
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const stale = useDroneStore((state) => state.stale);
  const hasStatus = useDroneStore((state) => state.status !== null);

  let label = "LIVE";
  let tone: Tone = "ok";

  if (error) {
    label = "ERROR";
    tone = "danger";
  } else if (connecting && !hasStatus) {
    label = "CONNECTING";
    tone = "info";
  } else if (!backendOnline) {
    label = "OFFLINE";
    tone = "offline";
  } else if (stale || !hasStatus) {
    label = "STALE";
    tone = "warn";
  }

  return (
    <span className="av-chip" data-tone={tone} data-testid="connection-status">
      <StatusIndicator tone={tone} label={label} />
    </span>
  );
}
