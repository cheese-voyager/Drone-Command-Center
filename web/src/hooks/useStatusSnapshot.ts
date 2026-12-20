import { useEffect } from "react";
import { fetchStatus } from "../api/client";
import { useBackendUrl } from "./useBackendUrl";
import { useDroneStore } from "../store/droneStore";
import { useSettingsStore } from "../store/settingsStore";

export function useStatusSnapshot() {
  const backendUrl = useBackendUrl();
  const dummyMode = useSettingsStore((state) => state.dummyMode);

  useEffect(() => {
    let active = true;
    if (dummyMode || useDroneStore.getState().status) return;

    void fetchStatus(backendUrl.apiUrl)
      .then((status) => {
        if (active && !useDroneStore.getState().status) {
          useDroneStore.getState().setStatus(status);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [backendUrl.apiUrl, dummyMode]);
}
