import { useMemo } from "react";
import { Card } from "../../components/ui/Card";
import { BatteryGauge } from "../../components/telemetry/BatteryGauge";
import { LineChart } from "../../components/charts/LineChart";
import { DetailEmpty, DetailMetrics } from "../../components/detail/DetailPrimitives";
import { StatusIndicator } from "../../components/av/StatusIndicator";
import { useDroneStore } from "../../store/droneStore";
import { fmtMinutes, fmtNumber, fmtPercent } from "../../utils/format";

export function BatteryDetailPage() {
  const status = useDroneStore((state) => state.status);
  const history = useDroneStore((state) => state.history);
  const battery = status?.battery ?? null;

  const labels = useMemo(() => history.map((sample) => new Date(sample.time).toLocaleTimeString("id-ID", { hour12: false })), [history]);
  const recent = useMemo(() => history.slice(-20).reverse(), [history]);

  return (
    <div className="av-detail__grid">
      <Card title="Baterai saat ini" meta="MQTT /status" className="av-panel--wide">
        {!battery ? (
          <DetailEmpty>Menunggu data baterai.</DetailEmpty>
        ) : (
          <div className="av-detail__power">
            <BatteryGauge percent={battery.remaining_percent} />
            <DetailMetrics
              items={[
                { label: "Sisa kapasitas", value: fmtPercent(battery.remaining_percent) },
                { label: "Sisa mAh", value: Math.round(battery.remaining_mah) },
                { label: "Terpakai", value: Math.round(battery.used_mah) },
                { label: "Kapasitas", value: Math.round(battery.capacity_mah), sub: "Diisi manual" },
                { label: "Arus rata-rata", value: `${fmtNumber(battery.avg_current)} A` },
                { label: "Estimasi tersisa", value: fmtMinutes(battery.estimated_minutes_left), sub: "Estimasi backend" },
                { label: "Tegangan", value: `${fmtNumber(status?.voltage ?? null, 1)} V`, sub: "Terukur" },
                { label: "Arus", value: `${fmtNumber(status?.current ?? null)} A`, sub: "Terukur" },
              ]}
            />
            {battery.low ? <StatusIndicator tone="danger" label="Baterai memasuki kondisi low." /> : null}
          </div>
        )}
        <p className="av-caption">Jumlah sel, batas aman minimum, dan tegangan per sel belum dikirim backend.</p>
      </Card>

      <Card title="Riwayat daya" meta="Sampel telemetri browser" className="av-panel--wide">
        <div className="av-detail__charts">
          <LineChart series={[{ label: "Baterai", color: "var(--av-chart-1)", values: history.map((sample) => sample.battery) }]} labels={labels} height={160} format={(value) => `${value.toFixed(0)}%`} />
          <LineChart series={[{ label: "Tegangan", color: "var(--av-chart-4)", values: history.map((sample) => sample.voltage) }]} labels={labels} height={160} format={(value) => `${value.toFixed(1)} V`} />
          <LineChart series={[{ label: "Arus", color: "var(--av-chart-3)", values: history.map((sample) => sample.current) }]} labels={labels} height={160} format={(value) => `${value.toFixed(1)} A`} />
        </div>
      </Card>

      <Card title="Sampel terbaru" meta={`${history.length} sampel tersimpan`} className="av-panel--wide">
        {recent.length === 0 ? (
          <DetailEmpty>Belum ada sampel telemetri.</DetailEmpty>
        ) : (
          <div className="av-tablewrap__scroll">
            <table className="av-table">
              <thead>
                <tr>
                  <th scope="col">Waktu</th>
                  <th scope="col">Baterai</th>
                  <th scope="col">Tegangan</th>
                  <th scope="col">Arus</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((sample) => (
                  <tr key={sample.time}>
                    <td className="av-num">{new Date(sample.time).toLocaleTimeString("id-ID", { hour12: false })}</td>
                    <td className="av-num">{fmtPercent(sample.battery)}</td>
                    <td className="av-num">{fmtNumber(sample.voltage, 1)} V</td>
                    <td className="av-num">{fmtNumber(sample.current)} A</td>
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
