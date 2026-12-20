import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart } from "../components/charts/BarChart";
import { LineChart } from "../components/charts/LineChart";
import { CardHead } from "../components/av/CardHead";
import { Kpi } from "../components/av/Kpi";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { useDropHistory } from "../hooks/useDropHistory";
import { useDroneStore } from "../store/droneStore";
import { useFlightLogStore } from "../store/flightLogStore";
import { useSettingsStore } from "../store/settingsStore";
import { fmtDateTime, fmtDuration, fmtNumber } from "../utils/format";
import { PERIODS, summarizePeriod, type PeriodDays, type SeriesStats } from "./analytics/periodStats";
import "../styles/pages/analytics.css";

function StatRow({ label, unit, stats, digits = 1 }: { label: string; unit: string; stats: SeriesStats; digits?: number }) {
  const fmt = (v: number | null) => (v === null ? "-" : `${fmtNumber(v, digits)} ${unit}`);
  return (
    <tr>
      <th scope="row">{label}</th>
      <td data-label="Rata-rata" className="av-num">{fmt(stats.avg)}</td>
      <td data-label="Minimum" className="av-num">{fmt(stats.min)}</td>
      <td data-label="Maksimum" className="av-num">{fmt(stats.max)}</td>
      <td data-label="Jumlah data" className="av-num">{stats.count}</td>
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
  const dummyMode = useSettingsStore((state) => state.dummyMode);
  // Sesi tersimpan selalu nyata; jangan dijumlahkan dengan drop simulasi.
  const flights = useMemo(() => (dummyMode ? [] : active ? [active, ...sessions] : sessions), [active, sessions, dummyMode]);
  const summary = useMemo(() => summarizePeriod(flights, drops, days), [flights, drops, days]);
  const hasFlightData = summary.sessions > 0;
  const labels = summary.buckets.map((b) => b.label);

  return (
    <div className="av-page an">
      <header className="av-pagehead">
        <div className="av-pagehead__title">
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

      <section className="av-kpis" aria-label="Ringkasan periode">
        <Kpi icon="time" label="Total durasi terbang" value={hasFlightData ? fmtDuration(summary.flightSeconds) : null} note="sumber: sesi di browser ini" />
        <Kpi icon="drop" label="Jumlah penjatuhan" value={String(summary.drops)} note={`sumber: backend${backendOnline ? "" : " (offline, data mungkin belum dimuat)"}`} />
        <Kpi icon="flights" label="Sesi terbang" value={String(summary.sessions)} note="sumber: browser ini" />
        <Kpi icon="seed" label="Persentase benih terpakai" value={null} empty="Belum tersedia" note="butuh riwayat muat benih di backend" />
      </section>

      <div className="an-charts">
        <section className="av-card an-section" aria-labelledby="an-alt-title">
          <CardHead id="an-alt-title" title={`Ketinggian per ${days === 1 ? "jam" : "hari"}`} sub="rata-rata, minimum, maksimum" />
          <LineChart
            series={[
              { label: "Maksimum", color: "var(--av-chart-2)", values: summary.buckets.map((b) => b.alt.max) },
              { label: "Rata-rata", color: "var(--av-chart-1)", values: summary.buckets.map((b) => b.alt.avg) },
              { label: "Minimum", color: "var(--av-chart-3)", values: summary.buckets.map((b) => b.alt.min) },
            ]}
            labels={labels}
            height="100%"
            format={(v) => `${v.toFixed(0)} m`}
          />
        </section>
        <section className="av-card an-section" aria-labelledby="an-drops-title">
          <CardHead id="an-drops-title" title={`Penjatuhan per ${days === 1 ? "jam" : "hari"}`} sub="backend" />
          <BarChart data={summary.buckets.map((b) => ({ label: b.label, value: b.drops, color: "var(--av-chart-3)" }))} height="100%" emptyText="Tidak ada penjatuhan di periode ini" />
        </section>
      </div>

      <section className="av-card an-section an-stats" aria-labelledby="an-stats-title">
        <CardHead id="an-stats-title" title="Statistik telemetri" sub="sampel sesi di browser ini, tiap 5 detik" />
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

      <section className="av-card an-section an-missingsec" aria-labelledby="an-missing-title">
        <CardHead id="an-missing-title" title="Ketersediaan data" sub="Belum tersedia sampai backend menyimpan data historis" />
        <StatusIndicator tone="offline" label="Pengolahan historis di backend belum tersedia" />
        <p>Angka berasal dari titik drop di backend dan sesi terbang di browser ini.</p>
        <p className="av-caption">
          Rentang: <span className="av-num">{fmtDateTime(summary.from / 1000)}</span> sampai <span className="av-num">{fmtDateTime(summary.to / 1000)}</span>
          {" · "}Pembaruan terakhir: <span className="av-num">{summary.lastUpdate === null ? "tidak ada data di periode ini" : fmtDateTime(summary.lastUpdate / 1000)}</span>
        </p>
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
            <span className="av-caption">Sesi terbang hanya tersimpan di browser ini.</span>
          </li>
        </ul>
        <p className="av-caption">
          Lihat <Link to="/flights">riwayat terbang</Link>.
        </p>
      </section>
    </div>
  );
}
