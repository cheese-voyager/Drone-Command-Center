import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart } from "../components/charts/LineChart";
import { DroneMap } from "../components/map/DroneMap";
import { FlightPath } from "../components/map/FlightPath";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { usePager } from "../components/ui/Pager";
import { ExportButtons } from "../components/ui/ExportButtons";
import { CardHead } from "../components/av/CardHead";
import { Kpi } from "../components/av/Kpi";
import { Insight } from "../components/av/Insight";
import { MetricGrid } from "../components/av/MetricGrid";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { PreflightPanel } from "../components/preflight/PreflightPanel";
import { useFlightLogStore } from "../store/flightLogStore";
import { useSettingsStore } from "../store/settingsStore";
import { interpretSession } from "../utils/interpret";
import { exportSessions } from "../utils/reports";
import { filterByDate } from "../utils/flight";
import { fmtCoord, fmtDateTime, fmtDuration, fmtInt, fmtNumber } from "../utils/format";
import "../styles/pages/flights.css";

export function FlightHistoryPage() {
  const sessions = useFlightLogStore((state) => state.sessions);
  const active = useFlightLogStore((state) => state.active);
  const clear = useFlightLogStore((state) => state.clear);
  const dummyMode = useSettingsStore((state) => state.dummyMode);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const all = useMemo(() => (active ? [active, ...sessions] : sessions), [active, sessions]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const flights = useMemo(() => filterByDate(all, from, to), [all, from, to]);
  const selected = flights.find((flight) => flight.id === selectedId) ?? flights[0] ?? null;
  const labels = selected?.points.map((point) => new Date(point.time).toLocaleTimeString("id-ID", { hour12: false })) ?? [];
  const startPoint = selected?.points[0] ?? null;
  const endPoint = selected?.points[selected.points.length - 1] ?? null;

  const { rows: visibleFlights, pager } = usePager(flights, 8, "sesi");

  const totalDuration = flights.reduce((sum, flight) => sum + flight.duration_s, 0);
  const totalDistance = flights.reduce((sum, flight) => sum + flight.distance_km, 0);
  const totalSeeds = flights.reduce((sum, flight) => sum + (flight.seeds_dropped ?? 0), 0);

  const resetDates = () => {
    setFrom("");
    setTo("");
  };
  const removeAll = () => {
    clear();
    resetDates();
    setSelectedId(null);
    setConfirming(false);
  };

  return (
    <div className="av-page fh">
      <h1 className="av-heading">Flight History</h1>
      <PreflightPanel />

      <header className="av-pagehead">
        <div className="av-pagehead__title">
          <h2 className="av-title">Riwayat terbang</h2>
          {dummyMode ? <span className="av-caption">Penerbangan nyata saja. Simulasi tidak dicatat.</span> : null}
        </div>
        <div className="av-pagehead__actions">
          <ExportButtons onExport={(format) => exportSessions[format](flights)} disabled={flights.length === 0} />
          <Link className="av-btn av-btn--ghost av-btn--sm" to="/analytics">
            Pengolahan data
          </Link>
          <button type="button" className="av-btn av-btn--danger av-btn--sm" onClick={() => setConfirming(true)} disabled={all.length === 0}>
            Hapus riwayat
          </button>
        </div>
      </header>

      {all.length > 0 ? (
        <div className="av-filter" role="group" aria-label="Filter tanggal">
          <label className="av-field__label">
            Dari
            <input className="av-input" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="av-field__label">
            Sampai
            <input className="av-input" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button type="button" className="av-btn av-btn--ghost av-btn--sm" disabled={!from && !to} onClick={resetDates}>
            Hapus filter
          </button>
          <span className="av-caption av-num" role="status">
            {flights.length} dari {all.length} sesi
          </span>
        </div>
      ) : null}

      <section className="av-kpis" aria-label="Ringkasan sesi">
        <Kpi icon="time" label="Total terbang" value={fmtDuration(totalDuration)} />
        <Kpi icon="flights" label="Sesi" value={String(flights.length)} />
        <Kpi icon="distance" label="Total jarak" value={fmtNumber(totalDistance, 2)} unit="km" />
        <Kpi icon="seed" label="Benih ditebar" value={fmtInt(totalSeeds)} />
      </section>

      {all.length === 0 ? (
        <section className="av-card fh-empty" aria-labelledby="fh-empty-title">
          <h2 id="fh-empty-title" className="av-title">
            Belum ada sesi terbang tersimpan
          </h2>
          <p>Sesi tercatat otomatis saat drone armed dan GPS aktif. Sesi di bawah 5 detik diabaikan.</p>
          <p className="av-caption">Disimpan di browser ini (maksimal 40 sesi), tidak di backend.</p>
        </section>
      ) : flights.length === 0 ? (
        <section className="av-card fh-empty" aria-label="Hasil filter">
          <p>Tidak ada sesi pada rentang tanggal ini. {all.length} sesi lain tersimpan di browser ini.</p>
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={resetDates}>
            Tampilkan semua tanggal
          </button>
        </section>
      ) : (
        <div className="fh-body">
          <section className="av-card fh-master" aria-labelledby="fh-master-title">
            <CardHead id="fh-master-title" title="Sesi" sub="pilih sesi untuk melihat rinciannya" />
            <div className="av-tablewrap__scroll">
              <table className="av-table fh-table">
                <thead>
                  <tr>
                    <th scope="col">Mulai</th>
                    <th scope="col">Durasi</th>
                    <th scope="col">Jarak</th>
                    <th scope="col">Benih</th>
                    <th scope="col">Maks alt</th>
                    <th scope="col">Kecepatan</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleFlights.map((flight) => {
                    const live = flight.id === active?.id;
                    const isSelected = flight.id === selected?.id;
                    return (
                      <tr key={flight.id} data-selected={isSelected || undefined} onClick={() => setSelectedId(flight.id)}>
                        <th scope="row">
                          <button type="button" className="fh-select" aria-pressed={isSelected} onClick={() => setSelectedId(flight.id)}>
                            <span className="av-num">{fmtDateTime(flight.startedAt / 1000)}</span>
                            {live ? <StatusIndicator tone="ok" label="Berlangsung" /> : null}
                          </button>
                        </th>
                        <td data-label="Durasi" className="av-num">{fmtDuration(flight.duration_s)}</td>
                        <td data-label="Jarak" className="av-num">{fmtNumber(flight.distance_km, 2)} km</td>
                        <td data-label="Benih" className="av-num">{fmtInt(flight.seeds_dropped)}</td>
                        <td data-label="Maks alt" className="av-num">{flight.max_alt === null ? "-" : `${fmtNumber(flight.max_alt, 0)} m`}</td>
                        <td data-label="Kecepatan" className="av-num">{flight.avg_speed === null ? "-" : `${fmtNumber(flight.avg_speed, 1)} m/s`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {pager}
          </section>

          {selected ? (
            <section className="av-card fh-detail" aria-labelledby="fh-detail-title">
              <CardHead id="fh-detail-title" title={fmtDateTime(selected.startedAt / 1000)} sub="sesi terpilih">
                <StatusIndicator tone={selected.id === active?.id ? "ok" : "info"} label={selected.id === active?.id ? "Sedang berlangsung" : "Selesai"} />
              </CardHead>
              <MetricGrid
                columns="repeat(auto-fit, minmax(104px, 1fr))"
                items={[
                  { label: "Durasi", value: fmtDuration(selected.duration_s) },
                  { label: "Jarak terbang", value: selected.distance_km, unit: "km", digits: 2 },
                  { label: "Benih ditebar", value: selected.seeds_dropped, digits: 0 },
                  { label: "Sisa benih", value: selected.seeds_start === null ? null : `${fmtInt(selected.seeds_start)} → ${fmtInt(selected.seeds_end)}` },
                  { label: "Maks alt", value: selected.max_alt, unit: "m", digits: 0 },
                  { label: "Titik sampel", value: selected.points.length, digits: 0 },
                ]}
              />
              <dl className="fh-coords av-caption">
                <div>
                  <dt>Awal</dt>
                  <dd className="av-num">{fmtCoord(startPoint?.lat ?? null, startPoint?.lon ?? null)}</dd>
                </div>
                <div>
                  <dt>Akhir</dt>
                  <dd className="av-num">{fmtCoord(endPoint?.lat ?? null, endPoint?.lon ?? null)}</dd>
                </div>
              </dl>
              <Insight insight={interpretSession(selected)} compact />
              <div className="fh-visual">
                {startPoint ? (
                  <div className="fh-map">
                    <DroneMap center={{ lat: startPoint.lat, lon: startPoint.lon }} zoom={17} scrollWheelZoom={false}>
                      <FlightPath points={selected.points} />
                    </DroneMap>
                  </div>
                ) : null}
                <div className="fh-charts">
                  <LineChart series={[{ label: "Ketinggian", color: "var(--av-chart-1)", values: selected.points.map((point) => point.alt) }]} labels={labels} height="100%" format={(value) => `${value.toFixed(0)} m`} fill />
                  <LineChart series={[{ label: "Kecepatan", color: "var(--av-chart-2)", values: selected.points.map((point) => point.speed) }]} labels={labels} height="100%" format={(value) => `${value.toFixed(1)} m/s`} />
                </div>
              </div>
            </section>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        title="Hapus semua riwayat terbang?"
        message={`${all.length} sesi yang tersimpan di browser ini akan dihapus permanen. Riwayat drop di backend tidak terpengaruh.`}
        confirmLabel="Hapus riwayat"
        onConfirm={removeAll}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
