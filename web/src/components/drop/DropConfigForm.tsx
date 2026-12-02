import { useState } from "react";
import { Button } from "../ui/Button";
import { Slider } from "../ui/Slider";
import { useToast } from "../ui/Toast";
import { useDroneStore } from "../../store/droneStore";
import { CommandError } from "../../api/droneMqtt";
import { ERROR_TEXT } from "../../utils/constants";
import type { DropConfig } from "../../types";

/**
 * Pengaturan thrust dan durasi drop (perintah MQTT "drop-config"). Backend tidak mengirim
 * konfigurasi aktif saat halaman dibuka, jadi konfigurasi baru ditampilkan setelah
 * backend membalas penyimpanan.
 */
export function DropConfigForm() {
  const [thrustPercent, setThrustPercent] = useState("70");
  const [durationS, setDurationS] = useState("1.5");
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<DropConfig | null>(null);
  const send = useDroneStore((state) => state.send);
  const { push } = useToast();

  const save = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const result = await send<DropConfig>("drop-config", {
        thrust_percent: Number(thrustPercent),
        duration_s: Number(durationS),
      });
      setConfirmed(result);
      push("Pengaturan drop disimpan.", "ok");
    } catch (e) {
      const commandError = e as CommandError;
      setError(commandError.code ?? "drop_config_failed");
      push(`Gagal menyimpan pengaturan drop: ${commandError.code ?? ""}`, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="av-form">
      <Slider label="Thrust (%)" min={0} max={100} step={1} value={Number(thrustPercent)} valueLabel={`${thrustPercent}%`} onChange={(e) => setThrustPercent(e.target.value)} id="drop-thrust" />
      <Slider label="Durasi (detik)" min={0.1} max={10} step={0.1} value={Number(durationS)} valueLabel={`${durationS} s`} onChange={(e) => setDurationS(e.target.value)} id="drop-duration" />
      {error ? <p className="av-field__error">{ERROR_TEXT[error] ?? error}</p> : null}
      <Button variant="secondary" onClick={() => void save()} loading={busy}>
        Simpan pengaturan drop
      </Button>
      <p className="av-caption">
        {confirmed
          ? `Tersimpan di backend: thrust ${confirmed.thrust_percent}%, durasi ${confirmed.duration_s} s, servo ch ${confirmed.servo_channel}, ${confirmed.seeds_per_drop} benih per drop.`
          : "Nilai di atas adalah isian form. Konfigurasi aktif baru terlihat setelah backend membalas penyimpanan."}
      </p>
    </div>
  );
}
