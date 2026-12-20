import { useMemo } from "react";
import { useDroneStore } from "../store/droneStore";
import { BatteryForm } from "../components/battery/BatteryForm";
import { LineChart } from "../components/charts/LineChart";
import { PagedTable } from "../components/ui/PagedTable";
import { CardHead } from "../components/av/CardHead";
import { Insight } from "../components/av/Insight";
import { MetricGrid } from "../components/av/MetricGrid";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { exportBatteryExcel, exportBatteryPdf } from "../utils/reports";
import { fmtMinutes, fmtNumber } from "../utils/format";
import { batteryTone } from "./overview/overviewText";
import { interpretBattery, interpretPower } from "../utils/interpret";
import "../styles/pages/battery.css";

export function BatteryPage() {
  const drone = useDroneStore((state) => state.status);
  const history = useDroneStore((state) => state.history);
  const battery = drone?.battery ?? null;
  const tone = batteryTone(battery);
  const percent = battery && Number.isFinite(battery.remaining_percent) ? battery.remaining_percent : null;
  const usedShare = battery && battery.capacity_mah > 0 ? Math.min(1, Math.max(0, battery.used_mah / battery.capacity_mah)) : null;
  const labels = useMemo(() => history.map((sample) => new Date(sample.time).toLocaleTimeString("id-ID", { hour12: false })), [history]);
  const span = history.length > 1 ? `${labels[0]} sampai ${labels[labels.length - 1]}` : null;

  return (
    <div className="av-page bt">
      <header className="av-pagehead">
        <div className="av-pagehead__title">
          <h1 className="av-heading">Baterai dan daya</h1>
        </div>
        <div className="av-pagehead__actions">
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportBatteryPdf(history, battery ?? undefined)} disabled={history.length === 0}>
            Ekspor PDF
          </button>
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportBatteryExcel(history, battery ?? undefined)} disabled={history.length === 0}>
            Ekspor Excel
          </button>
        </div>
      </header>

      {battery?.low ? (
        <p className="bt-alert" role="alert">
          <StatusIndicator tone="danger" label={`Baterai rendah: sisa ${fmtNumber(percent, 0)}%. Segera kembali dan mendarat.`} />
        </p>
      ) : null}

      <section className="av-card bt-hero" data-tone={tone} aria-labelledby="bt-hero-title">
        <CardHead id="bt-hero-title" title="Kesehatan baterai" sub="sisa kapasitas dan estimasi terbang" />
        <p className="bt-percent">
          <span className="av-num">{percent === null ? "-" : Math.round(percent)}</span>
          {percent === null ? null : <span className="bt-percent__unit">%</span>}
        </p>
        <div className="bt-capacity">
          <div className="bt-capacity__bar" role="img" aria-label={usedShare === null ? "Kapasitas belum diketahui" : `Terpakai ${fmtNumber(usedShare * 100, 0)} persen dari kapasitas`}>
            <span className="bt-capacity__left" style={{ width: `${percent === null ? 0 : Math.max(0, Math.min(100, percent))}%` }} />
          </div>
          <div className="bt-capacity__scale av-caption av-num">
            <span>{battery ? `${fmtNumber(battery.remaining_mah, 0)} mAh tersisa` : "Data tidak tersedia"}</span>
            <span>{battery ? `dari ${fmtNumber(battery.capacity_mah, 0)} mAh` : ""}</span>
          </div>
        </div>
        <p className="bt-flight">
          <span className="av-label">Estimasi terbang</span>
          <span className="bt-flight__value av-num">{fmtMinutes(battery?.estimated_minutes_left)}</span>
        </p>
        <Insight insight={interpretBattery(battery)} />
        <p className="av-caption">Estimasi backend dari arus terukur dan kapasitas manual, bukan dari sel baterai.</p>
      </section>

      <div className="bt-mid">
      <section className="av-card bt-group bt-measured" aria-labelledby="bt-measured-title">
        <CardHead id="bt-measured-title" title="Terukur" sub="sensor daya Pixhawk" />
        <dl className="bt-readings">
          <div>
            <dt>Tegangan</dt>
            <dd className="av-num">{drone?.voltage != null ? fmtNumber(drone.voltage, 2) : "-"}</dd>
            <dd className="bt-unit">{drone?.voltage != null ? "V" : ""}</dd>
          </div>
          <div>
            <dt>Arus</dt>
            <dd className="av-num">{drone?.current != null ? fmtNumber(drone.current, 1) : "-"}</dd>
            <dd className="bt-unit">{drone?.current != null ? "A" : ""}</dd>
          </div>
        </dl>
        <Insight insight={interpretPower(drone)} compact />
      </section>

      <section className="av-card bt-group bt-computed" aria-labelledby="bt-computed-title">
        <CardHead id="bt-computed-title" title="Estimasi" sub="backend" />
        <MetricGrid
          columns={2}
          items={[
            { label: "Terpakai", value: battery?.used_mah, unit: "mAh", digits: 0 },
            { label: "Sisa", value: battery?.remaining_mah, unit: "mAh", digits: 0 },
            { label: "Kapasitas (diisi manual)", value: battery?.capacity_mah, unit: "mAh", digits: 0 },
            { label: "Arus rata-rata", value: battery?.avg_current, unit: "A" },
          ]}
        />
      </section>
      </div>

      <section className="av-card bt-form" aria-labelledby="bt-form-title">
        <CardHead id="bt-form-title" title="Ganti baterai" />
        <BatteryForm />
      </section>

      <section className="av-card bt-history" aria-labelledby="bt-history-title">
        <CardHead id="bt-history-title" title="Grafik daya" sub={`${history.length} sampel telemetri browser${span ? ` · ${span}` : ""}`} />
        <div className="bt-charts">
          <LineChart series={[{ label: "Sisa kapasitas", color: "var(--av-chart-1)", values: history.map((s) => s.battery) }]} labels={labels} height="100%" format={(v) => `${v.toFixed(0)}%`} fill />
          <LineChart series={[{ label: "Tegangan", color: "var(--av-chart-4)", values: history.map((s) => s.voltage) }]} labels={labels} height="100%" format={(v) => `${v.toFixed(1)} V`} />
          <LineChart series={[{ label: "Arus", color: "var(--av-chart-3)", values: history.map((s) => s.current) }]} labels={labels} height="100%" format={(v) => `${v.toFixed(1)} A`} />
        </div>
      </section>

      <section className="av-card bt-recent" aria-labelledby="bt-recent-title">
        <CardHead id="bt-recent-title" title="Riwayat ringkas" sub="terbaru dulu" />
        <PagedTable
          size={6}
          noun="sampel"
          empty="Belum ada sampel. Tabel terisi saat telemetri masuk."
          head={["Waktu", "Sisa", "Tegangan", "Arus"]}
          rows={history.map((s, i) => [
            labels[i],
            s.battery === null ? "-" : `${fmtNumber(s.battery, 0)}%`,
            s.voltage === null ? "-" : `${fmtNumber(s.voltage, 1)} V`,
            s.current === null ? "-" : `${fmtNumber(s.current, 1)} A`,
          ])}
        />
      </section>
    </div>
  );
}
