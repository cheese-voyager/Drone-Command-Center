import { useState } from "react";
import { useDroneStore } from "../store/droneStore";
import { EmergencyStopButton } from "../components/thruster/EmergencyStopButton";
import { ThrusterTestForm, type TestCommandEvent } from "../components/thruster/ThrusterTestForm";
import { DetailLink } from "../components/detail/DetailLink";
import { LazyDroneViewer } from "../components/drone3d/LazyDroneViewer";
import { StatusIndicator, type Tone } from "../components/av/StatusIndicator";
import { useLinkSnapshot } from "../components/layout/LinkStatus";
import { armState } from "../components/layout/linkHealth";
import { ERROR_TEXT, MOTOR_TEST_MAX_PERCENT, TEST_TARGETS } from "../utils/constants";
import { fmtNumber } from "../utils/format";
import type { TestTarget } from "../types";
import { MOTOR_ARM, MOTOR_LAYOUT_VERIFIED, MOTOR_POSITION_LABEL, armsForTarget } from "./thruster/motorLayout";
import "../styles/pages/thruster.css";

function targetLabel(target: TestTarget) {
  return TEST_TARGETS.find((t) => t.value === target)?.label ?? target;
}

function CommandStatus({ command }: { command: TestCommandEvent | null }) {
  if (!command) return <span className="av-caption">Belum ada perintah tes di sesi ini.</span>;
  if (command.state === "pending") return <StatusIndicator tone="info" label={`Mengirim tes ${targetLabel(command.target)}`} />;
  if (command.state === "error") return <StatusIndicator tone="danger" label={`Ditolak: ${ERROR_TEXT[command.code] ?? command.code}`} />;
  const r = command.result;
  return (
    <StatusIndicator
      tone="ok"
      label={`Diterima backend: ${targetLabel(command.target)}, ${r.thrust}% selama ${r.total_duration ?? r.duration} s. Pastikan putaran dari output motor di bawah.`}
    />
  );
}

export function ThrusterTestPage() {
  const status = useDroneStore((state) => state.status);
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const error = useDroneStore((state) => state.error);
  const snapshot = useLinkSnapshot();
  const arm = armState(snapshot);
  const [target, setTarget] = useState<TestTarget>("seeder");
  const [command, setCommand] = useState<TestCommandEvent | null>(null);
  const motors = status?.motors ?? null;
  const motorById = new Map((motors ?? []).map((m) => [m.id, m]));
  const selectedArms = armsForTarget(target);

  const permission: { tone: Tone; label: string } = !status
    ? { tone: "offline", label: "Izin tes motor tidak diketahui" }
    : status.armed
      ? { tone: "danger", label: "Tes motor ditolak: drone ARMED" }
      : { tone: "ok", label: "Tes motor diizinkan: drone disarmed" };

  const labels = [1, 2, 3, 4].map((id) => {
    const motor = motorById.get(id);
    const active = selectedArms?.includes(MOTOR_ARM[id]) ?? false;
    return {
      arm: MOTOR_ARM[id],
      content: (
        <div className="tm-callout" data-active={active || undefined}>
          <b>M{id}</b>
          {motor ? (
            <>
              <span className="av-num">{fmtNumber(motor.percent, 0)}%</span>
              <span className="av-num">PWM {Math.round(motor.pwm)}</span>
            </>
          ) : (
            <span>tidak ada data</span>
          )}
        </div>
      ),
    };
  });

  return (
    <div className="tm">
      <header className="tm-head">
        <div className="tm-head__title">
          <p className="av-label">Perangkat · aktuator</p>
          <h1 className="av-heading">Tes motor dan thruster</h1>
        </div>
        <DetailLink to="/detail/thruster" label="Buka detail thruster dan motor" />
      </header>

      <section className="tm-safety" aria-labelledby="tm-safety-title">
        <h2 id="tm-safety-title" className="av-sr-only">
          Status keselamatan
        </h2>
        <div className="tm-safety__state">
          <span className="av-chip" data-tone={arm.tone}>
            <StatusIndicator tone={arm.tone} label={arm.label} />
          </span>
          <StatusIndicator tone={permission.tone} label={permission.label} />
          <span className="av-caption">
            Batas thrust motor <b className="av-num">{MOTOR_TEST_MAX_PERCENT}%</b> · Backend {backendOnline ? "online" : "offline"}
          </span>
        </div>
        <p className="tm-safety__warning" role="note">
          <strong>Lepas baling-baling sebelum tes motor.</strong> Tes motor hanya saat drone disarm dan thrust maksimal {MOTOR_TEST_MAX_PERCENT}%.
        </p>
        <div className="tm-safety__stop">
          <EmergencyStopButton />
          <span className="av-caption">Langsung, tanpa konfirmasi.</span>
        </div>
      </section>

      <section className="tm-model" aria-labelledby="tm-model-title">
        <header className="tm-model__head">
          <h2 id="tm-model-title" className="av-label">
            Tata letak motor, tampak atas
          </h2>
          <span className="av-caption">Depan (lengan merah) di atas</span>
        </header>
        <div className="tm-model__view">
          <LazyDroneViewer
            mode="motors"
            armFocus={selectedArms ?? undefined}
            armLabels={labels}
          />
        </div>
        {MOTOR_LAYOUT_VERIFIED ? null : (
          <StatusIndicator
            tone="warn"
            label="Posisi motor pada lengan adalah asumsi (urutan default ArduCopter Quad X, depan = lengan merah). Nomor motor sama dengan output Pixhawk."
          />
        )}
      </section>

      <section className="tm-control" aria-labelledby="tm-control-title">
        <h2 id="tm-control-title" className="av-label">
          Uji aktuator
        </h2>
        <ThrusterTestForm onTargetChange={setTarget} onCommand={setCommand} />
        <div className="tm-command" aria-live="polite">
          <CommandStatus command={command} />
        </div>
        {error ? <p className="av-field__error">{error}</p> : null}
        <ol className="tm-steps" aria-label="Urutan aman sebelum tes">
          <li>
            <b>Pastikan drone disarmed</b>
            <span className="av-caption">Status arm di atas harus DISARMED.</span>
          </li>
          <li>
            <b>Lepas baling-baling</b>
            <span className="av-caption">Wajib untuk tes motor penggerak.</span>
          </li>
          <li>
            <b>Mulai dari thrust rendah</b>
            <span className="av-caption">Motor maksimal {MOTOR_TEST_MAX_PERCENT}%.</span>
          </li>
        </ol>
      </section>

      <section className="tm-output" aria-labelledby="tm-output-title">
        <header className="tm-model__head">
          <h2 id="tm-output-title" className="av-label">
            Output motor aktual
          </h2>
          <span className="av-caption">SERVO_OUTPUT_RAW Pixhawk</span>
        </header>
        {motors && motors.length > 0 ? (
          <table className="av-table tm-table">
            <thead>
              <tr>
                <th scope="col">Motor</th>
                <th scope="col">Posisi (asumsi)</th>
                <th scope="col">PWM</th>
                <th scope="col">Output</th>
              </tr>
            </thead>
            <tbody>
              {motors.map((m) => (
                <tr key={m.id} data-active={selectedArms?.includes(MOTOR_ARM[m.id]) || undefined}>
                  <th scope="row">M{m.id} · output {m.id}</th>
                  <td>{MOTOR_POSITION_LABEL[m.id] ?? "-"}</td>
                  <td className="av-num">{Math.round(m.pwm)}</td>
                  <td>
                    <span className="tm-bar">
                      <span className="tm-meter" aria-hidden>
                        <span style={{ width: `${Math.max(0, Math.min(100, m.percent))}%` }} />
                      </span>
                      <span className="av-num">{fmtNumber(m.percent, 1)}%</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="av-empty">Belum ada data motor dari Pixhawk.</p>
        )}
      </section>
    </div>
  );
}
