import { useState } from "react";
import { Button } from "../ui/Button";
import { Slider } from "../ui/Slider";
import { useToast } from "../ui/Toast";
import { useDroneStore } from "../../store/droneStore";
import { CommandError } from "../../api/droneMqtt";
import { ERROR_TEXT, MOTOR_TEST_MAX_PERCENT, TEST_TARGETS, DEFAULT_TEST_DURATION_S } from "../../utils/constants";
import type { TestTarget, ThrusterTestResponse } from "../../types";

/** Status perintah tes: "accepted" berarti backend menerima perintah, bukan bukti motor berputar. */
export type TestCommandEvent =
  | { state: "pending"; target: TestTarget }
  | { state: "accepted"; target: TestTarget; result: ThrusterTestResponse }
  | { state: "error"; target: TestTarget; code: string };

/**
 * B6: alasan tes motor diblokir, atau null. Hanya berlaku untuk motor penggerak; thruster
 * penebar benih tidak memerlukan baling-baling dilepas. Backend tetap menolak saat armed.
 */
export function motorTestBlockReason(target: TestTarget, armed: boolean | null, propsRemoved: boolean): string | null {
  if (target === "seeder") return null;
  if (armed === null) return "Status arm tidak diketahui: belum ada telemetri.";
  if (armed) return "Drone ARMED. Disarm dulu sebelum tes motor.";
  if (!propsRemoved) return "Centang konfirmasi baling-baling sudah dilepas.";
  return null;
}

interface ThrusterTestFormProps {
  onTargetChange?: (target: TestTarget) => void;
  onCommand?: (event: TestCommandEvent) => void;
}

export function ThrusterTestForm({ onTargetChange, onCommand }: ThrusterTestFormProps = {}) {
  const send = useDroneStore((state) => state.send);
  const armed = useDroneStore((state) => (state.status ? state.status.armed : null));
  const { push } = useToast();
  const [propsRemoved, setPropsRemoved] = useState(false);

  const [target, setTarget] = useState<TestTarget>("seeder");
  const [thrustPercent, setThrustPercent] = useState("20");
  const [durationS, setDurationS] = useState(String(DEFAULT_TEST_DURATION_S));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const isMotor = target !== "seeder";
  const maxThrust = isMotor ? MOTOR_TEST_MAX_PERCENT : 100;
  const blockReason = motorTestBlockReason(target, armed, propsRemoved);

  const changeTarget = (next: TestTarget) => {
    setTarget(next);
    onTargetChange?.(next);
  };

  const run = async () => {
    const latest = useDroneStore.getState().status;
    if (motorTestBlockReason(target, latest ? latest.armed : null, propsRemoved)) return;
    setBusy(true);
    setError(undefined);
    onCommand?.({ state: "pending", target });
    try {
      const result = await send<ThrusterTestResponse>("thruster-test", {
        target,
        thrust_percent: Number(thrustPercent),
        duration_s: Number(durationS),
      });
      push("Tes thruster dikirim. Berhenti otomatis setelah durasi.", "ok");
      onCommand?.({ state: "accepted", target, result });
    } catch (e) {
      const commandError = e as CommandError;
      setError(commandError.code ?? "thruster_test_failed");
      push(`Tes gagal: ${commandError.code ?? ""}`, "error");
      onCommand?.({ state: "error", target, code: commandError.code ?? "thruster_test_failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="av-form">
      <div className="av-field">
        <label className="av-field__label" htmlFor="thr-target">
          Target
        </label>
        <select id="thr-target" className="av-input" value={target} onChange={(e) => changeTarget(e.target.value as TestTarget)}>
          {TEST_TARGETS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <Slider id="thr-thrust" label="Thrust (%)" min={0} max={maxThrust} step={1} value={Number(thrustPercent)} valueLabel={`${thrustPercent}%`} onChange={(e) => setThrustPercent(e.target.value)} />
      <Slider id="thr-duration" label="Durasi (detik)" min={0.5} max={10} step={0.5} value={Number(durationS)} valueLabel={`${durationS} s`} onChange={(e) => setDurationS(e.target.value)} />
      {isMotor ? (
        <label className="av-check" htmlFor="thr-props">
          <input id="thr-props" type="checkbox" checked={propsRemoved} onChange={(e) => setPropsRemoved(e.target.checked)} />
          <span>Baling-baling sudah dilepas</span>
        </label>
      ) : null}
      {error ? <p className="av-field__error">{ERROR_TEXT[error] ?? error}</p> : null}
      <span className="av-guarded">
        <Button variant="primary" onClick={() => void run()} loading={busy} disabled={blockReason !== null} aria-describedby={blockReason ? "thr-block" : undefined}>
          Jalankan tes
        </Button>
        {blockReason ? (
          <span id="thr-block" className="av-guarded__reason">
            {blockReason}
          </span>
        ) : null}
      </span>
    </div>
  );
}
