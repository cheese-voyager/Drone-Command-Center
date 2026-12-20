import { useEffect } from "react";
import { useDroneStore } from "../store/droneStore";
import { useFlightLogStore } from "../store/flightLogStore";
import { useSettingsStore } from "../store/settingsStore";

export function useFlightLogRecorder(): void {
  const status = useDroneStore((state) => state.status);

  useEffect(() => {
    // Riwayat terbang dipersist dan hanya untuk penerbangan nyata.
    if (status && !useSettingsStore.getState().dummyMode) {
      useFlightLogStore.getState().ingest(status);
    }
  }, [status]);

  useEffect(() => {
    useFlightLogStore.getState().finalizeIdle();
    const timer = window.setInterval(() => {
      useFlightLogStore.getState().finalizeIdle();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, []);
}
