import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart } from "../components/charts/BarChart";
import { LineChart } from "../components/charts/LineChart";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { useDropHistory } from "../hooks/useDropHistory";
import { useDroneStore } from "../store/droneStore";
import { useFlightLogStore } from "../store/flightLogStore";
import { fmtDateTime, fmtDuration, fmtNumber } from "../utils/format";
import { PERIODS, summarizePeriod, type PeriodDays, type SeriesStats } from "./analytics/periodStats";
import "../styles/pages/analytics.css";

function StatRow({ label, unit, stats, digits = 1 }: { label: string; unit: string; stats: SeriesStats; digits?: number }) {
  const fmt = (v: number | null) => (v === null ? "-" : `${fmtNumber(v, digits)} ${unit}`);
  return (
    <tr>
      <th scope="row">{label}</th>
      <td className="av-num">{fmt(stats.avg)}</td>
      <td className="av-num">{fmt(stats.min)}</td>
      <td className="av-num">{fmt(stats.max)}</td>
      <td className="av-num">{stats.count}</td>
    </tr>
  );
}

/**
 * Pengolahan data per periode. Backend belum menyimpan telemetri historis, jadi halaman
 * ini hanya mengolah data nyata yang ada: drop di backend (GET /drops) dan sesi terbang
 * yang tercatat di browser ini. Metrik yang butuh backend ditandai belum tersedia.
 */
export function AnalyticsPage() {
  const [days, setDays] = useState<PeriodDays>(7);
  const sessions = useFlightLogStore((state) => state.sessions);
  const active = useFlightLogStore((state) => state.active);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const drops = useDropHistory(lastDrop);
  const flights = useMemo(() => (active ? [active, ...sessions] : sessions), [active, sessions]);
  const summary = useMemo(() => summarizePeriod(flights, drops, days), [flights, drops, days]);
  const hasFlightData = summary.sessions > 0;
  const labels = summary.buckets.map((b) => b.label);

  return (
    <div className="an">
      <header className="an-head">
        <div className="an-head__title">
          <p className="av-label">Analitik · historis</p>
          <h1 className="av-heading">Pengolahan data</h1>
        </div>
        <div className="av-segmented" role="group" aria-label="Periode">
          {PERIODS.map((p) => (
            <button key={p} type="button" aria-pressed={days === p} onClick={() => setDays(p)}>
              {p} hari
            </button>
          ))}
        </div>
      </header>

      <section className="an-availability" aria-labelledby="an-availability-title">
        <h2 id="an-availability-title" className="av-sr-only">
          Ketersediaan data
        </h2>
        <StatusIndicator tone="offline" label="Pengolahan historis di backend belum tersedia" />
        <p>
          Backend belum menyimpan telemetri per waktu, jadi angka di bawah hanya berasal dari dua sumber nyata: titik drop yang
          disimpan backend, dan sesi terbang yang tercatat di browser ini. Sumber setiap angka ditulis di sampingnya.
        </p>
        <p className="av-caption">
          Rentang: <span className="av-num">{fmtDateTime(summary.from / 1000)}</span> sampai <span className="av-num">{fmtDateTime(summary.to / 1000)}</span>
          {" · "}Pembaruan terakhir: <span className="av-num">{summary.lastUpdate === null ? "tidak ada data di periode ini" : fmtDateTime(summary.lastUpdate / 1000)}</span>
        </p>
      </section>

      <section className="an-figures" aria-label="Ringkasan periode">
        <div className="an-figure an-figure--lead">
          <span className="av-label">Total durasi terbang</span>
          <span className="an-figure__value av-num">{hasFlightData ? fmtDuration(summary.flightSeconds) : "-"}</span>
          <span className="av-caption">sumber: sesi di browser ini</span>
        </div>
        <div className="an-figure">
          <span className="av-label">Jumlah penjatuhan</span>
          <span className="an-figure__value av-num">{summary.drops}</span>
          <span className="av-caption">sumber: backend GET /drops{backendOnline ? "" : " (backend offline, data mungkin belum dimuat)"}</span>
        </div>
        <div className="an-figure">
          <span className="av-label">Sesi terbang</span>
          <span className="an-figure__value av-num">{summary.sessions}</span>
          <span className="av-caption">sumber: browser ini</span>
        </div>
        <div className="an-figure">
          <span className="av-label">Persentase benih terpakai</span>
          <span className="an-figure__value an-figure__value--na">Belum tersedia</span>
          <span className="av-caption">butuh riwayat muat benih di backend</span>
        </div>
      </section>

      <section className="an-section" aria-labelledby="an-stats-title">
        <header className="an-section__head">
          <h2 id="an-stats-title" className="av-label">
            Statistik telemetri
          </h2>
          <span className="av-caption">sampel sesi di browser ini, tiap 5 detik</span>
        </header>
        {hasFlightData ? (
          <div className="av-tablewrap__scroll">
            <table className="av-table an-table">
              <thead>
                <tr>
                  <th scope="col">Nilai</th>
                  <th scope="col">Rata-rata</th>
                  <th scope="col">Minimum</th>
                  <th scope="col">Maksimum</th>
                  <th scope="col">Jumlah data</th>
                </tr>
              </thead>
              <tbody>
                <StatRow label="Ketinggian" unit="m" stats={summary.alt} />
                <StatRow label="Kecepatan" unit="m/s" stats={summary.speed} />
              </tbody>
            </table>
          </div>
        ) : (
          <p className="av-empty">Tidak ada sesi terbang di browser ini dalam {days} hari terakhir.</p>
        )}
      </section>

      <div className="an-charts">
        <section className="an-section" aria-labelledby="an-alt-title">
          <header className="an-section__head">
            <h2 id="an-alt-title" className="av-label">
              Ketinggian per {days === 1 ? "jam" : "hari"}
            </h2>
            <span className="av-caption">rata-rata, minimum, maksimum</span>
          </header>
          <LineChart
            series={[
              { label: "Maksimum", color: "var(--av-chart-2)", values: summary.buckets.map((b) => b.alt.max) },
              { label: "Rata-rata", color: "var(--av-chart-1)", values: summary.buckets.map((b) => b.alt.avg) },
              { label: "Minimum", color: "var(--av-chart-3)", values: summary.buckets.map((b) => b.alt.min) },
            ]}
            labels={labels}
            height={200}
            format={(v) => `${v.toFixed(0)} m`}
          />
        </section>
        <section className="an-section" aria-labelledby="an-drops-title">
          <header className="an-section__head">
            <h2 id="an-drops-title" className="av-label">
              Penjatuhan per {days === 1 ? "jam" : "hari"}
            </h2>
            <span className="av-caption">backend</span>
          </header>
          <BarChart data={summary.buckets.map((b) => ({ label: b.label, value: b.drops, color: "var(--av-chart-3)" }))} height={200} emptyText="Tidak ada penjatuhan di periode ini" />
        </section>
      </div>

      <section className="an-section" aria-labelledby="an-missing-title">
        <header className="an-section__head">
          <h2 id="an-missing-title" className="av-label">
            Belum tersedia sampai backend menyimpan data historis
          </h2>
        </header>
        <ul className="an-missing">
          <li>
            <b>Persentase benih terpakai per periode</b>
            <span className="av-caption">Backend hanya menyimpan jumlah benih saat ini; riwayat muat benih tidak disimpan.</span>
          </li>
          <li>
            <b>Baterai, tegangan, dan arus historis</b>
            <span className="av-caption">Hanya ada di memori browser (maksimal 1800 sampel) dan hilang saat halaman ditutup.</span>
          </li>
          <li>
            <b>Data lintas perangkat dan lebih dari 40 sesi</b>
            <span className="av-caption">Sesi terbang disimpan di localStorage browser ini saja.</span>
          </li>
        </ul>
        <p className="av-caption">
          Kebutuhan integrasi dicatat di <code>docs/historical-processing-integration.md</code>. Lihat juga <Link to="/flights">riwayat terbang</Link>.
        </p>
      </section>
    </div>
  );
}
