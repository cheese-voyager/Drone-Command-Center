import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DropButton } from "../components/drop/DropButton";
import { LazyDroneViewer } from "../components/drone3d/LazyDroneViewer";
import { COMPONENT_LINKS, DRONE_HOTSPOTS } from "../components/drone3d/hotspots";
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
import { useSettingsStore } from "../store/settingsStore";
import { DEFAULT_MAP_CENTER, GPS_FIX_NAMES } from "../utils/constants";
import { fmtCoord, fmtInt, fmtMinutes, fmtNumber } from "../utils/format";
import { compassFromDeg } from "../utils/weather";
import { WeatherBrief } from "../components/weather/WeatherBrief";
import { batteryTone, gpsTone, missionSummary, seedRatio } from "./overview/overviewText";
import { OVERVIEW_WIDGETS, visibleWidgets, type OverviewWidgetId } from "./overview/widgets";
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

/* ---------- Kartu tetap: drone dan peta ---------- */

function DroneCard() {
  const status = useDroneStore((s) => s.status);
  const stale = useDroneStore((s) => s.stale);
  const lastStatusAt = useDroneStore((s) => s.lastStatusAt);
  const now = useNow();
  const navigate = useNavigate();
  const state = !status ? "offline" : stale ? "stale" : "live";

  return (
    <section className="ov-stage" data-state={state} aria-labelledby="ov-stage-title">
      <header className="ov-cardhead">
        <h2 id="ov-stage-title" className="av-label">
          Drone
        </h2>
        <DetailLink to="/detail/status" label="Buka detail status" />
      </header>

      <div className="ov-stage__model">
        <LazyDroneViewer
          mode="full"
          rotatable
          hotspots={DRONE_HOTSPOTS}
          onHotspot={(spot) => navigate(`/komponen/${spot.id}`)}
          seedFill={status ? seedRatio(status.seed) : null}
          attitude={status ? { pitch: status.pitch, roll: status.roll } : null}
        />
      </div>

      <nav className="ov-parts" aria-label="Penjelasan komponen drone">
        <span className="av-caption">Seret drone untuk memutar, lalu klik komponennya:</span>
        {COMPONENT_LINKS.map((part) => (
          <Link key={part.id} className="av-btn av-btn--secondary av-btn--sm" to={`/komponen/${part.id}`}>
            {part.label}
          </Link>
        ))}
      </nav>

      {state !== "live" ? (
        <p className="ov-stage__state">
          {state === "offline" ? (
            <StatusIndicator tone="offline" label="Tidak ada telemetri. Model tanpa orientasi dan isi benih." />
          ) : (
            <StatusIndicator tone="warn" label={`Orientasi terakhir, ${fmtAge(lastStatusAt, now)}`} />
          )}
        </p>
      ) : null}
    </section>
  );
}

function LiveMap({ center }: { center: { lat: number; lon: number } | null }) {
  return (
    <section className="ov-map" aria-labelledby="ov-map-title">
      <header className="ov-cardhead">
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

/* ---------- Widget data penerbangan ---------- */

function Tile({ id, title, to, detailLabel, action, bare, children }: { id: OverviewWidgetId; title: string; to?: string; detailLabel?: string; action?: ReactNode; bare?: boolean; children: ReactNode }) {
  const headId = `ov-w-${id}`;
  if (bare) {
    // Nilai tunggal: label Readout sudah menjadi judul, jadi tanpa header agar tidak dobel.
    return (
      <section className="ov-tile ov-tile--bare" data-widget={id} aria-label={title}>
        {children}
      </section>
    );
  }
  return (
    <section className="ov-tile" data-widget={id} aria-labelledby={headId}>
      <header className="ov-tile__head">
        <h3 id={headId} className="av-label">
          {title}
        </h3>
        {action}
        {to ? <DetailLink to={to} label={detailLabel} /> : null}
      </header>
      {children}
    </section>
  );
}

function SpeedWidget() {
  const status = useDroneStore((s) => s.status);
  return (
    <Tile id="speed" title="Kecepatan" bare>
      <Readout label="Kecepatan" value={status?.speed} unit="m/s" size="lg" sub={status?.avg_speed != null ? `Rata-rata ${fmtNumber(status.avg_speed)} m/s` : undefined} />
    </Tile>
  );
}

function AltitudeWidget() {
  const alt = useDroneStore((s) => s.status?.alt);
  return (
    <Tile id="altitude" title="Ketinggian" bare>
      <Readout label="Ketinggian" value={alt} unit="m" size="lg" />
    </Tile>
  );
}

function HeadingWidget() {
  const yaw = useDroneStore((s) => s.status?.yaw ?? null);
  return (
    <Tile id="heading" title="Heading" bare>
      <div className="ov-heading">
        <Compass heading={yaw} />
        <Readout label="Heading" value={yaw} unit="°" digits={0} sub={compassFromDeg(yaw) ?? undefined} />
      </div>
    </Tile>
  );
}

function GpsWidget() {
  const status = useDroneStore((s) => s.status);
  const fix = status?.gps_fix ?? null;
  return (
    <Tile id="gps" title="GPS" bare>
      <Readout label="GPS" value={fix === null ? null : GPS_FIX_NAMES[fix] ?? `fix ${fix}`} tone={fix === null ? undefined : gpsTone(fix) === "ok" ? "ok" : "warn"} sub={status?.satellites != null ? `${Math.round(status.satellites)} satelit` : undefined} />
    </Tile>
  );
}

function AttitudeWidget() {
  const status = useDroneStore((s) => s.status);
  const yaw = status?.yaw ?? null;
  return (
    <Tile id="attitude" title="Attitude IMU">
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
    </Tile>
  );
}

function SeedWidget() {
  const seed = useDroneStore((s) => s.status?.seed ?? null);
  const ratio = seedRatio(seed);
  return (
    <Tile id="seed" title="Benih" to="/detail/benih" detailLabel="Buka detail benih">
      <div className="ov-body">
        <div className="ov-body__main">
          <p className="ov-figure">
            <span className="av-display av-num">{fmtInt(seed?.remaining)}</span>
            {seed ? <span className="av-caption">tersisa</span> : null}
          </p>
          <span className="ov-meter ov-meter--seed" aria-hidden>
            <span style={{ width: `${ratio === null ? 0 : ratio * 100}%` }} />
          </span>
        </div>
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
      </div>
    </Tile>
  );
}

function BatteryWidget() {
  const status = useDroneStore((s) => s.status);
  const battery = status?.battery ?? null;
  const tone = batteryTone(battery);
  const percent = battery && Number.isFinite(battery.remaining_percent) ? battery.remaining_percent : null;
  return (
    <Tile id="battery" title="Daya" to="/detail/baterai" detailLabel="Buka detail baterai">
      <div className="ov-body">
        <div className="ov-body__main">
          <p className="ov-figure" data-tone={tone}>
            <span className="av-display av-num">{percent === null ? "-" : Math.round(percent)}</span>
            {percent === null ? null : <span className="av-caption">%</span>}
            {battery?.low ? <StatusIndicator tone="danger" label="Baterai low" /> : null}
          </p>
          <span className="ov-meter ov-meter--power" data-tone={tone} aria-hidden>
            <span style={{ width: `${percent === null ? 0 : Math.max(0, Math.min(100, percent))}%` }} />
          </span>
        </div>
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
      </div>
    </Tile>
  );
}

function DropWidget() {
  const lastDrop = useDroneStore((s) => s.lastDrop);
  const now = useNow(5000);
  return (
    <Tile id="drop" title="Drop terakhir" to="/detail/drop" detailLabel="Buka detail drop">
      {lastDrop ? (
        <div className="ov-drop">
          <p className="ov-figure">
            <span className="av-display av-num">{fmtAge(lastDrop.time * 1000, now)}</span>
          </p>
          <dl className="ov-pairs">
            <div>
              <dt>Thrust</dt>
              <dd className="av-num">{fmtNumber(lastDrop.thrust, 0)}%</dd>
            </div>
            <div>
              <dt>Durasi</dt>
              <dd className="av-num">{fmtNumber(lastDrop.duration)} dtk</dd>
            </div>
          </dl>
          <p className="av-caption av-num">{lastDrop.lat !== null && lastDrop.lon !== null ? fmtCoord(lastDrop.lat, lastDrop.lon) : "Posisi tidak tercatat"}</p>
        </div>
      ) : (
        <p className="av-caption">Belum ada drop pada sesi ini.</p>
      )}
    </Tile>
  );
}

function MotorsWidget() {
  const motors = useDroneStore((s) => s.status?.motors ?? null);
  return (
    <Tile id="motors" title="Output motor" to="/detail/thruster" detailLabel="Buka detail thruster">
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
    </Tile>
  );
}

function SystemWidget() {
  const snapshot = useLinkSnapshot();
  const now = useNow();
  const mode = useDroneStore((s) => s.status?.mode ?? null);
  return (
    <Tile id="system" title="Status sistem" to="/detail/status" detailLabel="Buka detail status">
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
    </Tile>
  );
}

function WeatherWidget({ lat, lon, usingDrone }: { lat: number; lon: number; usingDrone: boolean }) {
  const weather = useWeather(lat, lon);
  const loading = weather.status === "loading";
  return (
    <Tile
      id="weather"
      title={`Cuaca ${usingDrone ? "di posisi drone" : "di titik pantau"}`}
      to="/detail/cuaca"
      detailLabel="Buka detail cuaca"
      action={
        <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={weather.reload} disabled={loading}>
          {loading ? "Memuat" : "Muat ulang"}
        </button>
      }
    >
      <WeatherBrief weather={weather} slots={6} />
    </Tile>
  );
}

function renderWidget(id: OverviewWidgetId, weatherAt: { lat: number; lon: number }, usingDrone: boolean) {
  switch (id) {
    case "speed":
      return <SpeedWidget key={id} />;
    case "altitude":
      return <AltitudeWidget key={id} />;
    case "heading":
      return <HeadingWidget key={id} />;
    case "gps":
      return <GpsWidget key={id} />;
    case "battery":
      return <BatteryWidget key={id} />;
    case "seed":
      return <SeedWidget key={id} />;
    case "attitude":
      return <AttitudeWidget key={id} />;
    case "drop":
      return <DropWidget key={id} />;
    case "motors":
      return <MotorsWidget key={id} />;
    case "system":
      return <SystemWidget key={id} />;
    case "weather":
      return <WeatherWidget key={id} lat={weatherAt.lat} lon={weatherAt.lon} usingDrone={usingDrone} />;
  }
}

function FlightData({ weatherAt, usingDrone }: { weatherAt: { lat: number; lon: number }; usingDrone: boolean }) {
  const hidden = useSettingsStore((s) => s.overviewHidden);
  const shown = visibleWidgets(hidden);
  return (
    <section className="ov-data" aria-labelledby="ov-data-title">
      <header className="ov-datahead">
        <h2 id="ov-data-title" className="av-label">
          Data penerbangan
        </h2>
        <span className="av-caption">
          {shown.length} dari {OVERVIEW_WIDGETS.length} data tampil
        </span>
        <Link className="av-btn av-btn--secondary av-btn--sm" to="/settings#cfg-overview">
          Atur data
        </Link>
      </header>
      {shown.length > 0 ? (
        <div className="ov-grid">{shown.map((widget) => renderWidget(widget.id, weatherAt, usingDrone))}</div>
      ) : (
        <p className="ov-empty av-empty">
          Tidak ada data yang ditampilkan. <Link to="/settings#cfg-overview">Pilih data di Pengaturan</Link>.
        </p>
      )}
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

      <div className="ov-fixed">
        <DroneCard />
        <LiveMap center={center} />
      </div>

      <FlightData weatherAt={weatherAt} usingDrone={center !== null} />
    </div>
  );
}
