import { useMemo, useState, type ReactNode } from "react";
import { CardHead } from "../../components/av/CardHead";
import type { CardIconName } from "../../components/av/CardIcon";
import { Meter, ProgressFigure } from "../../components/av/Meter";
import { MetricGrid, StatusList } from "../../components/av/MetricGrid";
import { StatusIndicator } from "../../components/av/StatusIndicator";
import { LineChart } from "../../components/charts/LineChart";
import { useLinkSnapshot } from "../../components/layout/LinkStatus";
import { linkRows } from "../../components/layout/linkHealth";
import { DroneMap } from "../../components/map/DroneMap";
import { DroneMarker } from "../../components/map/DroneMarker";
import { DropMarkers } from "../../components/map/DropMarkers";
import { FlightPath } from "../../components/map/FlightPath";
import { SiteMarker } from "../../components/map/SiteMarker";
import { WeatherBrief } from "../../components/weather/WeatherBrief";
import { useWeather } from "../../hooks/useWeather";
import { useDroneStore } from "../../store/droneStore";
import type { WidgetId, WidgetSize } from "../../store/overviewWidgetsStore";
import { DEFAULT_MAP_CENTER } from "../../utils/constants";
import { fmtClock, fmtCoord, fmtInt, fmtMinutes, fmtNumber } from "../../utils/format";
import { flightPathFromHistory } from "../../utils/flight";
import { assessSlot, compassFromDeg, pickCurrentSlot } from "../../utils/weather";
import { interpretAttitude, interpretBattery, interpretDropReadiness, interpretFlight, interpretGps, interpretLink, interpretMotors, interpretSeed, type Insight as InsightData } from "../../utils/interpret";
import { AttitudeDial } from "./AttitudeDial";
import { DroneStage } from "./DroneStage";
import { batteryTone, seedRatio } from "./overviewText";
import { useSceneMode } from "./sceneMode";
import { TileHealth, type TileState } from "./TileHealth";
import { useNow } from "./useNow";

/*
 * Widget Overview: satu kartu per widget. Susunan isinya mengikuti lebar kartu (container query di overview.css).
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
    <section className="av-card ov-block ov-media" aria-labelledby="ov-drone-title">
      <CardHead id="ov-drone-title" title="Drone 3D" />
      <DroneStage scene={scene} onScene={setScene} />
    </section>
  );
}

/** Peta live. Gulir halaman tidak di-zoom oleh peta; zoom lewat tombol, cubit, atau dua kali klik. */
export function MapWidget() {
  const status = useDroneStore((s) => s.status);
  const center = status && status.lat !== null && status.lon !== null ? { lat: status.lat, lon: status.lon } : null;
  const history = useDroneStore((s) => s.history);
  const drops = useDroneStore((s) => s.drops);
  const points = useMemo(() => flightPathFromHistory(history), [history]);
  const [tiles, setTiles] = useState<TileState>("loading");
  return (
    <section className="av-card ov-block ov-media" aria-labelledby="ov-map-title">
      <CardHead
        id="ov-map-title"
        title="Peta live"
        sub={center ? fmtCoord(center.lat, center.lon) : "GPS drone belum tersedia"}
      />
      <div className="ov-media__frame ov-map" data-tiles={tiles}>
        <DroneMap center={center ?? DEFAULT_MAP_CENTER} zoom={17} className="ov-mapview" scrollWheelZoom={false}>
          <TileHealth onChange={setTiles} />
          <SiteMarker site={DEFAULT_MAP_CENTER} label="ITENAS Bandung" />
          <FlightPath points={points} />
          <DropMarkers drops={drops} />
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

/**
 * Kartu data ringkas. Status tertulis hanya bila perlu perhatian; saat normal atau tanpa data cukup titik warna
 * (teksnya tetap dibaca pembaca layar). Arti lengkap ada di tooltip, dan yang paling mendesak di baris peringatan.
 */
function DataCard({ id, icon, title, sub, insight, className = "", children }: { id: WidgetId; icon: CardIconName; title: string; sub?: string; insight?: InsightData; className?: string; children: ReactNode }) {
  const quiet = insight?.tone === "ok" || insight?.tone === "offline";
  return (
    <section className={`av-card ov-block ${className}`} aria-labelledby={`ov-${id}-title`}>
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

/** Telemetri terbang. Ketinggian dan GPS sudah ada di strip atas, jadi tidak diulang. */
export function FlightWidget() {
  const status = useDroneStore((s) => s.status);
  const yaw = status?.yaw ?? null;
  return (
    <DataCard id="flight" icon="speed" title="Telemetri terbang" insight={status && !status.armed ? interpretFlight(status) : interpretGps(status?.gps_fix, status?.satellites)}>
      <MetricGrid
        items={[
          { label: "Kecepatan", value: status?.speed, unit: "m/s" },
          { label: "Rata-rata", value: status?.avg_speed, unit: "m/s" },
          { label: "Heading", value: yaw === null ? null : `${fmtNumber(yaw, 0)}°`, unit: compassFromDeg(yaw) ?? undefined },
          { label: "Pitch", value: status?.pitch == null ? null : `${fmtNumber(status.pitch)}°` },
          { label: "Roll", value: status?.roll == null ? null : `${fmtNumber(status.roll)}°` },
          { label: "Tegangan", value: status?.voltage, unit: "V" },
        ]}
      />
    </DataCard>
  );
}

export function PowerWidget() {
  const status = useDroneStore((s) => s.status);
  const battery = status?.battery ?? null;
  const percent = battery && Number.isFinite(battery.remaining_percent) ? battery.remaining_percent : null;
  return (
    <DataCard id="power" icon="battery" title="Baterai dan daya" insight={interpretBattery(battery)}>
      <ProgressFigure value={percent === null ? "-" : String(Math.round(percent))} unit={percent === null ? undefined : "%"} percent={percent} tone={batteryTone(battery)} />
      <MetricGrid
        items={[
          { label: "Sisa terbang", value: battery?.estimated_minutes_left == null ? null : fmtMinutes(battery.estimated_minutes_left) },
          { label: "Tegangan", value: status?.voltage, unit: "V" },
          { label: "Arus", value: status?.current, unit: "A" },
          { label: "Kapasitas sisa", value: battery?.remaining_mah, unit: "mAh", digits: 0 },
          { label: "Terpakai", value: battery?.used_mah, unit: "mAh", digits: 0 },
          { label: "Arus rerata", value: battery?.avg_current, unit: "A" },
        ]}
      />
    </DataCard>
  );
}

export function SeedWidget() {
  const seed = useDroneStore((s) => s.status?.seed ?? null);
  const drops = useDroneStore((s) => s.drops);
  const dropsLoaded = useDroneStore((s) => s.client !== null && s.dropsStatus === "ok");
  const ratio = seedRatio(seed);
  const insight = interpretSeed(seed);
  const latest = drops.length > 0 ? drops.reduce((a, b) => (b.time > a.time ? b : a)) : null;
  return (
    <DataCard id="seed" icon="seed" title="Benih dan drop" insight={insight}>
      <ProgressFigure
        value={fmtInt(seed?.remaining)}
        unit={seed ? "benih tersisa" : undefined}
        percent={ratio === null ? null : ratio * 100}
        tone={insight.tone}
        end={ratio === null ? null : `${Math.round(ratio * 100)}%`}
      />
      <MetricGrid
        items={[
          { label: "Dimuat", value: seed?.loaded, digits: 0 },
          { label: "Ditebar", value: seed?.dropped, digits: 0 },
          { label: "Titik drop", value: dropsLoaded ? drops.length : null, digits: 0 },
          { label: "Drop terakhir", value: latest ? fmtClock(latest.time) : null },
          { label: "Koordinat drop", value: latest && latest.lat !== null && latest.lon !== null ? fmtCoord(latest.lat, latest.lon) : null, wide: true },
        ]}
      />
    </DataCard>
  );
}

export function SystemWidget() {
  const snapshot = useLinkSnapshot();
  const now = useNow();
  const mode = useDroneStore((s) => s.status?.mode ?? null);
  return (
    <DataCard id="system" icon="link" title="Status sistem" insight={interpretLink(snapshot)}>
      <StatusList rows={[...linkRows(snapshot, now), { label: "Mode terbang", value: mode ?? "-" }]} />
    </DataCard>
  );
}

export function MotorsWidget({ size }: WidgetProps) {
  const motors = useDroneStore((s) => s.status?.motors ?? null);
  return (
    <DataCard id="motors" icon="motor" title="Output motor" insight={interpretMotors(motors)}>
      {!motors || motors.length === 0 ? (
        <p className="av-empty">Belum ada data motor.</p>
      ) : (
        <ol className="av-metrics ov-motors" data-size={size}>
          {motors.map((motor) => (
            <li key={motor.id}>
              <span className="ov-motors__id">M{motor.id}</span>
              <span className="av-caption av-num">{fmtInt(motor.pwm)} µs</span>
              <span className="av-num ov-motors__pct">{fmtNumber(motor.percent, 0)}%</span>
              <Meter value={motor.percent} />
            </li>
          ))}
        </ol>
      )}
    </DataCard>
  );
}

export function AttitudeWidget() {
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

export function WeatherWidget({ size }: WidgetProps) {
  const lat = useDroneStore((s) => s.status?.lat ?? null);
  const lon = useDroneStore((s) => s.status?.lon ?? null);
  const usingDrone = lat !== null && lon !== null;
  const weather = useWeather(usingDrone ? lat : DEFAULT_MAP_CENTER.lat, usingDrone ? lon : DEFAULT_MAP_CENTER.lon);
  const current = pickCurrentSlot(weather.slots);
  // Hanya disebut bila bukan cuaca di posisi drone.
  const place = usingDrone ? undefined : "titik pantau ITENAS";
  // Kecil: enam angka seperti kartu lain. Memuat, galat, dan ukuran lain memakai ringkasan bersama.
  if (size !== "s" || !current || weather.status === "error") {
    return (
      <DataCard id="weather" icon="cloud" title="Cuaca" sub={place} className="ov-weather">
        <WeatherBrief weather={weather} slots={size === "l" ? 8 : size === "m" ? 4 : 0} compact={size !== "l"} />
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
    <DataCard id="weather" icon="cloud" title="Cuaca" sub={usingDrone ? "BMKG" : "BMKG, ITENAS"} className="ov-weather" insight={insight}>
      <MetricGrid
        columns="minmax(0, 4fr) minmax(0, 3fr) minmax(0, 3fr)"
        items={[
          { label: "Kondisi", value: current.weather_desc },
          { label: "Suhu", value: current.t, unit: "°C", digits: 0 },
          { label: "Hujan", value: current.tp, unit: "mm" },
          { label: "Angin", value: current.ws, unit: "km/jam" },
          { label: "Kelembapan", value: current.hu, unit: "%", digits: 0 },
          { label: "Pandang", value: current.vs_text },
        ]}
      />
    </DataCard>
  );
}

/** Ketinggian dan kecepatan dari riwayat telemetri sesi ini (store), bukan data contoh. */
export function TrendWidget({ size }: WidgetProps) {
  const history = useDroneStore((s) => s.history);
  const series = [{ label: "Ketinggian (m)", color: "var(--av-chart-1)", values: history.map((sample) => sample.alt) }];
  if (size === "l") series.push({ label: "Kecepatan (m/s)", color: "var(--av-chart-2)", values: history.map((sample) => sample.speed) });
  return (
    <section className="av-card ov-block" aria-labelledby="ov-trend-title">
      <CardHead id="ov-trend-title" icon="flights" title={size === "l" ? "Tren ketinggian dan kecepatan" : "Tren ketinggian"} />
      <LineChart series={series} height={size === "l" ? 140 : 110} format={(v) => fmtNumber(v)} />
      {history.length === 0 ? <p className="av-caption">Belum ada data.</p> : null}
    </section>
  );
}

export function DropsWidget() {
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
        <p className="av-empty">
          {!online ? "Menunggu backend." : loadState === "loading" ? "Memuat riwayat drop" : "Belum ada drop."}
        </p>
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
                <span className="av-caption av-num" title={`Thrust ${fmtNumber(drop.thrust, 0)}%, durasi ${fmtNumber(drop.duration)} detik`}>
                  {fmtNumber(drop.thrust, 0)}%, {fmtNumber(drop.duration)} s
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </DataCard>
  );
}
