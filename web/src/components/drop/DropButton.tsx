import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../ui/Toast";
import { useDroneStore } from "../../store/droneStore";
import { useSettingsStore } from "../../store/settingsStore";
import { CommandError } from "../../api/droneMqtt";
import { ERROR_TEXT } from "../../utils/constants";
import { PREFLIGHT_PENDING, dropGate } from "./readiness";
import type { DropRecord } from "../../types";

/** Status perintah drop: hanya "ok" bila backend membalas sukses. */
export type DropCommandEvent = { state: "pending" } | { state: "ok"; record: DropRecord } | { state: "error"; code: string };

/** Sama dengan Mobile (15 langkah x 100 ms). Durasi animasi .av-hold__fill di dashboard.css harus ikut. */
export const HOLD_MS = 1500;

/**
 * Tahan untuk drop: tahan 1,5 detik dengan mouse, sentuhan, Spasi, atau Enter; lepas lebih awal
 * membatalkan. B5: nonaktif saat Pixhawk terputus, kesiapan tidak diketahui, telemetri basi, atau
 * preflight belum selesai; alasannya di bawah tombol. Validasi backend tetap berlaku.
 */
export function DropButton({ onCommand }: { onCommand?: (event: DropCommandEvent) => void } = {}) {
  const [holding, setHolding] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | null>(null);
  const send = useDroneStore((state) => state.send);
  const blockReason = useDroneStore(dropGate);
  const { push } = useToast();
  const hintId = useId();

  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };

  // Tombol yang menjadi nonaktif tidak lagi menerima pointerup, jadi batalkan di sini.
  useEffect(() => {
    if (blockReason) cancel();
  }, [blockReason]);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const drop = async () => {
    // Kondisi bisa berubah selama tombol ditahan: periksa lagi sebelum mengirim.
    if (dropGate(useDroneStore.getState())) return;
    setBusy(true);
    onCommand?.({ state: "pending" });
    try {
      const result = await send<DropRecord>("drop");
      push(useSettingsStore.getState().dummyMode ? "Drop simulasi dicatat." : "Drop berhasil dicatat.", "ok");
      onCommand?.({ state: "ok", record: result });
    } catch (e) {
      const commandError = e as CommandError;
      const code = commandError.code ?? commandError.message ?? "drop_failed";
      push(`Drop gagal: ${ERROR_TEXT[code] ?? code}`, "error");
      onCommand?.({ state: "error", code });
    } finally {
      setBusy(false);
    }
  };

  const start = () => {
    if (timer.current !== null || busy) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      cancel();
      void drop();
    }, HOLD_MS);
  };

  return (
    <span className="av-guarded">
      <button
        type="button"
        className="av-btn av-btn--danger av-hold"
        disabled={busy || blockReason !== null}
        aria-describedby={hintId}
        onPointerDown={(e) => {
          if (e.button === 0) start();
        }}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) start();
        }}
        onKeyUp={cancel}
        onBlur={cancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        {holding ? <span className="av-hold__fill" aria-hidden /> : null}
        <span className="av-hold__label">{busy ? "Mengirim drop" : holding ? "Tahan terus" : "Tahan untuk drop"}</span>
      </button>
      <span id={hintId} className={blockReason ? "av-guarded__reason" : "av-caption"}>
        {blockReason ?? "Tahan 1,5 detik, lepas untuk batal."}
        {blockReason === PREFLIGHT_PENDING ? <> <Link to="/preflight">Buka preflight</Link></> : null}
      </span>
    </span>
  );
}
