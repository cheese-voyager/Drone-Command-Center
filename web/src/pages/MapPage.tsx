import { useEffect, useMemo, useRef, useState } from "react";
import { DroneMap } from "../components/map/DroneMap";
import { DroneMarker } from "../components/map/DroneMarker";
import { SiteMarker } from "../components/map/SiteMarker";
import { DropMarkers } from "../components/map/DropMarkers";
import { FlightPath } from "../components/map/FlightPath";
import { WeatherMarker } from "../components/map/WeatherMarker";
import { LineChart } from "../components/charts/LineChart";
import { DetailLink } from "../components/detail/DetailLink";
import { Insight } from "../components/av/Insight";
import { Readout } from "../components/av/Readout";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { WeatherBrief } from "../components/weather/WeatherBrief";
import { useLinkSnapshot } from "../components/layout/LinkStatus";
import { armState } from "../components/layout/linkHealth";
import { useDropHistory } from "../hooks/useDropHistory";
import { useWeather } from "../hooks/useWeather";
import { useDroneStore } from "../store/droneStore";
import { DEFAULT_MAP_CENTER, GPS_FIX_NAMES } from "../utils/constants";
import { exportFlightExcel, exportFlightPdf } from "../utils/reports";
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
  const [showCharts, setShowCharts] = useState(false);
  const [showWeather, setShowWeather] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);

  const points = useMemo(() => flightPathFromHistory(history), [history]);
  const summary = useMemo(() => summarizeFlight(points, history, drops), [points, history, drops]);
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
    <div className="geo">
      <div className="geo-stage" ref={shellRef} data-charts={showCharts || undefined}>
        <header className="geo-bar">
          <div className="geo-bar__title">
            <h1 className="av-title">Peta misi</h1>
            <span className="av-caption av-num">{center ? fmtCoord(center.lat, center.lon) : "GPS belum tersedia"}</span>
          </div>
          <div className="geo-bar__actions" role="toolbar" aria-label="Kontrol peta">
            <button type="button" className="av-btn av-btn--ghost av-btn--sm" aria-pressed={showWeather} onClick={() => setShowWeather((value) => !value)}>
              Cuaca
            </button>
            <button type="button" className="av-btn av-btn--ghost av-btn--sm" aria-pressed={showCharts} onClick={() => setShowCharts((value) => !value)}>
              Grafik
            </button>
            <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={toggleFullscreen}>
              {fullscreen ? "Keluar layar penuh" : "Layar penuh"}
            </button>
            <span className="geo-bar__sep" aria-hidden />
            <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportFlightPdf(history, drops)} disabled={!canExport}>
              Ekspor PDF
            </button>
            <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportFlightExcel(history, drops)} disabled={!canExport}>
              Ekspor Excel
            </button>
            <DetailLink to="/detail/peta" label="Buka detail peta" />
          </div>
        </header>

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

        {showCharts ? (
          <section className="geo-charts" aria-labelledby="geo-charts-title">
            <header className="geo-charts__head">
              <h2 id="geo-charts-title" className="av-label">
                Profil jalur
              </h2>
              <span className="av-caption av-num">
                {fmtDuration(summary.duration_s)} · maks {summary.max_alt === null ? "-" : `${fmtNumber(summary.max_alt, 0)} m`}
              </span>
            </header>
            <div className="geo-charts__grid">
              <LineChart series={[{ label: "Ketinggian", color: "var(--av-chart-1)", values: points.map((point) => point.alt) }]} labels={labels} height={112} format={(value) => `${value.toFixed(0)} m`} />
              <LineChart series={[{ label: "Kecepatan", color: "var(--av-chart-2)", values: points.map((point) => point.speed) }]} labels={labels} height={112} format={(value) => `${value.toFixed(1)} m/s`} />
            </div>
          </section>
        ) : null}
      </div>

      <aside className="geo-panel" aria-label="Status drone dan misi">
        <section className="geo-section" aria-labelledby="geo-drone-title">
          <header className="geo-section__head">
            <h2 id="geo-drone-title" className="av-label">
              Drone
            </h2>
            <StatusIndicator tone={arm.tone} label={arm.label} />
          </header>
          <p className="geo-mode">{drone ? drone.mode ?? "Mode tidak diketahui" : "Telemetri tidak tersedia"}</p>
          <div className="geo-readouts">
            <Readout label="Ketinggian" value={drone?.alt} unit="m" />
            <Readout label="Kecepatan" value={drone?.speed} unit="m/s" />
            <Readout label="Heading" value={drone?.yaw} unit="°" digits={0} sub={compassFromDeg(drone?.yaw) ?? undefined} />
            <Readout
              label="GPS"
              value={fix === null ? null : GPS_FIX_NAMES[fix] ?? `fix ${fix}`}
              tone={fix === null ? undefined : fix >= 3 ? "ok" : "warn"}
              sub={drone?.satellites != null ? `${Math.round(drone.satellites)} satelit` : undefined}
            />
          </div>
          <Insight insight={interpretGps(fix, drone?.satellites)} compact />
        </section>

        <section className="geo-section" aria-labelledby="geo-mission-title">
          <header className="geo-section__head">
            <h2 id="geo-mission-title" className="av-label">
              Misi tercatat
            </h2>
            <span className="av-caption">telemetri browser</span>
          </header>
          <dl className="geo-pairs">
            <div>
              <dt>Jarak</dt>
              <dd className="av-num">{fmtNumber(summary.distance_km, 2)} km</dd>
            </div>
            <div>
              <dt>Durasi</dt>
              <dd className="av-num">{fmtDuration(summary.duration_s)}</dd>
            </div>
            <div>
              <dt>Titik jejak</dt>
              <dd className="av-num">{points.length}</dd>
            </div>
            <div>
              <dt>Maks ketinggian</dt>
              <dd className="av-num">{summary.max_alt === null ? "-" : `${fmtNumber(summary.max_alt, 0)} m`}</dd>
            </div>
            <div>
              <dt>Titik drop</dt>
              <dd className="av-num">{drops.length}</dd>
            </div>
            <div>
              <dt>Drop terakhir</dt>
              <dd className="av-num">{latestDrop ? fmtClock(latestDrop.time) : "-"}</dd>
            </div>
          </dl>
          <Insight insight={interpretMission(summary.distance_km, summary.duration_s, drops.length)} compact />
        </section>

        {showWeather ? (
          <section className="geo-section" aria-labelledby="geo-wx-title">
            <header className="geo-section__head">
              <h2 id="geo-wx-title" className="av-label">
                Cuaca {center ? "di posisi drone" : "di titik pantau"}
              </h2>
              <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={weather.reload} disabled={weather.status === "loading"}>
                {weather.status === "loading" ? "Memuat" : "Muat ulang"}
              </button>
            </header>
            <WeatherBrief weather={weather} compact />
          </section>
        ) : null}
      </aside>
    </div>
  );
}
