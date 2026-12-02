/*
 * Preview pengembangan model drone, terisolasi dari aplikasi.
 * Hanya tersedia lewat `npm run dev` di /drone-preview.html; tidak ikut build produksi
 * (vite build hanya memakai index.html). Nilai slider di sini adalah simulasi preview,
 * bukan telemetri.
 */
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { DroneViewer, PART_LABELS, SEED_CAPACITY, VIEWS, type DroneViewMode, type PartKey } from "../components/drone3d";
import "../styles/globals.css";
import "../styles/dashboard.css";
import "./dronePreview.css";

const MODES = Object.keys(VIEWS) as DroneViewMode[];
const PARTS = Object.keys(PART_LABELS) as PartKey[];

const params = new URLSearchParams(window.location.search);
const initialMode = params.get("mode") as DroneViewMode | null;

function Preview() {
  const [theme, setTheme] = useState<"light" | "dark">(params.get("theme") === "dark" ? "dark" : "light");
  const [mode, setMode] = useState<DroneViewMode>(initialMode && initialMode in VIEWS ? initialMode : "full");
  const [highlight, setHighlight] = useState<PartKey>("rotaryChamber");
  const [fill, setFill] = useState(1);
  const [noSeedData, setNoSeedData] = useState(false);
  const [pitch, setPitch] = useState(0);
  const [roll, setRoll] = useState(0);
  const [motors, setMotors] = useState(false);
  const [orbit, setOrbit] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className="av-app dp-root">
      <main className="dp-stage">
        <DroneViewer
          mode={mode}
          highlight={highlight}
          seedFill={noSeedData ? null : fill}
          attitude={{ pitch, roll }}
          showMotorAssumption={motors}
          interactive={orbit}
        />
      </main>

      <aside className="dp-panel av-body" aria-label="Kontrol preview">
        <h1 className="av-title">Model drone seeder</h1>
        <p className="av-caption">Preview pengembangan. Slider adalah simulasi, bukan telemetri.</p>

        <fieldset className="dp-group">
          <legend className="av-label">Mode tampilan</legend>
          <div className="dp-modes">
            {MODES.map((value) => (
              <button
                key={value}
                type="button"
                className={`av-btn av-btn--sm ${mode === value ? "av-btn--primary" : "av-btn--secondary"}`}
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
              >
                {VIEWS[value].label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="av-field">
          <label className="av-field__label" htmlFor="dp-highlight">Komponen disorot (mode sorotan)</label>
          <select id="dp-highlight" className="av-input" value={highlight} onChange={(e) => setHighlight(e.target.value as PartKey)}>
            {PARTS.map((part) => (
              <option key={part} value={part}>
                {PART_LABELS[part]}
              </option>
            ))}
          </select>
        </div>

        <div className="av-field">
          <label className="av-field__label" htmlFor="dp-fill">
            Isi seed: {noSeedData ? "tidak ada data" : `${Math.round(fill * SEED_CAPACITY)} dari ${SEED_CAPACITY} slot`}
          </label>
          <input id="dp-fill" type="range" min={0} max={1} step={1 / SEED_CAPACITY} value={fill} disabled={noSeedData} onChange={(e) => setFill(Number(e.target.value))} />
        </div>
        <label className="dp-check">
          <input type="checkbox" checked={noSeedData} onChange={(e) => setNoSeedData(e.target.checked)} /> Simulasikan tanpa data seed
        </label>

        <div className="av-field">
          <label className="av-field__label" htmlFor="dp-pitch">Pitch {pitch}°</label>
          <input id="dp-pitch" type="range" min={-30} max={30} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} />
        </div>
        <div className="av-field">
          <label className="av-field__label" htmlFor="dp-roll">Roll {roll}°</label>
          <input id="dp-roll" type="range" min={-30} max={30} value={roll} onChange={(e) => setRoll(Number(e.target.value))} />
        </div>

        <label className="dp-check">
          <input type="checkbox" checked={motors} onChange={(e) => setMotors(e.target.checked)} /> Tampilkan motor (asumsi visual)
        </label>
        <label className="dp-check">
          <input type="checkbox" checked={orbit} onChange={(e) => setOrbit(e.target.checked)} /> Kontrol orbit (evaluasi saja)
        </label>

        <button type="button" className="av-btn av-btn--secondary" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
          {theme === "light" ? "Tema gelap" : "Tema terang"}
        </button>
      </aside>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Preview />
  </StrictMode>,
);
