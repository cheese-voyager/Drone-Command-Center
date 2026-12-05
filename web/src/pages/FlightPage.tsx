import { lazy, Suspense } from "react";
import { useLive } from "../app/live";
import { LineChart } from "../components/charts/LineChart";
import { Panel, Stat, Stats } from "../components/ui/kit";
import { num } from "../lib/format";

const Drone3D = lazy(() => import("../three/Drone3D"));

function Horizon({ pitch, roll }: { pitch: number | null; roll: number | null }) {
  const p = pitch ?? 0;
  const r = roll ?? 0;
  return (
    <svg viewBox="-100 -100 200 200" className="chart" style={{ maxWidth: 230 }} role="img" aria-label={`Horizon buatan: pitch ${num(pitch, 1)} derajat, roll ${num(roll, 1)} derajat`}>
      <defs>
        <clipPath id="hz"><circle r="90" /></clipPath>
      </defs>
      <g clipPath="url(#hz)">
        <g style={{ transform: `rotate(${-r}deg) translateY(${p * 2.4}px)`, transition: "transform .25s" }}>
          <rect x="-200" y="-300" width="400" height="300" fill="#7fb4dc" />
          <rect x="-200" y="0" width="400" height="300" fill="#8a6a45" />
          <line x1="-200" x2="200" y1="0" y2="0" stroke="#fff" strokeWidth="2" />
          {[-20, -10, 10, 20].map((d) => (
            <g key={d}>
              <line x1={d % 20 === 0 ? -28 : -16} x2={d % 20 === 0 ? 28 : 16} y1={-d * 2.4} y2={-d * 2.4} stroke="#fff" strokeWidth="1.6" />
              <text x={34} y={-d * 2.4 + 4} style={{ fill: "#fff", fontSize: 10 }}>{Math.abs(d)}</text>
            </g>
          ))}
        </g>
      </g>
      <circle r="90" fill="none" stroke="var(--ink)" strokeWidth="4" />
      <path d="M-34 0h22l8 8 8-8h22" fill="none" stroke="#ffd34d" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

function Compass({ yaw }: { yaw: number | null }) {
  const y = yaw ?? 0;
  return (
    <svg viewBox="-100 -100 200 200" className="chart" style={{ maxWidth: 230 }} role="img" aria-label={`Arah ${num(yaw, 0)} derajat`}>
      <circle r="90" fill="#fff" stroke="var(--ink)" strokeWidth="4" />
      <g style={{ transform: `rotate(${-y}deg)`, transition: "transform .25s" }}>
        {Array.from({ length: 36 }).map((_, i) => (
          <line key={i} x1="0" x2="0" y1={-84} y2={i % 9 === 0 ? -70 : -77} stroke="var(--ink-3)" strokeWidth={i % 9 === 0 ? 2 : 1} transform={`rotate(${i * 10})`} />
        ))}
        {[["U", 0], ["T", 90], ["S", 180], ["B", 270]].map(([l, a]) => (
          <text key={l as string} x="0" y="-56" textAnchor="middle" transform={`rotate(${a})`} style={{ fill: l === "U" ? "var(--bad)" : "var(--ink)", fontSize: 15, fontWeight: 700 }}>
            {l}
          </text>
        ))}
      </g>
      <path d="M0 -40l12 36h-24z" fill="var(--flight)" />
      <path d="M0 40l8-26h-16z" fill="var(--line)" />
      <text y="6" textAnchor="middle" style={{ fill: "var(--ink)", fontSize: 18, fontWeight: 700 }} dy="38">{yaw == null ? "—" : `${Math.round(y)}°`}</text>
    </svg>
  );
}

export default function FlightPage() {
  const { status: s, history } = useLive();
  const times = history.map((h) => h.t);
  return (
    <div className="stack">
      <div className="page-grid-2">
        <Panel title="Sikap drone" hue="flight" tag="Model mengikuti IMU secara langsung">
          <div style={{ height: 380, margin: "-8px -10px 0", borderRadius: 14, overflow: "hidden", background: "linear-gradient(180deg,#e9eee3,#d3dccf)" }}>
            <Suspense fallback={<p className="note" style={{ padding: 20 }}>Menyiapkan model 3D…</p>}>
              <Drone3D status={s} attitude />
            </Suspense>
          </div>
        </Panel>
        <div className="stack">
          <Panel title="Instrumen" hue="flight">
            <div className="grid cols-2" style={{ justifyItems: "center" }}>
              <Horizon pitch={s?.pitch ?? null} roll={s?.roll ?? null} />
              <Compass yaw={s?.yaw ?? null} />
            </div>
          </Panel>
          <Panel title="IMU" hue="flight">
            <Stats>
              <Stat label="Pitch (naik/turun)" value={num(s?.pitch, 1)} unit="°" />
              <Stat label="Roll (miring)" value={num(s?.roll, 1)} unit="°" />
              <Stat label="Yaw (arah)" value={num(s?.yaw, 0)} unit="°" />
            </Stats>
          </Panel>
        </div>
      </div>

      <Panel title="Ketinggian & kecepatan" hue="flight">
        <Stats>
          <Stat label="Ketinggian" value={num(s?.alt, 1)} unit="m" />
          <Stat label="Kecepatan" value={num(s?.speed, 1)} unit="m/s" />
          <Stat label="Rata-rata kecepatan" value={num(s?.avg_speed, 1)} unit="m/s" />
          <Stat label="Mode" value={s?.mode ?? "—"} />
          <Stat label="Status" value={s ? (s.armed ? "Armed" : "Disarm") : "—"} />
        </Stats>
      </Panel>

      <div className="grid cols-2">
        <Panel title="Ketinggian" hue="flight">
          <LineChart times={times} series={[{ name: "Ketinggian", color: "#7b4bc9", unit: "m", values: history.map((h) => h.alt) }]} />
        </Panel>
        <Panel title="Kecepatan" hue="flight">
          <LineChart times={times} series={[{ name: "Kecepatan", color: "#2d5bd8", unit: "m/s", values: history.map((h) => h.speed) }]} />
        </Panel>
        <Panel title="Pitch, roll, yaw" hue="flight" className="span-2">
          <LineChart
            times={times}
            series={[
              { name: "Pitch", color: "#7b4bc9", unit: "°", values: history.map((h) => h.pitch) },
              { name: "Roll", color: "#0e9384", unit: "°", values: history.map((h) => h.roll) },
            ]}
          />
        </Panel>
      </div>
    </div>
  );
}
