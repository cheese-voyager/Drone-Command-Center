import { useState } from "react";
import { useDroneStore } from "../../store/droneStore";
import { useToast } from "../ui/Toast";
import type { ThrusterStopResponse } from "../../types";
import { apiCommand } from "../../api/client";
import { ENDPOINTS } from "../../api/endpoints";
import { useBackendUrl } from "../../hooks/useBackendUrl";

export function EmergencyStopButton() {
  const send = useDroneStore((state) => state.send);
  const mqttConnected = useDroneStore((state) => state.mqttConnected);
  const backendUrl = useBackendUrl();
  const [busy, setBusy] = useState(false);
  const { push } = useToast();

  const run = async () => {
    setBusy(true);
    try {
      // Prefer the documented MQTT command. If the browser MQTT link is down,
      // use the backend's explicit REST stop endpoint as a single fallback path.
      const result = mqttConnected
        ? await send<ThrusterStopResponse>("thruster-stop")
        : await apiCommand<ThrusterStopResponse>(backendUrl.apiUrl, ENDPOINTS.thrusterStop);
      if (!result.stopped) {
        push("Stop darurat tidak berhasil terkirim. Putuskan daya secara manual!", "error");
      } else {
        push("Aktuator thruster berhasil dihentikan.", "ok");
      }
    } catch {
      push("Stop darurat gagal: putuskan daya secara manual!", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      className="btn btn-danger"
      onClick={() => void run()}
      disabled={busy}
      title="Menghentikan aktuator atau tes thruster. Tidak menjalankan RTL dan bukan pengganti remote pilot."
      aria-label="Hentikan aktuator thruster"
    >
      {busy ? "Menghentikan…" : "STOP THRUSTER"}
    </button>
  );
}
