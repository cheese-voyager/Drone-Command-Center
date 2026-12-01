import { useEffect } from "react";
import { watchStatus } from "../api/websocket";
import { useDroneStore } from "../store/droneStore";
import { useBackendUrl } from "./useBackendUrl";

export function useWebSocketFallback() {
  const mqttConnected = useDroneStore((state) => state.mqttConnected);
  const setStatus = useDroneStore((state) => state.setStatus);
  const setBackendOnline = useDroneStore((state) => state.setBackendOnline);
  const setConnecting = useDroneStore((state) => state.setConnecting);
  const backendUrl = useBackendUrl();

  useEffect(() => {
    if (mqttConnected) return;

    const unsubscribe = watchStatus(backendUrl.apiUrl, {
      onOpen: () => {
        setBackendOnline(true);
        setConnecting(false);
      },
      onStatus: (status) => {
        setStatus(status);
        setBackendOnline(true);
      },
      // A closed status socket does not prove that the REST API is offline.
      // Keep API reachability separate from the optional streaming fallback.
      onClose: () => undefined,
      onError: () => undefined,
    });
    return unsubscribe;
  }, [mqttConnected, backendUrl.apiUrl, setBackendOnline, setConnecting, setStatus]);

  return null;
}
