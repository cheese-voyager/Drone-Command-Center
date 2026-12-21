import { useMemo, useState, type ReactNode } from "react";
import { CardHead } from "../../components/av/CardHead";
import type { CardIconName } from "../../components/av/CardIcon";
import { Meter, ProgressFigure } from "../../components/av/Meter";
import { MetricGrid, StatusList } from "../../components/av/MetricGrid";
import { StatusIndicator } from "../../components/av/StatusIndicator";
import { LineChart } from "../../components/charts/LineChart";
import { useLinkSnapshot } from "../../components/layout/LinkStatus";
import { armState, linkRows } from "../../components/layout/linkHealth";
import { DroneMap } from "../../components/map/DroneMap";
import { DroneMarker } from "../../components/map/DroneMarker";
import { DropMarkers } from "../../components/map/DropMarkers";
import { FlightPath } from "../../components/map/FlightPath";
import { SiteMarker } from "../../components/map/SiteMarker";
import { useDroneStore } from "../../store/droneStore";
import { OVERVIEW_EXTRA_MAX, useSettingsStore } from "../../store/settingsStore";
import { WeatherBrief } from "../../components/weather/WeatherBrief";
import { useWeather } from "../../hooks/useWeather";
import { DEFAULT_MAP_CENTER } from "../../utils/constants";
import { fmtClock, fmtCoord, fmtInt, fmtMinutes, fmtNumber } from "../../utils/format";
import { flightPathFromHistory } from "../../utils/flight";
import { assessSlot, compassFromDeg, pickCurrentSlot } from "../../utils/weather";
import { assessDrone, interpretAttitude, interpretBattery, interpretDropReadiness, interpretFlight, interpretGps, interpretLink, interpretMotors, interpretSeed, type Insight as InsightData } from "../../utils/interpret";
import { AttitudeDial } from "./AttitudeDial";
import { DroneStage } from "./DroneStage";
import { batteryTone, seedRatio } from "./overviewText";
import { useSceneMode } from "./sceneMode";
import { TileHealth, type TileState } from "./TileHealth";
import { useNow } from "./useNow";

/*
 * Isi Overview. Zona atas: peta sebagai latar, kartu-kartu melayang di atasnya. Zona bawah: output motor dan widget tambahan.
 * Setiap kartu dibatasi: satu angka utama, paling banyak satu grafik kecil, dan sedikit angka pendukung.
 * Cuaca, drop terakhir, dan attitude hanya tampil bila dipilih di Pengaturan (paling banyak dua).
 */

/**
 * Kartu data ringkas. Status tertulis hanya bila perlu perhatian; saat normal atau tanpa data cukup titik warna
 * (teksnya tetap dibaca pembaca layar). Arti lengkap ada di tooltip.
 */
function DataCard({ id, icon, title, sub, insight, className = "", children }: { id: string; icon: CardIconName; title: string; sub?: string; insight?: InsightData; className?: string; children: ReactNode }) {
  const quiet = insight?.tone === "ok" || insight?.tone === "offline";
  return (
    <section className={`av-card ov-block ${className}`} aria-labelledby={`ov-${id}-title`} data-card={id}>
      <CardHead id={`ov-${id}-title`} icon={icon} title={title} sub={sub}>
        {insight ? (
          <span role="status" title={`${insight.headline}. ${insight.detail}`}>
            <StatusIndicator tone={insight.tone} label={quiet ? <span className="av-sr-only">{insight.headline}</span> : insight.headline} />
          </span>
        ) : null}
      </CardHead>
      {children}
    </section>
  );
}

/** Judul besar di atas peta: kondisi keseluruhan drone, bukan slogan. */
export function HeroStatus() {
  const status = useDroneStore((s) => s.status);
  const snapshot = useLinkSnapshot();
  const assessment = assessDrone(status, snapshot);
  const arm = armState(snapshot);
  return (
    <section className="av-card ov-headline" data-card="headline" role="status" aria-label="Kondisi keseluruhan drone" data-tone={assessment.tone}>
      <p className="ov-headline__text">{assessment.headline}</p>
      <div className="ov-headline__meta">
        <StatusIndicator tone={arm.tone} label={arm.label} />
        {status?.mode ? <span className="av-caption">Mode {status.mode}</span> : null}
      </div>
      {assessment.tone === "ok" ? null : <p className="av-caption">{assessment.summary}</p>}
    </section>
  );
}

/** Peta latar zona atas. Gulir halaman tidak di-zoom oleh peta; zoom lewat tombol, cubit, atau dua kali klik. */
export function HeroMap() {
  const status = useDroneStore((s) => s.status);
  const center = status && status.lat !== null && status.lon !== null ? { lat: status.lat, lon: status.lon } : null;
  const history = useDroneStore((s) => s.history);
  const drops = useDroneStore((s) => s.drops);
  const points = useMemo(() => flightPathFromHistory(history), [history]);
  const [tiles, setTiles] = useState<TileState>("loading");
  return (
    <div className="ov-hero__map ov-map" data-tiles={tiles} role="region" aria-label={center ? `Peta live, drone di ${fmtCoord(center.lat, center.lon)}` : "Peta live, GPS drone belum tersedia"}>
      <DroneMap center={center ?? DEFAULT_MAP_CENTER} zoom={17} className="ov-mapview" scrollWheelZoom={false}>
        <TileHealth onChange={setTiles} />
        <SiteMarker site={DEFAULT_MAP_CENTER} label="ITENAS Bandung" />
        <FlightPath points={points} />
        <DropMarkers drops={drops} />
        {center ? <DroneMarker lat={center.lat} lon={center.lon} /> : null}
      </DroneMap>
      {tiles === "failed" || !center ? (
        <p className="ov-media__note" role="status">
          {tiles === "failed" ? <StatusIndicator tone="warn" label="Peta dasar tidak termuat" /> : <StatusIndicator tone="offline" label="GPS drone belum tersedia" />}
        </p>
      ) : null}
    </div>
  );
}

/** Drone 3D sebagai kartu kecil di atas peta. Saat Inspeksi, kartunya membesar menutupi zona atas (overview.css). */
export function DroneWidget() {
  const [scene, setScene] = useSceneMode(false);
  return (
    <section className="av-card ov-block ov-media ov-drone" data-card="drone" aria-labelledby="ov-drone-title">
      <CardHead id="ov-drone-title" title="Drone 3D" />
      <DroneStage scene={scene} onScene={setScene} />
    </section>
  );
}

/** Ketinggian sebagai angka utama, tren ketinggian sesi ini sebagai grafik kecil. */
export function FlightWidget() {
  const status = useDroneStore((s) => s.status);
  const history = useDroneStore((s) => s.history);
  const yaw = status?.yaw ?? null;
  return (
    <DataCard id="flight" icon="altitude" title="Penerbangan" insight={status && !status.armed ? interpretFlight(status) : interpretGps(status?.gps_fix, status?.satellites)}>
      <p className="ov-figure av-num">
        {status?.alt == null ? "-" : fmtNumber(status.alt)}
        {status?.alt == null ? null : <span className="ov-figure__unit">m</span>}
      </p>
      {history.length > 1 ? (
        <LineChart series={[{ label: "Ketinggian (m)", color: "var(--av-chart-1)", values: history.map((sample) => sample.alt) }]} height={44} format={(v) => `${fmtNumber(v)} m`} fill />
      ) : (
        <p className="av-caption">Tren ketinggian muncul setelah telemetri masuk.</p>
      )}
      <MetricGrid
        columns={2}
        items={[
          { label: "Kecepatan", value: status?.speed, unit: "m/s" },
          { label: "Heading", value: yaw === null ? null : `${fmtNumber(yaw, 0)}°`, unit: compassFromDeg(yaw) ?? undefined },
        ]}
      />
    </DataCard>
  );
}

export function SystemWidget() {
  const snapshot = useLinkSnapshot();
  const now = useNow();
  return (
    <DataCard id="system" icon="link" title="Status sistem" insight={interpretLink(snapshot)}>
      <StatusList rows={linkRows(snapshot, now)} />
    </DataCard>
  );
}

export function PowerWidget() {
  const status = useDroneStore((s) => s.status);
  const battery = status?.battery ?? null;
  const percent = battery && Number.isFinite(battery.remaining_percent) ? battery.remaining_percent : null;
  return (
    <DataCard id="power" icon="battery" title="Baterai" insight={interpretBattery(battery)}>
      <ProgressFigure value={percent === null ? "-" : String(Math.round(percent))} unit={percent === null ? undefined : "%"} percent={percent} tone={batteryTone(battery)} />
      <MetricGrid
        columns={2}
        items={[
          { label: "Sisa terbang", value: battery?.estimated_minutes_left == null ? null : fmtMinutes(battery.estimated_minutes_left) },
          { label: "Tegangan", value: status?.voltage, unit: "V" },
        ]}
      />
    </DataCard>
  );
}

export function SeedWidget() {
  const seed = useDroneStore((s) => s.status?.seed ?? null);
  const ratio = seedRatio(seed);
  const insight = interpretSeed(seed);
  return (
    <DataCard id="seed" icon="seed" title="Benih" insight={insight}>
      <ProgressFigure
        value={fmtInt(seed?.remaining)}
        unit={seed ? "benih tersisa" : undefined}
        percent={ratio === null ? null : ratio * 100}
        tone={insight.tone}
        end={ratio === null ? null : `${Math.round(ratio * 100)}%`}
      />
      <MetricGrid
        columns={2}
        items={[
          { label: "Dimuat", value: seed?.loaded, digits: 0 },
          { label: "Ditebar", value: seed?.dropped, digits: 0 },
        ]}
      />
    </DataCard>
  );
}

/** Output keempat motor dalam satu kartu: persen sebagai angka utama, PWM sebagai pendukung. */
function MotorsCard() {
  const motors = useDroneStore((s) => s.status?.motors ?? null);
  return (
    <DataCard id="motors" icon="motor" title="Output motor" insight={interpretMotors(motors)} className="ov-motors-card">
      {!motors || motors.length === 0 ? (
        <p className="av-empty">Belum ada data motor.</p>
      ) : (
        <ol className="ov-motors">
          {motors.map((motor) => (
            <li key={motor.id} className="ov-motor">
              <span className="ov-motor__id">Motor {motor.id}</span>
              <p className="ov-figure av-num">
                {fmtNumber(motor.percent, 0)}
                <span className="ov-figure__unit">%</span>
              </p>
              <Meter value={motor.percent} />
              <span className="av-caption av-num">PWM {fmtInt(motor.pwm)} µs</span>
            </li>
          ))}
        </ol>
      )}
    </DataCard>
  );
}

function WeatherWidget() {
  const lat = useDroneStore((s) => s.status?.lat ?? null);
  const lon = useDroneStore((s) => s.status?.lon ?? null);
  const usingDrone = lat !== null && lon !== null;
  const weather = useWeather(usingDrone ? lat : DEFAULT_MAP_CENTER.lat, usingDrone ? lon : DEFAULT_MAP_CENTER.lon);
  const current = pickCurrentSlot(weather.slots);
  const sub = usingDrone ? "BMKG" : "BMKG, ITENAS";
  if (!current || weather.status === "error") {
    return (
      <DataCard id="weather" icon="cloud" title="Cuaca" sub={sub}>
        <WeatherBrief weather={weather} compact />
      </DataCard>
    );
  }
  const risk = assessSlot(current);
  const insight: InsightData = {
    tone: risk.level === "ok" ? "ok" : risk.level === "warn" ? "warn" : "danger",
    headline: risk.level === "ok" ? "Aman terbang" : risk.level === "warn" ? "Waspada" : "Jangan terbang",
    detail: risk.reasons.length > 0 ? `${risk.reasons.join(", ")}.` : "Tidak ada faktor risiko cuaca.",
  };
  return (
    <DataCard id="weather" icon="cloud" title="Cuaca" sub={sub} insight={insight}>
      <MetricGrid
        columns={2}
        items={[
          { label: "Kondisi", value: current.weather_desc },
          { label: "Suhu", value: current.t, unit: "°C", digits: 0 },
          { label: "Angin", value: current.ws, unit: "km/jam" },
          { label: "Hujan", value: current.tp, unit: "mm" },
        ]}
      />
    </DataCard>
  );
}

function DropsWidget() {
  const online = useDroneStore((s) => s.client !== null);
  const loadState = useDroneStore((s) => s.dropsStatus);
  const status = useDroneStore((s) => s.status);
  const drops = useDroneStore((s) => s.drops);
  const recent = [...drops].sort((a, b) => b.time - a.time).slice(0, 3);
  return (
    <DataCard id="drops" icon="drop" title="Drop terakhir" insight={interpretDropReadiness(status)}>
      {online && loadState === "error" ? (
        <div className="ov-drops__error" role="status">
          <StatusIndicator tone="warn" label="Riwayat drop gagal dimuat" />
        </div>
      ) : null}
      {recent.length === 0 ? (
        <p className="av-empty">{!online ? "Menunggu backend." : loadState === "loading" ? "Memuat riwayat drop" : "Belum ada drop."}</p>
      ) : (
        <ol className="ov-drops">
          {recent.map((drop) => {
            const located = drop.lat !== null && drop.lon !== null;
            return (
              <li key={drop.time} data-located={located || undefined}>
                <span className="av-num ov-drops__time">{fmtClock(drop.time)}</span>
                {/* 5 desimal = ketelitian sekitar 1 m, cukup untuk daftar; angka penuh di tooltip dan halaman Dropper. */}
                <span className="av-num ov-drops__place" title={located ? fmtCoord(drop.lat, drop.lon) : undefined}>
                  {located ? `${fmtNumber(drop.lat, 5)}, ${fmtNumber(drop.lon, 5)}` : "Tanpa koordinat GPS"}
                </span>
                <span className="av-caption av-num">{fmtNumber(drop.thrust, 0)}%</span>
              </li>
            );
          })}
        </ol>
      )}
    </DataCard>
  );
}

function AttitudeWidget() {
  const status = useDroneStore((s) => s.status);
  const pitch = status?.pitch ?? null;
  const roll = status?.roll ?? null;
  const yaw = status?.yaw ?? null;
  const degrees = (value: number | null, digits: number) => (value === null ? "-" : `${fmtNumber(value, digits)}°`);
  return (
    <DataCard id="attitude" icon="attitude" title="Attitude IMU" className="ov-attitude" insight={interpretAttitude(pitch, roll)}>
      <div className="ov-attitude__body">
        <AttitudeDial pitch={pitch} roll={roll} />
        <StatusList
          rows={[
            { label: "Pitch", value: degrees(pitch, 1) },
            { label: "Roll", value: degrees(roll, 1) },
            { label: "Yaw", value: degrees(yaw, 0) },
          ]}
        />
      </div>
    </DataCard>
  );
}

/** Widget tambahan yang bisa dipilih di Pengaturan. Urutan di sini = urutan di daftar Pengaturan. */
export const EXTRA_WIDGETS = [
  { id: "weather", title: "Cuaca", Component: WeatherWidget },
  { id: "drops", title: "Drop terakhir", Component: DropsWidget },
  { id: "attitude", title: "Attitude IMU", Component: AttitudeWidget },
] as const;

/** Zona bawah: output motor, lalu widget tambahan pilihan pengguna (dibatasi OVERVIEW_EXTRA_MAX). */
export function BottomBand() {
  const saved = useSettingsStore((s) => s.overviewExtras);
  // Batas kepercayaan: isi localStorage bisa berisi id asing atau melebihi batas.
  const extras = saved.flatMap((id) => EXTRA_WIDGETS.filter((widget) => widget.id === id)).slice(0, OVERVIEW_EXTRA_MAX);
  return (
    <section className="ov-band" aria-label="Motor dan widget tambahan" data-extras={extras.length}>
      <MotorsCard />
      {extras.map(({ id, Component }) => (
        <Component key={id} />
      ))}
    </section>
  );
}
