import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart } from "../components/charts/LineChart";
import { DetailLink } from "../components/detail/DetailLink";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { useFlightLogStore } from "../store/flightLogStore";
import { fmtCoord, fmtDateTime, fmtDuration, fmtInt, fmtNumber } from "../utils/format";
import "../styles/pages/flights.css";

export function FlightHistoryPage() {
  const sessions = useFlightLogStore((state) => state.sessions);
  const active = useFlightLogStore((state) => state.active);
  const clear = useFlightLogStore((state) => state.clear);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const flights = useMemo(() => (active ? [active, ...sessions] : sessions), [active, sessions]);
  const selected = flights.find((flight) => flight.id === selectedId) ?? flights[0] ?? null;
  const labels = selected?.points.map((point) => new Date(point.time).toLocaleTimeString("id-ID", { hour12: false })) ?? [];
  const startPoint = selected?.points[0] ?? null;
  const endPoint = selected?.points[selected.points.length - 1] ?? null;

  const totalDuration = flights.reduce((sum, flight) => sum + flight.duration_s, 0);
  const totalDistance = flights.reduce((sum, flight) => sum + flight.distance_km, 0);
  const totalSeeds = flights.reduce((sum, flight) => sum + (flight.seeds_dropped ?? 0), 0);

  const removeAll = () => {
    clear();
    setSelectedId(null);
    setConfirming(false);
  };

  return (
    <div className="fh">
      <header className="fh-head">
        <div className="fh-head__title">
          <p className="av-label">Analitik · sesi tersimpan di browser ini</p>
          <h1 className="av-heading">Riwayat terbang</h1>
        </div>
        <div className="fh-head__actions">
          <Link className="av-btn av-btn--ghost av-btn--sm" to="/analytics">
            Pengolahan data
          </Link>
          <DetailLink to="/detail/penerbangan" label="Buka detail riwayat penerbangan" />
          <button type="button" className="av-btn av-btn--danger av-btn--sm" onClick={() => setConfirming(true)} disabled={flights.length === 0}>
            Hapus riwayat
          </button>
        </div>
      </header>

      <section className="fh-stats" aria-label="Ringkasan semua sesi">
        <div className="fh-stat fh-stat--lead">
          <span className="av-label">Total terbang</span>
          <span className="fh-stat__value av-num">{fmtDuration(totalDuration)}</span>
        </div>
        <div className="fh-stat">
          <span className="av-label">Sesi</span>
          <span className="fh-stat__value av-num">{flights.length}</span>
        </div>
        <div className="fh-stat">
          <span className="av-label">Total jarak</span>
          <span className="fh-stat__value av-num">{fmtNumber(totalDistance, 2)} km</span>
        </div>
        <div className="fh-stat">
          <span className="av-label">Benih ditebar</span>
          <span className="fh-stat__value av-num">{fmtInt(totalSeeds)}</span>
        </div>
      </section>

      {flights.length === 0 ? (
        <section className="fh-empty" aria-labelledby="fh-empty-title">
          <h2 id="fh-empty-title" className="av-title">
            Belum ada sesi terbang tersimpan
          </h2>
          <p>Sesi tercatat otomatis saat drone armed dan telemetri GPS masuk ke dashboard yang sedang terbuka. Sesi di bawah 5 detik diabaikan.</p>
          <p className="av-caption">
            Riwayat disimpan di browser ini (localStorage, maksimal 40 sesi). Perangkat lain atau browser lain tidak melihat riwayat yang sama, dan backend belum menyimpan riwayat terbang.
          </p>
        </section>
      ) : (
        <div className="fh-body">
          <section className="fh-master" aria-labelledby="fh-master-title">
            <h2 id="fh-master-title" className="av-label">
              Sesi
            </h2>
            <div className="av-tablewrap__scroll fh-master__scroll">
              <table className="av-table fh-table">
                <thead>
                  <tr>
                    <th scope="col">Mulai</th>
                    <th scope="col">Durasi</th>
                    <th scope="col">Jarak</th>
                    <th scope="col">Benih</th>
                    <th scope="col" className="fh-col-opt">
                      Maks alt
                    </th>
                    <th scope="col" className="fh-col-opt">
                      Kecepatan
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {flights.map((flight) => {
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
                        <td className="av-num">{fmtDuration(flight.duration_s)}</td>
                        <td className="av-num">{fmtNumber(flight.distance_km, 2)} km</td>
                        <td className="av-num">{fmtInt(flight.seeds_dropped)}</td>
                        <td className="av-num fh-col-opt">{flight.max_alt === null ? "-" : `${fmtNumber(flight.max_alt, 0)} m`}</td>
                        <td className="av-num fh-col-opt">{flight.avg_speed === null ? "-" : `${fmtNumber(flight.avg_speed, 1)} m/s`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {selected ? (
            <section className="fh-detail" aria-labelledby="fh-detail-title">
              <header className="fh-detail__head">
                <h2 id="fh-detail-title" className="av-title">
                  <span className="av-num">{fmtDateTime(selected.startedAt / 1000)}</span>
                </h2>
                <StatusIndicator tone={selected.id === active?.id ? "ok" : "info"} label={selected.id === active?.id ? "Sedang berlangsung" : "Selesai"} />
              </header>
              <dl className="fh-figures">
                <div>
                  <dt>Durasi</dt>
                  <dd className="av-num">{fmtDuration(selected.duration_s)}</dd>
                </div>
                <div>
                  <dt>Jarak terbang</dt>
                  <dd className="av-num">{fmtNumber(selected.distance_km, 2)} km</dd>
                </div>
                <div>
                  <dt>Benih ditebar</dt>
                  <dd className="av-num">{fmtInt(selected.seeds_dropped)}</dd>
                </div>
                <div>
                  <dt>Sisa benih</dt>
                  <dd className="av-num">{selected.seeds_start === null ? "-" : `${fmtInt(selected.seeds_start)} → ${fmtInt(selected.seeds_end)}`}</dd>
                </div>
                <div>
                  <dt>Maks ketinggian</dt>
                  <dd className="av-num">{selected.max_alt === null ? "-" : `${fmtNumber(selected.max_alt, 0)} m`}</dd>
                </div>
                <div>
                  <dt>Titik sampel</dt>
                  <dd className="av-num">{selected.points.length}</dd>
                </div>
              </dl>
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
              <div className="fh-charts">
                <LineChart series={[{ label: "Ketinggian", color: "var(--av-chart-1)", values: selected.points.map((point) => point.alt) }]} labels={labels} height={160} format={(value) => `${value.toFixed(0)} m`} fill />
                <LineChart series={[{ label: "Kecepatan", color: "var(--av-chart-2)", values: selected.points.map((point) => point.speed) }]} labels={labels} height={160} format={(value) => `${value.toFixed(1)} m/s`} />
              </div>
            </section>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        title="Hapus semua riwayat terbang?"
        message={`${flights.length} sesi yang tersimpan di browser ini akan dihapus permanen. Riwayat drop di backend tidak terpengaruh.`}
        confirmLabel="Hapus riwayat"
        onConfirm={removeAll}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
