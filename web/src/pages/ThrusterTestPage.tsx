import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLive } from "../app/live";
import { LineChart } from "../components/charts/LineChart";
import { Banner, Field, Panel, Segmented } from "../components/ui/kit";
import { num } from "../lib/format";

type Target = "seeder" | "motor_1" | "motor_2" | "motor_3" | "motor_4" | "all_motors";
const TARGETS: { value: Target; label: string }[] = [
  { value: "seeder", label: "Penebar benih" },
  { value: "motor_1", label: "Motor 1" },
  { value: "motor_2", label: "Motor 2" },
  { value: "motor_3", label: "Motor 3" },
  { value: "motor_4", label: "Motor 4" },
  { value: "all_motors", label: "Semua berurutan" },
];
const COLORS = ["#2d5bd8", "#0e9384", "#d6456b", "#e39a1b"];

// posisi motor dilihat dari atas, depan drone = atas gambar
const POS: Record<number, { x: number; y: number; dir: 1 | -1 }> = {
  3: { x: 70, y: 70, dir: 1 },
  1: { x: 230, y: 70, dir: -1 },
  2: { x: 70, y: 230, dir: -1 },
  4: { x: 230, y: 230, dir: 1 },
};

export default function ThrusterTestPage() {
  const { status, history, run, client } = useLive();
  const [params] = useSearchParams();
  const focus = Number(params.get("m")) || null;
  const [target, setTarget] = useState<Target>("seeder");
  const [thrust, setThrust] = useState(20);
  const [duration, setDuration] = useState(2);
  const [propsOff, setPropsOff] = useState(false);
  const [busy, setBusy] = useState(false);

  const motorTarget = target !== "seeder";
  const maxThrust = motorTarget ? 30 : 100;
  const t = Math.min(thrust, maxThrust);
  const armed = status?.armed ?? false;
  const blocked = motorTarget && (armed || !propsOff);
  const motors = status?.motors;

  async function test() {
    setBusy(true);
    await run("Tes thruster", "thruster-test", { target, thrust_percent: t, duration_s: duration });
    setBusy(false);
  }

  return (
    <div className="stack">
      {status && !motors && (
        <Banner tone="info">Pixhawk belum mengirim output motor. Kartu di bawah terisi begitu datanya masuk.</Banner>
      )}
      <div className="page-grid-2">
        <Panel title="Output motor" hue="motor" tag={armed ? "Armed: motor berputar" : "Disarm"}>
          <svg viewBox="0 0 300 300" className="chart" style={{ maxWidth: 420, margin: "0 auto" }} role="img" aria-label="Posisi dan output empat motor, dilihat dari atas">
            <rect x="120" y="105" width="60" height="90" rx="14" fill="#27302f" />
            <path d="M92 92L208 208M208 92L92 208" stroke="#27302f" strokeWidth="9" strokeLinecap="round" />
            <path d="M150 62l10 16h-20z" fill="#d6456b" />
            <text x="150" y="52" textAnchor="middle">depan</text>
            {[1, 2, 3, 4].map((id) => {
              const m = motors?.find((x) => x.id === id);
              const p = POS[id];
              const pct = m?.percent ?? 0;
              const dur = pct > 0 ? Math.max(0.12, 1.1 - pct / 100) : 0;
              const sel = focus === id;
              return (
                <g key={id} transform={`translate(${p.x} ${p.y})`}>
                  <circle r="50" fill={COLORS[id - 1]} opacity={0.08 + pct / 400} />
                  <circle r="50" fill="none" stroke={COLORS[id - 1]} strokeWidth={sel ? 3 : 1.5} strokeDasharray={sel ? "" : "3 5"} />
                  <g style={dur ? { animation: `spin ${dur}s linear infinite ${p.dir === 1 ? "" : "reverse"}`, transformOrigin: "0 0" } : undefined}>
                    <rect x="-44" y="-4" width="88" height="8" rx="4" fill="#47524f" />
                    <rect x="-4" y="-44" width="8" height="88" rx="4" fill="#47524f" />
                  </g>
                  <circle r="14" fill="#27302f" />
                  <text y="5" textAnchor="middle" style={{ fill: "#fff", fontSize: 14, fontWeight: 700 }}>{id}</text>
                  <text y="68" textAnchor="middle" style={{ fill: "var(--ink)", fontSize: 13, fontWeight: 650 }}>
                    {m ? `${Math.round(m.percent)}% · ${m.pwm}` : "—"}
                  </text>
                </g>
              );
            })}
          </svg>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <p className="note">Angka di bawah motor: persen output dan PWM dari Pixhawk (1000–2000).</p>
        </Panel>

        <Panel title="Output 2 menit terakhir" hue="motor">
          <LineChart
            times={history.map((h) => h.t)}
            min={0}
            max={100}
            digits={0}
            series={[1, 2, 3, 4].map((id) => ({
              name: `Motor ${id}`,
              color: COLORS[id - 1],
              unit: "%",
              values: history.map((h) => h.m[id - 1]),
            }))}
          />
        </Panel>
      </div>

      <Panel title="Tes thruster" hue="motor">
        <div className="stack">
          <Segmented value={target} options={TARGETS} onChange={setTarget} />
          {motorTarget && armed && (
            <Banner tone="bad">
              Drone sedang <b>armed</b>. Tes motor hanya boleh saat disarm, backend akan menolaknya.
            </Banner>
          )}
          {motorTarget && (
            <Banner tone="warn">
              Lepas semua baling-baling sebelum tes motor di meja. Thrust motor dibatasi maksimal 30%.
              {target === "all_motors" && ` Durasi berlaku untuk tiap motor, total ${num(duration * 4, 1, "dtk")}.`}
            </Banner>
          )}
          <div className="form-row">
            <Field label={`Thrust ${t}%`} hint={`Mulai dari kecil. Maks ${maxThrust}%`} hue="motor">
              <input type="range" min={0} max={maxThrust} step={1} value={t} onChange={(e) => setThrust(Number(e.target.value))} />
            </Field>
            <Field label={`Durasi ${duration} dtk`} hint="Maks 10 detik" hue="motor">
              <input type="range" min={0.5} max={10} step={0.5} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
            </Field>
          </div>
          {motorTarget && (
            <label className="check">
              <input type="checkbox" checked={propsOff} onChange={(e) => setPropsOff(e.target.checked)} />
              Baling-baling sudah dilepas
            </label>
          )}
          <div className="btn-row">
            <button
              type="button"
              className="btn primary"
              style={{ ["--hue" as string]: "var(--motor)" }}
              disabled={!client || busy || blocked}
              onClick={test}
            >
              Jalankan tes
            </button>
            <span className="note">Tes tidak mengurangi benih dan tidak dicatat sebagai drop. Tombol STOP di kanan atas selalu aktif.</span>
          </div>
        </div>
      </Panel>
    </div>
  );
}
