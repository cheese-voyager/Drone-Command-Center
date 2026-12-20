import { useMemo } from "react";
import { useDroneStore } from "../store/droneStore";
import { BatteryForm } from "../components/battery/BatteryForm";
import { LineChart } from "../components/charts/LineChart";
import { DetailLink } from "../components/detail/DetailLink";
import { Insight } from "../components/av/Insight";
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
    <div className="bt">
      <header className="bt-head">
        <div className="bt-head__title">
          <h1 className="av-heading">Baterai dan daya</h1>
        </div>
        <div className="bt-head__actions">
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportBatteryPdf(history, battery ?? undefined)} disabled={history.length === 0}>
            Ekspor PDF
          </button>
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportBatteryExcel(history, battery ?? undefined)} disabled={history.length === 0}>
            Ekspor Excel
          </button>
          <DetailLink to="/detail/baterai" label="Buka detail baterai dan daya" />
        </div>
      </header>

      {battery?.low ? (
        <p className="bt-alert" role="alert">
          <StatusIndicator tone="danger" label={`Baterai rendah: sisa ${fmtNumber(percent, 0)}%. Segera kembali dan mendarat.`} />
        </p>
      ) : null}

      <section className="bt-hero" data-tone={tone} aria-labelledby="bt-hero-title">
        <h2 id="bt-hero-title" className="av-label">
          Sisa
        </h2>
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
      <section className="bt-group bt-measured" aria-labelledby="bt-measured-title">
        <header className="bt-group__head">
          <h2 id="bt-measured-title" className="av-label">
            Terukur
          </h2>
          <span className="av-caption">sensor daya Pixhawk</span>
        </header>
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

      <section className="bt-group bt-computed" aria-labelledby="bt-computed-title">
        <header className="bt-group__head">
          <h2 id="bt-computed-title" className="av-label">
            Estimasi
          </h2>
          <span className="av-caption">backend</span>
        </header>
        <dl className="bt-pairs">
          <div>
            <dt>Terpakai</dt>
            <dd className="av-num">{battery ? `${fmtNumber(battery.used_mah, 0)} mAh` : "-"}</dd>
          </div>
          <div>
            <dt>Sisa</dt>
            <dd className="av-num">{battery ? `${fmtNumber(battery.remaining_mah, 0)} mAh` : "-"}</dd>
          </div>
          <div>
            <dt>Kapasitas (diisi manual)</dt>
            <dd className="av-num">{battery ? `${fmtNumber(battery.capacity_mah, 0)} mAh` : "-"}</dd>
          </div>
          <div>
            <dt>Arus rata-rata</dt>
            <dd className="av-num">{battery?.avg_current != null ? `${fmtNumber(battery.avg_current)} A` : "-"}</dd>
          </div>
        </dl>
      </section>
      </div>

      <section className="bt-form" aria-labelledby="bt-form-title">
        <h2 id="bt-form-title" className="av-label">
          Ganti baterai
        </h2>
        <BatteryForm />
      </section>

      <section className="bt-history" aria-labelledby="bt-history-title">
        <header className="bt-group__head">
          <h2 id="bt-history-title" className="av-label">
            Riwayat daya
          </h2>
          <span className="av-caption av-num">
            {history.length} sampel telemetri browser{span ? ` · ${span}` : ""}
          </span>
        </header>
        <div className="bt-charts">
          <LineChart series={[{ label: "Sisa kapasitas", color: "var(--av-chart-1)", values: history.map((s) => s.battery) }]} labels={labels} height={110} format={(v) => `${v.toFixed(0)}%`} fill />
          <LineChart series={[{ label: "Tegangan", color: "var(--av-chart-4)", values: history.map((s) => s.voltage) }]} labels={labels} height={110} format={(v) => `${v.toFixed(1)} V`} />
          <LineChart series={[{ label: "Arus", color: "var(--av-chart-3)", values: history.map((s) => s.current) }]} labels={labels} height={110} format={(v) => `${v.toFixed(1)} A`} />
        </div>
      </section>
    </div>
  );
}
