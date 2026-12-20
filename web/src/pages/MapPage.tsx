import { useEffect, useMemo, useRef, useState } from "react";
import { DroneMap } from "../components/map/DroneMap";
import { DroneMarker } from "../components/map/DroneMarker";
import { SiteMarker } from "../components/map/SiteMarker";
import { DropMarkers } from "../components/map/DropMarkers";
import { FlightPath } from "../components/map/FlightPath";
import { WeatherMarker } from "../components/map/WeatherMarker";
import { DropPointTable, RouteTable } from "../components/map/RouteTables";
import { ExportButtons } from "../components/ui/ExportButtons";
import { LineChart } from "../components/charts/LineChart";
import { CardHead } from "../components/av/CardHead";
import { Insight } from "../components/av/Insight";
import { MetricGrid } from "../components/av/MetricGrid";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { WeatherBrief } from "../components/weather/WeatherBrief";
import { useLinkSnapshot } from "../components/layout/LinkStatus";
import { armState } from "../components/layout/linkHealth";
import { useDropHistory } from "../hooks/useDropHistory";
import { useWeather } from "../hooks/useWeather";
import { useDroneStore } from "../store/droneStore";
import { DEFAULT_MAP_CENTER, GPS_FIX_NAMES } from "../utils/constants";
import { exportFlight } from "../utils/reports";
import { flightPathFromHistory, summarizeFlight } from "../utils/flight";
import { fmtClock, fmtCoord, fmtDuration, fmtNumber } from "../utils/format";
import { compassFromDeg } from "../utils/weather";
import { interpretGps, interpretMission } from "../utils/interpret";
import "../styles/pages/map.css";

export function MapPage() {
  const drone = useDroneStore((state) => state.status);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const history = useDroneStore((state) => state.history);
  const drops = useDropHistory(lastDrop);
  const snapshot = useLinkSnapshot();
  const [showCharts, setShowCharts] = useState(true);
  const [table, setTable] = useState<"route" | "drops" | null>("drops");
  const [showWeather, setShowWeather] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);

  const points = useMemo(() => flightPathFromHistory(history), [history]);
  const summary = useMemo(() => summarizeFlight(points, history, drops), [points, history, drops]);
  const mission = interpretMission(summary.distance_km, summary.duration_s, drops.length);
  const labels = useMemo(
    () => points.map((point) => new Date(point.time).toLocaleTimeString("id-ID", { hour12: false })),
    [points],
  );
  const center = drone && drone.lat !== null && drone.lon !== null ? { lat: drone.lat, lon: drone.lon } : null;
  const mapCenter = center ?? DEFAULT_MAP_CENTER;
  const weather = useWeather(mapCenter.lat, mapCenter.lon);
  const canExport = points.length > 0 || drops.length > 0;
  const arm = armState(snapshot);
  const fix = drone?.gps_fix ?? null;
  const latestDrop = drops.length > 0 ? drops[drops.length - 1] : null;

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      const exit = document.exitFullscreen();
      if (exit) void exit.catch(() => undefined);
      return;
    }
    const request = shellRef.current?.requestFullscreen?.();
    if (request) void request.catch(() => undefined);
  };

  return (
    <div className="av-page geo">
      <header className="av-pagehead">
        <div className="av-pagehead__title">
          <h1 className="av-heading">Peta misi</h1>
        </div>
        <ExportButtons onExport={(format) => exportFlight[format](history, drops)} disabled={!canExport} />
      </header>

      <section className="av-card geo-stage" ref={shellRef} aria-labelledby="geo-map-title">
        <CardHead id="geo-map-title" title="Posisi dan jalur" sub={center ? fmtCoord(center.lat, center.lon) : "GPS belum tersedia"}>
          <div className="geo-bar__actions" role="toolbar" aria-label="Kontrol peta">
            <button type="button" className="av-btn av-btn--ghost av-btn--sm" aria-pressed={showWeather} onClick={() => setShowWeather((value) => !value)}>
              Cuaca
            </button>
            <button type="button" className="av-btn av-btn--ghost av-btn--sm" aria-pressed={showCharts} onClick={() => setShowCharts((value) => !value)}>
              Grafik
            </button>
            <button type="button" className="av-btn av-btn--ghost av-btn--sm" aria-pressed={table !== null} onClick={() => setTable(table ? null : "route")}>
              Tabel rute
            </button>
            <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={toggleFullscreen}>
              {fullscreen ? "Keluar layar penuh" : "Layar penuh"}
            </button>
          </div>
        </CardHead>

        <div className="geo-map">
          <DroneMap center={mapCenter} zoom={17} className="geo-mapview" showScale>
            <SiteMarker site={DEFAULT_MAP_CENTER} label="ITENAS Bandung" />
            {center ? <DroneMarker lat={center.lat} lon={center.lon} /> : null}
            <FlightPath points={points} />
            <DropMarkers drops={drops} />
            {showWeather ? <WeatherMarker place={weather.location} /> : null}
          </DroneMap>

          {!center ? (
            <p className="geo-notice" role="status">
              <StatusIndicator tone="offline" label="GPS belum tersedia. Peta di titik pantau ITENAS." />
            </p>
          ) : null}

          <ul className="geo-legend" aria-label="Legenda peta">
            <li>
              <i className="geo-swatch geo-swatch--drone" aria-hidden /> Drone
            </li>
            <li>
              <i className="geo-swatch geo-swatch--route" aria-hidden /> Jejak terbang
            </li>
            <li>
              <i className="geo-swatch geo-swatch--drop" aria-hidden /> Titik drop
            </li>
            <li>
              <i className="geo-swatch geo-swatch--site" aria-hidden /> Titik pantau
            </li>
            {showWeather ? (
              <li>
                <i className="geo-swatch geo-swatch--wx" aria-hidden /> Titik BMKG
              </li>
            ) : null}
          </ul>
        </div>
      </section>

      <aside className="geo-panel" aria-label="Status drone dan misi">
        <section className="av-card geo-drone" aria-labelledby="geo-drone-title">
          <CardHead id="geo-drone-title" title="Drone">
            <StatusIndicator tone={arm.tone} label={arm.label} />
          </CardHead>
          <p className="geo-mode">{drone ? drone.mode ?? "Mode tidak diketahui" : "Telemetri tidak tersedia"}</p>
          <Insight insight={interpretGps(fix, drone?.satellites)} compact />
          <MetricGrid
            columns="repeat(auto-fit, minmax(76px, 1fr))"
            items={[
              { label: "Ketinggian", value: drone?.alt, unit: "m" },
              { label: "Kecepatan", value: drone?.speed, unit: "m/s" },
              { label: "Heading", value: drone?.yaw == null ? null : `${fmtNumber(drone.yaw, 0)}°`, unit: compassFromDeg(drone?.yaw) ?? undefined },
              {
                label: "GPS",
                value: fix === null ? null : GPS_FIX_NAMES[fix] ?? `fix ${fix}`,
                tone: fix !== null && fix >= 3 ? "ok" : "warn",
                sub: drone?.satellites != null ? `${Math.round(drone.satellites)} satelit` : undefined,
              },
            ]}
          />
        </section>

        <section className="av-card" aria-labelledby="geo-mission-title">
          <CardHead id="geo-mission-title" title="Misi tercatat" sub="telemetri browser">
            <StatusIndicator tone={mission.tone} label={mission.headline} />
          </CardHead>
          <MetricGrid
            items={[
              { label: "Jarak", value: summary.distance_km, unit: "km", digits: 2 },
              { label: "Durasi", value: fmtDuration(summary.duration_s) },
              { label: "Titik jejak", value: points.length, digits: 0 },
              { label: "Maks alt", value: summary.max_alt, unit: "m", digits: 0 },
              { label: "Titik drop", value: drops.length, digits: 0 },
              { label: "Drop terakhir", value: latestDrop ? fmtClock(latestDrop.time) : null },
            ]}
          />
          <p className="av-caption geo-detail">{mission.detail}</p>
        </section>

        {showWeather ? (
          <section className="av-card" aria-labelledby="geo-wx-title">
            <CardHead id="geo-wx-title" title="Cuaca" sub={center ? "di posisi drone" : "di titik pantau"} />
            <WeatherBrief weather={weather} compact />
          </section>
        ) : null}
      </aside>

      {showCharts || table ? (
        <div className="geo-below">
        {showCharts ? (
          <section className="av-card geo-charts" aria-labelledby="geo-charts-title">
            <CardHead
              id="geo-charts-title"
              title="Profil jalur"
              sub={`${fmtDuration(summary.duration_s)} · ketinggian maks ${summary.max_alt === null ? "-" : `${fmtNumber(summary.max_alt, 0)} m`}`}
            />
            <div className="geo-charts__grid">
              <LineChart series={[{ label: "Ketinggian", color: "var(--av-chart-1)", values: points.map((point) => point.alt) }]} labels={labels} height="100%" format={(value) => `${value.toFixed(0)} m`} />
              <LineChart series={[{ label: "Kecepatan", color: "var(--av-chart-2)", values: points.map((point) => point.speed) }]} labels={labels} height="100%" format={(value) => `${value.toFixed(1)} m/s`} />
            </div>
          </section>
        ) : null}

        {table ? (
          <section className="av-card geo-table" aria-labelledby="geo-table-title">
            <CardHead id="geo-table-title" title="Informasi rute">
            <div className="av-segmented" role="group" aria-label="Isi tabel">
              <button type="button" aria-pressed={table === "route"} onClick={() => setTable("route")}>
                Rute
              </button>
              <button type="button" aria-pressed={table === "drops"} onClick={() => setTable("drops")}>
                Titik drop
              </button>
            </div>
            </CardHead>
            {table === "route" ? <RouteTable points={points} size={4} /> : <DropPointTable drops={drops} size={4} />}
          </section>
        ) : null}
        </div>
      ) : null}
    </div>
  );
}
