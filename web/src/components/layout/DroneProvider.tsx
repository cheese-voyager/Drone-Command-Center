import type { ReactNode } from "react";
import { useDroneStatus } from "../../hooks/useDroneStatus";
import { useWebSocketFallback } from "../../hooks/useWebSocket";
import { useFlightLogRecorder } from "../../hooks/useFlightLogRecorder";

export function DroneProvider({ children }: { children: ReactNode }) {
  useDroneStatus();
  useWebSocketFallback();
  useFlightLogRecorder();
  return <>{children}</>;
}
