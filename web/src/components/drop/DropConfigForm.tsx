import { useState } from "react";
import { Button } from "../ui/Button";
import { Slider } from "../ui/Slider";
import { useToast } from "../ui/Toast";
import { useDroneStore } from "../../store/droneStore";
import { CommandError } from "../../api/droneMqtt";
import { DEFAULT_DROP_CONFIG } from "../../utils/constants";
import type { DropConfig } from "../../types";

export function DropConfigForm() {
  const dropConfig = useDroneStore((state) => state.dropConfig);
  const setDropConfig = useDroneStore((state) => state.setDropConfig);
  const activeConfig = dropConfig ?? DEFAULT_DROP_CONFIG;

  const [thrustPercent, setThrustPercent] = useState(String(activeConfig.thrust_percent));
  const [durationS, setDurationS] = useState(String(activeConfig.duration_s));
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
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
      setDropConfig(result);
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
    <div className="card card-pad">
      <div className="section-title">Pengaturan Drop</div>
      <dl className="kv" style={{ marginBottom: "var(--space-3)" }}>
        <dt>Channel servo</dt>
        <dd>Ch{activeConfig.servo_channel}</dd>
        <dt>PWM</dt>
        <dd>{activeConfig.pwm_min} – {activeConfig.pwm_max} µs</dd>
        <dt>Benih per drop</dt>
        <dd>{activeConfig.seeds_per_drop}</dd>
      </dl>
      <Slider
        label="Thrust (%)"
        min={0}
        max={100}
        step={1}
        value={Number(thrustPercent)}
        valueLabel={`${thrustPercent}%`}
        onChange={(e) => setThrustPercent(e.target.value)}
      />
      <Slider
        label="Durasi (detik)"
        min={0.1}
        max={10}
        step={0.1}
        value={Number(durationS)}
        valueLabel={`${durationS}s`}
        onChange={(e) => setDurationS(e.target.value)}
      />
      {error ? <span className="field-error" style={{ marginBottom: "var(--space-3)" }}>{error}</span> : null}
      <Button variant="primary" onClick={() => void save()} loading={busy}>
        Simpan pengaturan drop
      </Button>
    </div>
  );
}
