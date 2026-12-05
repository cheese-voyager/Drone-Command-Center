import { useState } from "react";
import { useLive } from "../app/live";
import { Banner, NumberField, Panel, Stat, Stats } from "../components/ui/kit";

function Hopper({ loaded, remaining }: { loaded: number; remaining: number }) {
  const f = loaded > 0 ? Math.max(0, Math.min(1, remaining / loaded)) : 0;
  const top = 40 + (1 - f) * 150;
  const dots = Math.round(f * 46);
  return (
    <svg viewBox="0 0 260 300" className="chart" style={{ maxWidth: 300 }} role="img" aria-label={`Hopper berisi ${remaining} dari ${loaded} benih`}>
      <defs>
        <clipPath id="hop"><path d="M40 40h180l-34 160h-112z" /></clipPath>
      </defs>
      <path d="M40 40h180l-34 160h-112z" fill="#eef3e8" />
      <g clipPath="url(#hop)">
        <rect x="30" y={top} width="200" height="200" fill="#4c9a2a" opacity=".92" style={{ transition: "y .6s cubic-bezier(.2,.7,.2,1)" }} />
        {Array.from({ length: dots }).map((_, i) => {
          const cx = 56 + ((i * 0.6180339) % 1) * 148;
          const cy = top + 12 + ((i * 0.7548776) % 1) * Math.max(8, 168 - (top - 40));
          return <ellipse key={i} cx={cx} cy={cy} rx="5" ry="3.4" fill="#2f6b14" opacity=".55" transform={`rotate(${(i * 37) % 180} ${cx} ${cy})`} />;
        })}
      </g>
      <path d="M40 40h180l-34 160h-112z" fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinejoin="round" />
      <rect x="104" y="200" width="52" height="30" rx="6" fill="#27302f" />
      <path d="M118 230h24l-4 22h-16z" fill="#27302f" />
      <text x="130" y="276" textAnchor="middle" style={{ fill: "var(--ink)", fontSize: 18, fontWeight: 700 }}>
        {remaining} / {loaded}
      </text>
    </svg>
  );
}

export default function SeedPage() {
  const { status, run, client } = useLive();
  const seed = status?.seed;
  const [loaded, setLoaded] = useState(200);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const mismatch = seed ? seed.dropped > seed.loaded : false;

  async function save() {
    setBusy(true);
    const r = await run("Isi benih", "seed-load", { loaded });
    if (r.ok) setSure(false);
    setBusy(false);
  }

  return (
    <div className="stack">
      {seed && seed.loaded > 0 && seed.remaining === 0 && <Banner tone="bad">Benih habis. Isi lagi sebelum melakukan drop.</Banner>}
      {seed && seed.loaded === 0 && <Banner tone="info">Belum ada benih dimuat. Isi jumlahnya di bawah sebelum terbang.</Banner>}
      {mismatch && <Banner tone="warn">Jumlah drop lebih besar dari benih yang dimuat. Periksa isi hopper.</Banner>}

      <div className="page-grid-2">
        <Panel title="Hopper" hue="seed">
          <div style={{ display: "grid", placeItems: "center" }}>
            <Hopper loaded={seed?.loaded ?? 0} remaining={seed?.remaining ?? 0} />
          </div>
        </Panel>
        <div className="stack">
          <Panel title="Hitungan benih" hue="seed">
            <Stats>
              <Stat label="Dimuat" value={seed ? String(seed.loaded) : "—"} />
              <Stat label="Sudah di-drop" value={seed ? String(seed.dropped) : "—"} />
              <Stat label="Sisa" value={seed ? String(seed.remaining) : "—"} />
            </Stats>
            <p className="note" style={{ marginTop: 12 }}>
              Hitungan ini dicatat dari perintah drop, bukan dari sensor. Kalau ada benih yang macet, angkanya bisa berbeda dari isi hopper sebenarnya.
            </p>
          </Panel>
          <Panel title="Isi benih" hue="seed">
            <div className="stack">
              <NumberField label="Jumlah benih dimuat" value={loaded} onChange={setLoaded} min={0} hint="Hitungan sudah di-drop kembali ke 0" />
              <label className="check">
                <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
                Hopper sudah diisi sebanyak ini
              </label>
              <div className="btn-row">
                <button type="button" className="btn primary" style={{ ["--hue" as string]: "var(--seed)" }} disabled={!client || busy || !sure || !(loaded >= 0)} onClick={save}>
                  Simpan jumlah benih
                </button>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
