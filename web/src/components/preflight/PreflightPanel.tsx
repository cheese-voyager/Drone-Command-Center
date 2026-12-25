import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CardHead } from "../av/CardHead";
import { StatusIndicator } from "../av/StatusIndicator";
import { armState } from "../layout/linkHealth";
import { useLinkSnapshot } from "../layout/LinkStatus";
import { preflightChecks, preflightPassed, type PreflightCheck } from "./checks";
import { SlideToLaunch } from "./SlideToLaunch";
import { useWeather } from "../../hooks/useWeather";
import { useDroneStore } from "../../store/droneStore";
import { assessSlot, pickCurrentSlot } from "../../utils/weather";
import { useWeatherLocation } from "../../pages/weather/useWeatherLocation";
import "../../styles/pages/preflight.css";

function CheckList({ checks }: { checks: PreflightCheck[] }) {
  return (
    <ul className="pf-checks">
      {checks.map((check) => (
        <li key={check.key}>
          <StatusIndicator tone={check.ok === true ? "ok" : check.ok === null ? "offline" : check.required ? "danger" : "warn"} label={check.label} />
          <span className="av-caption">{check.detail}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Preflight di halaman Flight History. Menyelesaikannya hanya membuka kunci drop di browser ini:
 * backend tidak punya perintah takeoff, jadi tidak ada yang dikirim ke drone dari sini.
 */
export function PreflightPanel() {
  const navigate = useNavigate();
  const status = useDroneStore((s) => s.status);
  const done = useDroneStore((s) => s.preflightDone);
  const setPreflightDone = useDroneStore((s) => s.setPreflightDone);
  const snapshot = useLinkSnapshot();
  const { lat, lon } = useWeatherLocation();
  const slot = pickCurrentSlot(useWeather(lat, lon).slots);
  const [siteClear, setSiteClear] = useState(false);

  const checks = preflightChecks(snapshot, status, slot ? assessSlot(slot) : null);
  const required = checks.filter((check) => check.required);
  const missing = required.filter((check) => check.ok !== true).map((check) => check.label.toLowerCase());
  if (!siteClear) missing.push("konfirmasi area");
  const arm = armState(snapshot);

  // Setelah selesai cukup satu baris, supaya riwayat terbang di bawahnya tetap terlihat.
  if (done) {
    return (
      <section className="av-card pf pf-done" aria-label="Preflight">
        <StatusIndicator tone="ok" label="Preflight selesai, drop terbuka" />
        <Link className="av-btn av-btn--primary av-btn--sm" to="/dashboard">
          Buka Overview
        </Link>
      </section>
    );
  }

  return (
    <section className="pf" aria-labelledby="pf-title">
      <header className="av-pagehead">
        <h2 id="pf-title" className="av-title">
          Preflight
        </h2>
        <StatusIndicator tone={arm.tone} label={arm.label} />
      </header>

      <div className="pf-body">
        <section className="av-card" aria-labelledby="pf-required">
          <CardHead id="pf-required" title="Wajib terpenuhi" />
          <CheckList checks={required} />
        </section>

        <div className="pf-side">
          <section className="av-card" aria-labelledby="pf-advice">
            <CardHead id="pf-advice" title="Anjuran" />
            <CheckList checks={checks.filter((check) => !check.required)} />
          </section>

          <section className="av-card pf-launch" aria-label="Mulai misi">
            <label className="av-check">
              <input type="checkbox" checked={siteClear} onChange={(e) => setSiteClear(e.target.checked)} />
              <span>
                <b>Kabel sudah dilepas dan area drop aman</b>
              </span>
            </label>
            <SlideToLaunch
              disabled={!preflightPassed(checks) || !siteClear}
              label="Geser untuk mulai misi"
              hint="Membuka kunci drop dan masuk ke Overview. Drone tidak lepas landas dari sini."
              onLaunch={() => {
                setPreflightDone();
                navigate("/dashboard");
              }}
            />
            {missing.length > 0 ? (
              <p className="pf-missing" role="status">
                Belum terpenuhi: {missing.join(", ")}.
              </p>
            ) : null}
            <Link className="av-btn av-btn--ghost av-btn--sm" to="/dashboard">
              Pantau saja, drop tetap terkunci
            </Link>
          </section>
        </div>
      </div>
    </section>
  );
}
