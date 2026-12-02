import { useEffect, useMemo, useState } from "react";
import { Card } from "../../components/ui/Card";
import { DroneMap } from "../../components/map/DroneMap";
import { DroneMarker } from "../../components/map/DroneMarker";
import { SiteMarker } from "../../components/map/SiteMarker";
import { FlightPath } from "../../components/map/FlightPath";
import { DropMarkers } from "../../components/map/DropMarkers";
import { WeatherMarker } from "../../components/map/WeatherMarker";
import { WeatherOverlay } from "../../components/weather/WeatherOverlay";
import { LineChart } from "../../components/charts/LineChart";
import { DetailEmpty, DetailMetrics } from "../../components/detail/DetailPrimitives";
import { useDroneStore } from "../../store/droneStore";
import { useDropHistory } from "../../hooks/useDropHistory";
import { useWeather } from "../../hooks/useWeather";
import { DEFAULT_MAP_CENTER } from "../../utils/constants";
import { exportFlightExcel, exportFlightPdf } from "../../utils/reports";
import { flightPathFromHistory, sampledPoints, summarizeFlight } from "../../utils/flight";
import { fmtCoord, fmtDateTime, fmtNumber } from "../../utils/format";

export function MapDetailPage() {
  const status = useDroneStore((state) => state.status);
  const history = useDroneStore((state) => state.history);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const drops = useDropHistory(lastDrop);
  const [showWeather, setShowWeather] = useState(true);
  const [showCharts, setShowCharts] = useState(false);

  const points = useMemo(() => flightPathFromHistory(history), [history]);
  const summary = useMemo(() => summarizeFlight(points, history, drops), [points, history, drops]);
  const track = useMemo(() => sampledPoints(points), [points]);
  const labels = useMemo(() => points.map((point) => new Date(point.time).toLocaleTimeString("id-ID", { hour12: false })), [points]);

  const center = status && status.lat !== null && status.lon !== null ? { lat: status.lat, lon: status.lon } : null;
  const mapCenter = center ?? DEFAULT_MAP_CENTER;
  const weather = useWeather(mapCenter.lat, mapCenter.lon);
  const durationText = summary.duration_s === null ? "-" : `${Math.floor(summary.duration_s / 60)}m${(summary.duration_s % 60).toFixed(1)}s`;

  // Tombol ekspor ada di header DetailLayout; halaman ini mendengarkan event-nya.
  useEffect(() => {
    const onPdf = () => exportFlightPdf(history, drops);
    const onExcel = () => exportFlightExcel(history, drops);
    window.addEventListener("dcc-export-pdf", onPdf);
    window.addEventListener("dcc-export-excel", onExcel);
    return () => {
      window.removeEventListener("dcc-export-pdf", onPdf);
      window.removeEventListener("dcc-export-excel", onExcel);
    };
  }, [history, drops]);

  return (
    <div className="av-detail__grid">
      <Card
        title="Peta lengkap"
        meta={center ? "Mengikuti posisi drone" : "Lokasi default ITENAS Bandung"}
        className="av-panel--wide"
        actions={
          <div className="av-segmented" role="group" aria-label="Lapisan peta">
            <button type="button" aria-pressed={showWeather} onClick={() => setShowWeather((value) => !value)}>
              Cuaca
            </button>
            <button type="button" aria-pressed={showCharts} onClick={() => setShowCharts((value) => !value)}>
              Grafik
            </button>
          </div>
        }
      >
        <div className="av-detail__map">
          <DroneMap center={mapCenter} zoom={16} className="map-monitor" showScale>
            <SiteMarker site={DEFAULT_MAP_CENTER} label="ITENAS Bandung" />
            {center ? <DroneMarker lat={center.lat} lon={center.lon} /> : null}
            <FlightPath points={track} />
            <DropMarkers drops={drops} />
            <WeatherMarker place={weather.location} />
          </DroneMap>
          {showWeather ? <WeatherOverlay weather={weather} lat={mapCenter.lat} lon={mapCenter.lon} /> : null}
        </div>
      </Card>

      {showCharts ? (
        <Card title="Profil jalur" meta="Ketinggian dan kecepatan terhadap waktu" className="av-panel--wide">
          <div className="av-detail__charts">
            <LineChart series={[{ label: "Ketinggian", color: "var(--av-chart-1)", values: points.map((point) => point.alt) }]} labels={labels} height={160} format={(value) => `${value.toFixed(0)} m`} />
            <LineChart series={[{ label: "Kecepatan", color: "var(--av-chart-2)", values: points.map((point) => point.speed) }]} labels={labels} height={160} format={(value) => `${value.toFixed(1)} m/s`} />
          </div>
        </Card>
      ) : null}

      <Card title="Ringkasan rute" meta="Akumulasi telemetri browser">
        <DetailMetrics
          className="grid-2"
          items={[
            { label: "Titik rute", value: summary.points },
            { label: "Jarak", value: `${fmtNumber(summary.distance_km, 2)} km` },
            { label: "Durasi", value: durationText },
            { label: "Ketinggian maks", value: summary.max_alt === null ? "-" : `${fmtNumber(summary.max_alt, 0)} m` },
          ]}
        />
      </Card>

      <Card title="Posisi drone" meta="Telemetri GPS">
        <DetailMetrics
          className="grid-2"
          items={[
            { label: "Koordinat", value: fmtCoord(status?.lat ?? null, status?.lon ?? null) },
            { label: "Drop tercatat", value: `${drops.length} titik`, sub: "GET /drops + MQTT" },
          ]}
        />
      </Card>

      <Card title="Semua sampel rute" meta={`${history.length} titik, 80 terbaru`}>
        {history.length === 0 ? (
          <DetailEmpty>Belum ada sampel rute. Data akan muncul saat telemetri GPS diterima.</DetailEmpty>
        ) : (
          <div className="av-tablewrap__scroll">
            <table className="av-table">
              <thead>
                <tr>
                  <th scope="col">Waktu</th>
                  <th scope="col">Koordinat</th>
                  <th scope="col">Alt</th>
                  <th scope="col">Speed</th>
                </tr>
              </thead>
              <tbody>
                {history
                  .slice()
                  .reverse()
                  .slice(0, 80)
                  .map((sample) => (
                    <tr key={`${sample.time}-${sample.lat}-${sample.lon}`}>
                      <td className="av-num">{fmtDateTime(sample.time / 1000)}</td>
                      <td className="av-num">{fmtCoord(sample.lat, sample.lon)}</td>
                      <td className="av-num">{fmtNumber(sample.alt, 1)}</td>
                      <td className="av-num">{fmtNumber(sample.speed, 1)} m/s</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Semua titik drop" meta="GET/drops + MQTT, 12 terbaru">
        {drops.length === 0 ? (
          <DetailEmpty>Belum ada drop benih.</DetailEmpty>
        ) : (
          <div className="av-tablewrap__scroll">
            <table className="av-table">
              <thead>
                <tr>
                  <th scope="col">Waktu</th>
                  <th scope="col">Koordinat</th>
                  <th scope="col">Thrust</th>
                  <th scope="col">Durasi</th>
                </tr>
              </thead>
              <tbody>
                {drops
                  .slice()
                  .reverse()
                  .slice(0, 12)
                  .map((drop) => (
                    <tr key={`${drop.time}-${drop.lat}-${drop.lon}`}>
                      <td className="av-num">{fmtDateTime(drop.time)}</td>
                      <td className="av-num">{fmtCoord(drop.lat, drop.lon)}</td>
                      <td className="av-num">{fmtNumber(drop.thrust, 0)}%</td>
                      <td className="av-num">{fmtNumber(drop.duration, 1)} s</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
