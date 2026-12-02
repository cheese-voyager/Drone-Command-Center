import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DropButton } from "../components/drop/DropButton";
import { LazyDroneViewer } from "../components/drone3d/LazyDroneViewer";
import { DetailLink } from "../components/detail/DetailLink";
import { DroneMap } from "../components/map/DroneMap";
import { DroneMarker } from "../components/map/DroneMarker";
import { SiteMarker } from "../components/map/SiteMarker";
import { Readout } from "../components/av/Readout";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { useLinkSnapshot } from "../components/layout/LinkStatus";
import { fmtAge, linkRows } from "../components/layout/linkHealth";
import { useWeather } from "../hooks/useWeather";
import { useDroneStore } from "../store/droneStore";
import { DEFAULT_MAP_CENTER, GPS_FIX_NAMES } from "../utils/constants";
import { fmtCoord, fmtInt, fmtMinutes, fmtNumber } from "../utils/format";
import { compassFromDeg } from "../utils/weather";
import { WeatherBrief } from "../components/weather/WeatherBrief";
import { batteryTone, gpsTone, missionSummary, seedRatio } from "./overview/overviewText";
import "../styles/pages/overview.css";


function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** Kompas heading: jarum hanya digambar bila yaw tersedia. */
function Compass({ heading }: { heading: number | null }) {
  return (
    <svg className="ov-compass" viewBox="0 0 64 64" width="56" height="56" aria-hidden>
      <circle cx="32" cy="32" r="29" />
      {[0, 90, 180, 270].map((deg) => (
        <line key={deg} x1="32" y1="5" x2="32" y2="10" transform={`rotate(${deg} 32 32)`} />
      ))}
      <text x="32" y="20" textAnchor="middle">U</text>
      {heading !== null ? <path className="ov-compass__needle" d="M32 12 L36 33 L32 30 L28 33 Z" transform={`rotate(${heading} 32 32)`} /> : null}
    </svg>
  );
}

function SectionHead({ id, title, to, label }: { id: string; title: string; to: string; label: string }) {
  return (
    <header className="ov-sectionhead">
      <h2 id={id} className="av-label">
        {title}
      </h2>
      <DetailLink to={to} label={label} />
    </header>
  );
}

function DroneStage() {
  const status = useDroneStore((s) => s.status);
  const stale = useDroneStore((s) => s.stale);
  const lastStatusAt = useDroneStore((s) => s.lastStatusAt);
  const now = useNow();
  const yaw = status?.yaw ?? null;
  const fix = status?.gps_fix ?? null;
  const state = !status ? "offline" : stale ? "stale" : "live";
  const motors = status?.motors ?? null;

  return (
    <section className="ov-stage" data-state={state} aria-labelledby="ov-stage-title">
      <h2 id="ov-stage-title" className="av-sr-only">
        Drone dan telemetri utama
      </h2>

      <div className="ov-stage__model">
        <LazyDroneViewer mode="full" seedFill={status ? seedRatio(status.seed) : null} attitude={status ? { pitch: status.pitch, roll: status.roll } : null} />
      </div>

      {state !== "live" ? (
        <p className="ov-stage__state">
          {state === "offline" ? (
            <StatusIndicator tone="offline" label="Tidak ada telemetri. Model tanpa orientasi dan isi benih." />
          ) : (
            <StatusIndicator tone="warn" label={`Orientasi terakhir, ${fmtAge(lastStatusAt, now)}`} />
          )}
        </p>
      ) : null}

      <div className="ov-float ov-float--alt">
        <Readout label="Ketinggian" value={status?.alt} unit="m" size="lg" />
      </div>
      <div className="ov-float ov-float--speed">
        <Readout label="Kecepatan" value={status?.speed} unit="m/s" size="lg" sub={status?.avg_speed != null ? `Rata-rata ${fmtNumber(status.avg_speed)} m/s` : undefined} />
      </div>
      <div className="ov-float ov-float--heading">
        <Compass heading={yaw} />
        <Readout label="Heading" value={yaw} unit="°" digits={0} sub={compassFromDeg(yaw) ?? undefined} />
      </div>
      <div className="ov-float ov-float--attitude">
        <span className="av-label">Attitude IMU</span>
        <dl className="ov-attitude">
          <div>
            <dt>Pitch</dt>
            <dd className="av-num">{status?.pitch != null ? `${fmtNumber(status.pitch)}°` : "-"}</dd>
          </div>
          <div>
            <dt>Roll</dt>
            <dd className="av-num">{status?.roll != null ? `${fmtNumber(status.roll)}°` : "-"}</dd>
          </div>
          <div>
            <dt>Yaw</dt>
            <dd className="av-num">{yaw != null ? `${fmtNumber(yaw, 0)}°` : "-"}</dd>
          </div>
        </dl>
      </div>
      <div className="ov-float ov-float--gps">
        <Readout label="GPS" value={fix === null ? null : GPS_FIX_NAMES[fix] ?? `fix ${fix}`} tone={fix === null ? undefined : gpsTone(fix) === "ok" ? "ok" : "warn"} sub={status?.satellites != null ? `${Math.round(status.satellites)} satelit` : undefined} />
      </div>

      <div className="ov-motors">
        <div className="ov-motors__head">
          <span className="av-label">Output motor</span>
          <DetailLink to="/detail/thruster" label="Buka detail thruster" />
        </div>
        {motors && motors.length > 0 ? (
          <ol className="ov-motors__list">
            {motors.map((motor) => (
              <li key={motor.id}>
                <span className="ov-motors__id">M{motor.id}</span>
                <span className="ov-meter" aria-hidden>
                  <span style={{ width: `${Math.max(0, Math.min(100, motor.percent))}%` }} />
                </span>
                <span className="av-num ov-motors__pct">{fmtNumber(motor.percent, 0)}%</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="av-caption">Belum ada data motor.</p>
        )}
      </div>
    </section>
  );
}

function LiveMap({ center }: { center: { lat: number; lon: number } | null }) {
  return (
    <section className="ov-map" aria-labelledby="ov-map-title">
      <header className="ov-sectionhead">
        <h2 id="ov-map-title" className="av-label">
          Posisi live
        </h2>
        <span className="av-caption av-num">{center ? fmtCoord(center.lat, center.lon) : "Posisi GPS belum tersedia"}</span>
        <DetailLink to="/detail/peta" label="Buka detail peta" />
      </header>
      <div className="ov-map__view">
        <DroneMap center={center ?? DEFAULT_MAP_CENTER} zoom={17} className="ov-mapview">
          <SiteMarker site={DEFAULT_MAP_CENTER} label="ITENAS Bandung" />
          {center ? <DroneMarker lat={center.lat} lon={center.lon} /> : null}
        </DroneMap>
        {!center ? <p className="ov-map__note av-caption">Peta di titik pantau ITENAS sampai GPS drone tersedia.</p> : null}
      </div>
    </section>
  );
}

function SeedSection() {
  const seed = useDroneStore((s) => s.status?.seed ?? null);
  const ratio = seedRatio(seed);
  return (
    <section className="ov-block" aria-labelledby="ov-seed-title">
      <SectionHead id="ov-seed-title" title="Benih" to="/detail/benih" label="Buka detail benih" />
      <p className="ov-figure">
        <span className="av-display av-num">{fmtInt(seed?.remaining)}</span>
        {seed ? <span className="av-caption">tersisa</span> : null}
      </p>
      <span className="ov-meter ov-meter--seed" aria-hidden>
        <span style={{ width: `${ratio === null ? 0 : ratio * 100}%` }} />
      </span>
      <dl className="ov-pairs">
        <div>
          <dt>Dimuat</dt>
          <dd className="av-num">{fmtInt(seed?.loaded)}</dd>
        </div>
        <div>
          <dt>Ditebar</dt>
          <dd className="av-num">{fmtInt(seed?.dropped)}</dd>
        </div>
      </dl>
    </section>
  );
}

function PowerSection() {
  const status = useDroneStore((s) => s.status);
  const battery = status?.battery ?? null;
  const tone = batteryTone(battery);
  const percent = battery && Number.isFinite(battery.remaining_percent) ? battery.remaining_percent : null;
  return (
    <section className="ov-block" aria-labelledby="ov-power-title">
      <SectionHead id="ov-power-title" title="Daya" to="/detail/baterai" label="Buka detail baterai" />
      <p className="ov-figure" data-tone={tone}>
        <span className="av-display av-num">{percent === null ? "-" : Math.round(percent)}</span>
        {percent === null ? null : <span className="av-caption">%</span>}
        {battery?.low ? <StatusIndicator tone="danger" label="Baterai low" /> : null}
      </p>
      <span className="ov-meter ov-meter--power" data-tone={tone} aria-hidden>
        <span style={{ width: `${percent === null ? 0 : Math.max(0, Math.min(100, percent))}%` }} />
      </span>
      <dl className="ov-pairs">
        <div>
          <dt>Estimasi terbang</dt>
          <dd className="av-num">{fmtMinutes(battery?.estimated_minutes_left)}</dd>
        </div>
        <div>
          <dt>Tegangan</dt>
          <dd className="av-num">{status?.voltage != null ? `${fmtNumber(status.voltage, 1)} V` : "-"}</dd>
        </div>
        <div>
          <dt>Arus</dt>
          <dd className="av-num">
            {status?.current != null ? `${fmtNumber(status.current)} A` : "-"}
            {battery?.avg_current != null ? <small> rata-rata {fmtNumber(battery.avg_current)} A</small> : null}
          </dd>
        </div>
        <div>
          <dt>Sisa kapasitas</dt>
          <dd className="av-num">{battery ? `${fmtNumber(battery.remaining_mah, 0)} mAh` : "-"}</dd>
        </div>
      </dl>
    </section>
  );
}

function SystemSection() {
  const snapshot = useLinkSnapshot();
  const now = useNow();
  const mode = useDroneStore((s) => s.status?.mode ?? null);
  return (
    <section className="ov-block ov-system" aria-labelledby="ov-system-title">
      <header className="ov-sectionhead">
        <h2 id="ov-system-title" className="av-label">
          Status sistem
        </h2>
        <DetailLink to="/detail/status" label="Buka detail status" />
      </header>
      <dl className="ov-rows">
        {linkRows(snapshot, now).map((row) => (
          <div key={row.key}>
            <dt>{row.label}</dt>
            <dd>
              <StatusIndicator tone={row.tone} label={row.value} />
            </dd>
          </div>
        ))}
        <div>
          <dt>Mode terbang</dt>
          <dd className="av-num">{mode ?? "-"}</dd>
        </div>
      </dl>
    </section>
  );
}

function WeatherSection({ lat, lon, usingDrone }: { lat: number; lon: number; usingDrone: boolean }) {
  const weather = useWeather(lat, lon);
  const loading = weather.status === "loading";

  return (
    <section className="ov-block ov-weather" aria-labelledby="ov-weather-title">
      <header className="ov-sectionhead">
        <h2 id="ov-weather-title" className="av-label">
          Cuaca {usingDrone ? "di posisi drone" : "di titik pantau"}
        </h2>
        <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={weather.reload} disabled={loading}>
          {loading ? "Memuat" : "Muat ulang"}
        </button>
        <DetailLink to="/detail/cuaca" label="Buka detail cuaca" />
      </header>
      <WeatherBrief weather={weather} slots={6} />
    </section>
  );
}

export function DashboardPage() {
  const status = useDroneStore((s) => s.status);
  const stale = useDroneStore((s) => s.stale);
  const error = useDroneStore((s) => s.error);
  const lastStatusAt = useDroneStore((s) => s.lastStatusAt);
  const now = useNow(5000);
  const center = status && status.lat !== null && status.lon !== null ? { lat: status.lat, lon: status.lon } : null;
  const weatherAt = center ?? DEFAULT_MAP_CENTER;

  return (
    <div className="ov">
      <header className="ov-head">
        <div className="ov-head__title">
          <p className="av-label">Overview · mode terbang</p>
          <h1 className="av-hero">{status ? status.mode ?? "Mode tidak diketahui" : "Menunggu telemetri"}</h1>
          <p className="ov-head__summary">{missionSummary(status, stale, fmtAge(lastStatusAt, now))}</p>
          {error ? <p className="av-field__error">{error}</p> : null}
        </div>
        <nav className="ov-actions" aria-label="Kontrol cepat">
          <div className="ov-actions__drop">
            <DropButton />
            <span className="av-caption">Selalu dikonfirmasi sebelum dikirim.</span>
          </div>
          <Link className="av-btn av-btn--secondary" to="/drop">
            Atur drop
          </Link>
          <Link className="av-btn av-btn--secondary" to="/thruster">
            Tes motor
          </Link>
        </nav>
      </header>

      <DroneStage />

      <div className="ov-side">
        <LiveMap center={center} />
        <div className="ov-split">
          <SeedSection />
          <PowerSection />
        </div>
      </div>

      <div className="ov-foot">
        <SystemSection />
        <WeatherSection lat={weatherAt.lat} lon={weatherAt.lon} usingDrone={center !== null} />
      </div>
    </div>
  );
}
