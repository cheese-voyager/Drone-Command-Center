import { useId, useState } from "react";
import { Button } from "../ui/Button";
import { useToast } from "../ui/Toast";
import { useDroneStore } from "../../store/droneStore";
import { CommandError } from "../../api/droneMqtt";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { ERROR_TEXT } from "../../utils/constants";
import { dropBlockReason } from "./readiness";
import type { DropRecord } from "../../types";

/** Status perintah drop: hanya "ok" bila backend membalas sukses. */
export type DropCommandEvent = { state: "pending" } | { state: "ok"; record: DropRecord } | { state: "error"; code: string };

/**
 * Tombol drop dengan konfirmasi. B5: nonaktif saat Pixhawk terputus atau kesiapan tidak
 * diketahui; alasannya ditampilkan di bawah tombol. Validasi backend tetap berlaku.
 */
export function DropButton({ onCommand }: { onCommand?: (event: DropCommandEvent) => void } = {}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const send = useDroneStore((state) => state.send);
  const status = useDroneStore((state) => state.status);
  const { push } = useToast();
  const reasonId = useId();
  const blockReason = dropBlockReason(status);

  const drop = async () => {
    // Kondisi bisa berubah saat dialog terbuka: periksa lagi sebelum mengirim.
    if (dropBlockReason(useDroneStore.getState().status)) {
      setConfirming(false);
      return;
    }
    setBusy(true);
    onCommand?.({ state: "pending" });
    try {
      const result = await send<DropRecord>("drop");
      push("Drop berhasil dicatat.", "ok");
      onCommand?.({ state: "ok", record: result });
      setConfirming(false);
    } catch (e) {
      const commandError = e as CommandError;
      const code = commandError.code ?? commandError.message ?? "drop_failed";
      push(`Drop gagal: ${ERROR_TEXT[code] ?? code}`, "error");
      onCommand?.({ state: "error", code });
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="av-guarded">
      <Button variant="danger" onClick={() => setConfirming(true)} disabled={busy || blockReason !== null} aria-describedby={blockReason ? reasonId : undefined}>
        Drop sekarang
      </Button>
      {blockReason ? (
        <span id={reasonId} className="av-guarded__reason">
          {blockReason}
        </span>
      ) : null}
      <ConfirmDialog
        open={confirming}
        title="Konfirmasi drop"
        message="Lepas semua kabel dan pastikan area drop aman. Drop akan mengurangi jumlah benih dan dicatat di riwayat."
        confirmLabel="Jalankan drop"
        busy={busy}
        onConfirm={() => void drop()}
        onCancel={() => setConfirming(false)}
      />
    </span>
  );
}
