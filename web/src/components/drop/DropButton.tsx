import { useState } from "react";
import { Button } from "../ui/Button";
import { useToast } from "../ui/Toast";
import { useDroneStore } from "../../store/droneStore";
import { CommandError } from "../../api/droneMqtt";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import type { DropRecord } from "../../types";

export function DropButton() {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const send = useDroneStore((state) => state.send);
  const mqttConnected = useDroneStore((state) => state.mqttConnected);
  const status = useDroneStore((state) => state.status);
  const seedRemaining = status?.seed?.remaining ?? null;
  const { push } = useToast();
  const pixhawkReady = status?.connected === true;
  const gpsReady = (status?.gps_fix ?? 0) >= 3;
  const batteryReady = status?.battery != null && !status.battery.low;
  const canDrop = mqttConnected && pixhawkReady && gpsReady && batteryReady && seedRemaining !== null && seedRemaining > 0;
  const blockedReason = !mqttConnected
    ? "Drop tersedia setelah koneksi MQTT aktif."
    : !pixhawkReady
      ? "Menunggu koneksi Pixhawk."
      : !gpsReady
        ? "Menunggu GPS 3D fix sebelum drop."
        : !batteryReady
          ? "Baterai berada di bawah batas aman atau belum tersedia."
          : seedRemaining === null || seedRemaining <= 0
            ? "Belum ada benih tersisa yang terkonfirmasi. Muat benih sebelum melakukan drop."
            : "";

  const drop = async () => {
    if (!canDrop) return;
    setBusy(true);
    try {
      const result = await send<DropRecord>("drop");
      push("Drop berhasil dicatat.", "ok");
      void result;
      setConfirming(false);
    } catch (e) {
      const commandError = e as CommandError;
      push(`Drop gagal: ${commandError.code ?? ""}`, "error");
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="danger" onClick={() => setConfirming(true)} disabled={busy || !canDrop}>
        Drop sekarang
      </Button>
      {!canDrop ? <p className="hint">{blockedReason}</p> : null}
      <ConfirmDialog
        open={confirming}
        title="Konfirmasi drop"
        message="Pastikan area target aman, kondisi drone sesuai prosedur pilot, dan jumlah benih tersedia. Perintah ini akan mengaktifkan mekanisme penebar serta mencatat titik drop."
        confirmLabel="Jalankan drop"
        busy={busy}
        onConfirm={() => void drop()}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
