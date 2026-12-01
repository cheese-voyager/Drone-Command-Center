import { useState } from "react";
import { Button } from "../ui/Button";
import { Slider } from "../ui/Slider";
import { useToast } from "../ui/Toast";
import { useDroneStore } from "../../store/droneStore";
import { CommandError } from "../../api/droneMqtt";
import { MOTOR_TEST_MAX_PERCENT, TEST_TARGETS, DEFAULT_TEST_DURATION_S } from "../../utils/constants";
import type { TestTarget, ThrusterTestResponse } from "../../types";

export function ThrusterTestForm() {
  const send = useDroneStore((state) => state.send);
  const mqttConnected = useDroneStore((state) => state.mqttConnected);
  const status = useDroneStore((state) => state.status);
  const armed = status?.armed ?? true;
  const droneConnected = status?.connected === true;
  const { push } = useToast();

  const [target, setTarget] = useState<TestTarget>("seeder");
  const [thrustPercent, setThrustPercent] = useState("20");
  const [durationS, setDurationS] = useState(String(DEFAULT_TEST_DURATION_S));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const isMotor = target !== "seeder";
  const maxThrust = isMotor ? MOTOR_TEST_MAX_PERCENT : 100;

  const run = async () => {
    const requestedThrust = Number(thrustPercent);
    if (!Number.isFinite(requestedThrust) || requestedThrust < 0 || requestedThrust > maxThrust) {
      setError(`Thrust harus berada pada rentang 0–${maxThrust}%.`);
      return;
    }
    if (!mqttConnected) {
      setError("Koneksi MQTT belum aktif. Tes tidak dikirim.");
      return;
    }
    if (!droneConnected) {
      setError("Status Pixhawk belum terkonfirmasi. Tes aktuator dikunci.");
      return;
    }
    if (isMotor && armed) {
      setError("Motor penggerak hanya boleh diuji saat drone terkonfirmasi DISARMED.");
      push("Tes motor ditolak: drone masih ARMED atau status belum tersedia.", "error");
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const result = await send<ThrusterTestResponse>("thruster-test", {
        target,
        thrust_percent: Number(thrustPercent),
        duration_s: Number(durationS),
      });
      push("Tes thruster dikirim. Berhenti otomatis setelah durasi.", "ok");
      void result;
    } catch (e) {
      const commandError = e as CommandError;
      setError(commandError.code ?? "thruster_test_failed");
      push(`Tes gagal: ${commandError.code ?? ""}`, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card card-pad">
      <div className="section-title">Tes thruster</div>
      <label className="label" htmlFor="thr-target">Yang dites</label>
      <select
        id="thr-target"
        className="input"
        value={target}
        onChange={(e) => {
          const nextTarget = e.target.value as TestTarget;
          setTarget(nextTarget);
          if (nextTarget !== "seeder" && Number(thrustPercent) > MOTOR_TEST_MAX_PERCENT) {
            setThrustPercent(String(MOTOR_TEST_MAX_PERCENT));
          }
          setError(undefined);
        }}
      >
        {TEST_TARGETS.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>
      {isMotor ? (
        <div className={`banner ${armed ? "banner-error" : "banner-warning"}`} style={{ marginTop: "var(--space-2)", marginBottom: "var(--space-3)" }}>
          {armed
            ? "Motor test dikunci karena drone masih ARMED. Disarm melalui remote pilot sebelum pengujian."
            : `Pastikan area aman. Pengujian motor hanya diizinkan saat DISARMED dengan thrust maksimal ${MOTOR_TEST_MAX_PERCENT}%.`}
        </div>
      ) : null}
      <Slider
        label="Thrust (%)"
        min={0}
        max={maxThrust}
        step={1}
        value={Number(thrustPercent)}
        valueLabel={`${thrustPercent}%`}
        onChange={(e) => setThrustPercent(String(Math.min(Number(e.target.value), maxThrust)))}
      />
      <Slider
        label="Durasi (detik)"
        min={0.5}
        max={10}
        step={0.5}
        value={Number(durationS)}
        valueLabel={`${durationS}s`}
        onChange={(e) => setDurationS(e.target.value)}
      />
      {error ? <span className="field-error" style={{ marginBottom: "var(--space-3)" }}>{error}</span> : null}
      {!mqttConnected ? <p className="hint">Hubungkan MQTT sebelum menjalankan tes aktuator.</p> : null}
      {!droneConnected ? <p className="hint">Menunggu status Pixhawk terhubung.</p> : null}
      <Button variant="primary" onClick={() => void run()} loading={busy} disabled={busy || !mqttConnected || !droneConnected || (isMotor && armed)}>
        Jalankan Tes
      </Button>
    </div>
  );
}
