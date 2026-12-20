import { useState } from "react";
import { DetailLink } from "../../components/detail/DetailLink";
import { Readout } from "../../components/av/Readout";
import { Insight } from "../../components/av/Insight";
import { StatusIndicator } from "../../components/av/StatusIndicator";
import { LineChart } from "../../components/charts/LineChart";
import { useLinkSnapshot } from "../../components/layout/LinkStatus";
import { linkRows } from "../../components/layout/linkHealth";
import { DroneMap } from "../../components/map/DroneMap";
import { DroneMarker } from "../../components/map/DroneMarker";
import { SiteMarker } from "../../components/map/SiteMarker";
import { WeatherBrief } from "../../components/weather/WeatherBrief";
import { useDropHistory } from "../../hooks/useDropHistory";
import { useWeather } from "../../hooks/useWeather";
import { useDroneStore } from "../../store/droneStore";
import type { WidgetSize } from "../../store/overviewWidgetsStore";
import { DEFAULT_MAP_CENTER, GPS_FIX_NAMES } from "../../utils/constants";
import { fmtClock, fmtCoord, fmtInt, fmtMinutes, fmtNumber } from "../../utils/format";
import { compassFromDeg } from "../../utils/weather";
import { interpretAttitude, interpretBattery, interpretDropReadiness, interpretFlight, interpretGps, interpretLink, interpretMotors, interpretSeed } from "../../utils/interpret";
import { DroneStage } from "./DroneStage";
import { batteryTone, gpsTone, seedRatio } from "./overviewText";
import { useSceneMode } from "./sceneMode";
import { TileHealth, type TileState } from "./TileHealth";
import { useNow } from "./useNow";

/*
 * Widget Overview. Setiap ukuran punya komposisi sendiri (bukan kartu yang diregangkan):
 * kecil = satu angka utama, sedang = angka + rincian berdampingan, lebar = rincian penuh.
 * Semua angka berasal dari store telemetri; tanpa data tampil "-" atau keadaan kosong kecil di widget itu.
 */

export interface WidgetProps {
  size: WidgetSize;
  /** Mode atur widget aktif: widget interaktif (drone) kembali ke tampilan diam. */
  editing?: boolean;
}

/** Drone 3D: Monitor (kamera tetap) atau Inspect (orbit, pilih komponen), selalu di dalam widget ini. */
export function DroneWidget({ editing = false }: WidgetProps) {
  const [scene, setScene] = useSceneMode(editing);
  return (
    <section className="ov-block ov-media" aria-labelledby="ov-drone-title">
      <SectionHead id="ov-drone-title" title="Drone 3D" />
      <DroneStage scene={scene} onScene={setScene} />
    </section>
  );
}

/** Peta live. Gulir halaman tidak di-zoom oleh peta; zoom lewat tombol, cubit, atau dua kali klik. */
export function MapWidget() {
  const status = useDroneStore((s) => s.status);
  const center = status && status.lat !== null && status.lon !== null ? { lat: status.lat, lon: status.lon } : null;
  const [tiles, setTiles] = useState<TileState>("loading");
  return (
    <section className="ov-block ov-media" aria-labelledby="ov-map-title">
      <header className="ov-sectionhead">
        <h2 id="ov-map-title" className="av-label">
          Posisi live
        </h2>
        <span className="av-caption av-num ov-media__meta">{center ? fmtCoord(center.lat, center.lon) : "GPS drone belum tersedia"}</span>
        <DetailLink to="/detail/peta" label="Buka detail peta" />
      </header>
      <div className="ov-media__frame ov-map" data-tiles={tiles}>
        <DroneMap center={center ?? DEFAULT_MAP_CENTER} zoom={17} className="ov-mapview" scrollWheelZoom={false}>
          <TileHealth onChange={setTiles} />
          <SiteMarker site={DEFAULT_MAP_CENTER} label="ITENAS Bandung" />
          {center ? <DroneMarker lat={center.lat} lon={center.lon} /> : null}
        </DroneMap>
        {tiles === "failed" ? (
          <p className="ov-media__note" role="status">
            <StatusIndicator tone="warn" label="Peta dasar tidak termuat" />
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** Kompas heading: jarum hanya digambar bila yaw tersedia. */
function Compass({ heading }: { heading: number | null }) {
  return (
    <svg className="ov-compass" viewBox="0 0 64 64" width="48" height="48" aria-hidden>
      <circle cx="32" cy="32" r="29" />
      {[0, 90, 180, 270].map((deg) => (
        <line key={deg} x1="32" y1="5" x2="32" y2="10" transform={`rotate(${deg} 32 32)`} />
      ))}
      <text x="32" y="20" textAnchor="middle">
        U
      </text>
      {heading !== null ? <path className="ov-compass__needle" d="M32 12 L36 33 L32 30 L28 33 Z" transform={`rotate(${heading} 32 32)`} /> : null}
    </svg>
  );
}

/** Instrumen penerbangan: ketinggian, kecepatan, heading, GPS. Kecil = 2 x 2, sedang = satu baris. */
export function FlightWidget() {
  const status = useDroneStore((s) => s.status);
  const yaw = status?.yaw ?? null;
  const fix = status?.gps_fix ?? null;
  return (
    <section className="ov-block" aria-labelledby="ov-flight-title">
      <SectionHead id="ov-flight-title" title="Penerbangan" to="/detail/penerbangan" label="Buka detail penerbangan" />
      <div className="ov-flight">
        <Readout label="Ketinggian" value={status?.alt} unit="m" size="lg" />
        <Readout label="Kecepatan" value={status?.speed} unit="m/s" size="lg" sub={status?.avg_speed != null ? `Rata-rata ${fmtNumber(status.avg_speed)} m/s` : undefined} />
        <div className="ov-flight__heading">
          <Compass heading={yaw} />
          <Readout label="Heading" value={yaw} unit="°" digits={0} sub={compassFromDeg(yaw) ?? undefined} />
        </div>
        <Readout
          label="GPS"
          value={fix === null ? null : GPS_FIX_NAMES[fix] ?? `fix ${fix}`}
          tone={fix === null ? undefined : gpsTone(fix) === "ok" ? "ok" : "warn"}
          sub={status?.satellites != null ? `${Math.round(status.satellites)} satelit` : undefined}
        />
      </div>
      <Insight insight={status && !status.armed ? interpretFlight(status) : interpretGps(fix, status?.satellites)} compact />
    </section>
  );
}

function SectionHead({ id, title, to, label }: { id: string; title: string; to?: string; label?: string }) {
  return (
    <header className="ov-sectionhead">
      <h2 id={id} className="av-label">
        {title}
      </h2>
      {to && label ? <DetailLink to={to} label={label} /> : null}
    </header>
  );
}

function Meter({ value, tone, kind }: { value: number | null; tone?: string; kind?: string }) {
  return (
    <span className={`ov-meter${kind ? ` ov-meter--${kind}` : ""}`} data-tone={tone} aria-hidden>
      <span style={{ width: `${value === null ? 0 : Math.max(0, Math.min(100, value))}%` }} />
    </span>
  );
}

export function PowerWidget({ size }: WidgetProps) {
  const status = useDroneStore((s) => s.status);
  const battery = status?.battery ?? null;
  const tone = batteryTone(battery);
  const percent = battery && Number.isFinite(battery.remaining_percent) ? battery.remaining_percent : null;
  return (
    <section className="ov-block" aria-labelledby="ov-power-title">
      <SectionHead id="ov-power-title" title="Daya" to="/detail/baterai" label="Buka detail baterai" />
      <div className="ov-w__split">
        <div className="ov-w__lead">
          <p className="ov-figure" data-tone={tone}>
            <span className="av-display av-num">{percent === null ? "-" : Math.round(percent)}</span>
            {percent === null ? null : <span className="av-caption">%</span>}
            {battery?.low ? <StatusIndicator tone="danger" label="Baterai low" /> : null}
          </p>
          <Meter value={percent} tone={tone} kind="power" />
          {/* Estimasi terbang adalah keputusan operator berikutnya, jadi menempel pada angka utama. */}
          <dl className="ov-pairs ov-pairs--one">
            <div>
              <dt>Estimasi terbang</dt>
              <dd className="av-num ov-power__eta">{fmtMinutes(battery?.estimated_minutes_left)}</dd>
            </div>
          </dl>
        </div>
        {size === "s" ? null : (
          // Rincian listrik sebagai daftar instrumen, tingginya setara kolom kiri.
          <dl className="ov-rows ov-power__rows">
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
        )}
      </div>
      <Insight insight={interpretBattery(battery)} compact />
    </section>
  );
}

export function SeedWidget({ size }: WidgetProps) {
  const seed = useDroneStore((s) => s.status?.seed ?? null);
  const ratio = seedRatio(seed);
  return (
    <section className="ov-block" aria-labelledby="ov-seed-title">
      <SectionHead id="ov-seed-title" title="Benih" to="/detail/benih" label="Buka detail benih" />
      <div className="ov-w__split">
        <div className="ov-w__lead">
          <p className="ov-figure">
            <span className="av-display av-num">{fmtInt(seed?.remaining)}</span>
            {seed ? <span className="av-caption">tersisa</span> : null}
          </p>
          <Meter value={ratio === null ? null : ratio * 100} kind="seed" />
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
          {size === "m" ? (
            <div>
              <dt>Isi magazine</dt>
              <dd className="av-num">{ratio === null ? "-" : `${Math.round(ratio * 100)}%`}</dd>
            </div>
          ) : null}
        </dl>
      </div>
      <Insight insight={interpretSeed(seed)} compact />
    </section>
  );
}

export function SystemWidget({ size }: WidgetProps) {
  const snapshot = useLinkSnapshot();
  const now = useNow();
  const mode = useDroneStore((s) => s.status?.mode ?? null);
  return (
    <section className="ov-block ov-system" aria-labelledby="ov-system-title">
      <SectionHead id="ov-system-title" title="Status sistem" to="/detail/status" label="Buka detail status" />
      <dl className={`ov-rows${size === "m" ? " ov-rows--two" : ""}`}>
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
      <Insight insight={interpretLink(snapshot)} compact />
    </section>
  );
}

export function MotorsWidget({ size }: WidgetProps) {
  const motors = useDroneStore((s) => s.status?.motors ?? null);
  return (
    <section className="ov-block" aria-labelledby="ov-motors-title">
      <SectionHead id="ov-motors-title" title="Output motor" to="/detail/thruster" label="Buka detail thruster" />
      {!motors || motors.length === 0 ? (
        <p className="av-caption">Belum ada data motor.</p>
      ) : (
        <ol className="ov-motors__list" data-size={size}>
          {motors.map((motor) => (
            <li key={motor.id}>
              <span className="ov-motors__id">M{motor.id}</span>
              {size === "s" ? null : <Meter value={motor.percent} />}
              <span className="av-num ov-motors__pct">{fmtNumber(motor.percent, 0)}%</span>
              {size === "l" ? <span className="av-caption av-num ov-motors__pwm">{fmtInt(motor.pwm)} µs</span> : null}
            </li>
          ))}
        </ol>
      )}
      <Insight insight={interpretMotors(motors)} compact />
    </section>
  );
}

export function AttitudeWidget() {
  const status = useDroneStore((s) => s.status);
  const yaw = status?.yaw ?? null;
  return (
    <section className="ov-block" aria-labelledby="ov-attitude-title">
      <h2 id="ov-attitude-title" className="av-label">
        Attitude IMU
      </h2>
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
      <Insight insight={interpretAttitude(status?.pitch, status?.roll)} compact />
    </section>
  );
}

export function WeatherWidget({ size }: WidgetProps) {
  const lat = useDroneStore((s) => s.status?.lat ?? null);
  const lon = useDroneStore((s) => s.status?.lon ?? null);
  const usingDrone = lat !== null && lon !== null;
  const weather = useWeather(usingDrone ? lat : DEFAULT_MAP_CENTER.lat, usingDrone ? lon : DEFAULT_MAP_CENTER.lon);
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
      <WeatherBrief weather={weather} slots={size === "l" ? 8 : 4} />
    </section>
  );
}

/** Ketinggian dan kecepatan dari riwayat telemetri sesi ini (store), bukan data contoh. */
export function TrendWidget({ size }: WidgetProps) {
  const history = useDroneStore((s) => s.history);
  const series = [{ label: "Ketinggian (m)", color: "var(--av-chart-1)", values: history.map((sample) => sample.alt) }];
  if (size === "l") series.push({ label: "Kecepatan (m/s)", color: "var(--av-chart-2)", values: history.map((sample) => sample.speed) });
  return (
    <section className="ov-block" aria-labelledby="ov-trend-title">
      <SectionHead id="ov-trend-title" title={size === "l" ? "Tren ketinggian dan kecepatan" : "Tren ketinggian"} to="/detail/penerbangan" label="Buka detail penerbangan" />
      <LineChart series={series} height={size === "l" ? 140 : 110} format={(v) => fmtNumber(v)} />
      <p className="av-caption">{history.length > 0 ? `${history.length} sampel sesi ini` : "Grafik terisi saat telemetri masuk."}</p>
    </section>
  );
}

export function DropsWidget({ size }: WidgetProps) {
  const lastDrop = useDroneStore((s) => s.lastDrop);
  const online = useDroneStore((s) => s.client !== null);
  const loadState = useDroneStore((s) => s.dropsStatus);
  const status = useDroneStore((s) => s.status);
  const drops = useDropHistory(lastDrop);
  const recent = [...drops].sort((a, b) => b.time - a.time).slice(0, size === "m" ? 3 : 1);
  return (
    <section className="ov-block" aria-labelledby="ov-drops-title">
      <SectionHead id="ov-drops-title" title="Drop terakhir" to="/drop" label="Buka halaman drop" />
      {online && loadState === "error" ? (
        <div className="ov-drops__error" role="status">
          <StatusIndicator tone="warn" label="Riwayat drop gagal dimuat" />
          <p className="av-caption">GET /drops tidak menjawab. Drop baru tetap tercatat.</p>
        </div>
      ) : null}
      {recent.length === 0 ? (
        <p className="av-caption">
          {!online ? "Menunggu backend." : loadState === "loading" ? "Memuat riwayat drop" : "Belum ada drop."}
        </p>
      ) : (
        <ol className="ov-drops">
          {recent.map((drop) => (
            <li key={drop.time}>
              <span className="av-num ov-drops__time">{fmtClock(drop.time)}</span>
              <span className="av-caption av-num">
                thrust {fmtNumber(drop.thrust, 0)}%, {fmtNumber(drop.duration)} s
              </span>
            </li>
          ))}
        </ol>
      )}
      {online && loadState === "ok" ? <p className="av-caption">{drops.length} drop tercatat</p> : null}
      <Insight insight={interpretDropReadiness(status)} compact />
    </section>
  );
}

export type OverviewWidgetId =
  | "drone"
  | "map"
  | "flight"
  | "power"
  | "seed"
  | "system"
  | "motors"
  | "attitude"
  | "weather"
  | "trend"
  | "drops"
  | "speed"
  | "altitude"
  | "heading"
  | "gps"
  | "battery"
  | "drop";

export interface OverviewWidgetDef {
  id: OverviewWidgetId;
  label: string;
  hint: string;
  span: 3 | 4 | 6 | 8;
  icon: string;
}

export const OVERVIEW_WIDGETS: readonly OverviewWidgetDef[] = [
  { id: "drone", label: "Drone 3D", hint: "Model dan orientasi drone", span: 6, icon: "" },
  { id: "map", label: "Peta", hint: "Posisi live drone", span: 6, icon: "" },
  { id: "flight", label: "Penerbangan", hint: "Ketinggian, kecepatan, dan heading", span: 6, icon: "" },
  { id: "power", label: "Daya", hint: "Baterai dan daya listrik", span: 6, icon: "" },
  { id: "seed", label: "Benih", hint: "Status magazine dan seed", span: 6, icon: "" },
  { id: "system", label: "Status sistem", hint: "Kesehatan tautan dan sistem", span: 4, icon: "" },
  { id: "motors", label: "Output motor", hint: "Output PWM tiap motor", span: 6, icon: "" },
  { id: "attitude", label: "Attitude IMU", hint: "Pitch, roll, dan yaw", span: 3, icon: "" },
  { id: "weather", label: "Cuaca", hint: "Prakiraan cuaca lokasi", span: 8, icon: "" },
  { id: "trend", label: "Tren", hint: "Riwayat data telemetri", span: 6, icon: "" },
  { id: "drops", label: "Drop terakhir", hint: "Riwayat drop terbaru", span: 3, icon: "" },
  { id: "speed", label: "Kecepatan", hint: "Kecepatan dan rata-rata", span: 3, icon: "" },
  { id: "altitude", label: "Ketinggian", hint: "Tinggi di atas titik lepas", span: 3, icon: "" },
  { id: "heading", label: "Heading", hint: "Kompas arah hadap", span: 3, icon: "" },
  { id: "gps", label: "GPS", hint: "Jenis fix dan satelit", span: 3, icon: "" },
  { id: "battery", label: "Daya", hint: "Baterai dan estimasi terbang", span: 6, icon: "" },
  { id: "drop", label: "Drop terakhir", hint: "Waktu dan posisi drop", span: 3, icon: "" },
] as const;

export function visibleWidgets(hidden: readonly string[]) {
  return OVERVIEW_WIDGETS.filter((widget) => !hidden.includes(widget.id));
}
