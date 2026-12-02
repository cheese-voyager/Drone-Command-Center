import { useMemo } from "react";
import { Card } from "../../components/ui/Card";
import { LineChart } from "../../components/charts/LineChart";
import { DetailBar, DetailEmpty, DetailMetrics } from "../../components/detail/DetailPrimitives";
import { useDroneStore } from "../../store/droneStore";
import { useDropHistory } from "../../hooks/useDropHistory";
import { fmtInt } from "../../utils/format";

export function SeedDetailPage() {
  const status = useDroneStore((state) => state.status);
  const history = useDroneStore((state) => state.history);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const drops = useDropHistory(lastDrop);
  const seed = status?.seed ?? null;

  const labels = useMemo(() => history.map((sample) => new Date(sample.time).toLocaleTimeString("id-ID", { hour12: false })), [history]);
  const recent = useMemo(() => history.slice(-20).reverse(), [history]);

  return (
    <div className="av-detail__grid">
      <Card title="Benih saat ini" meta="MQTT /status">
        {!seed ? (
          <DetailEmpty>Menunggu data benih.</DetailEmpty>
        ) : (
          <>
            <DetailMetrics
              className="grid-2"
              items={[
                { label: "Dimuat", value: fmtInt(seed.loaded) },
                { label: "Sudah ditebar", value: fmtInt(seed.dropped) },
                { label: "Tersisa", value: fmtInt(seed.remaining) },
                { label: "Drop tercatat", value: drops.length },
              ]}
            />
            <DetailBar value={seed.loaded > 0 ? (seed.remaining / seed.loaded) * 100 : 0} tone={seed.remaining === 0 ? "error" : "ok"} />
          </>
        )}
      </Card>

      <Card title="Konfigurasi benih" meta="Belum tersedia dari endpoint">
        <p className="av-caption">Benih per drop, jenis, dan ukuran benih belum dikirim backend. Kapasitas hopper mengikuti jumlah dimuat.</p>
      </Card>

      <Card title="Riwayat benih" meta="Sampel telemetri browser" className="av-panel--wide">
        <LineChart series={[{ label: "Sisa benih", color: "var(--av-chart-1)", values: history.map((sample) => sample.seed_remaining) }]} labels={labels} height={200} format={(value) => value.toFixed(0)} />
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
                  <th scope="col">Sisa benih</th>
                  <th scope="col">Mode</th>
                  <th scope="col">Ketinggian</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((sample) => (
                  <tr key={sample.time}>
                    <td className="av-num">{new Date(sample.time).toLocaleTimeString("id-ID", { hour12: false })}</td>
                    <td className="av-num">{fmtInt(sample.seed_remaining)}</td>
                    <td>{sample.mode ?? "-"}</td>
                    <td className="av-num">{sample.alt === null ? "-" : `${sample.alt.toFixed(1)} m`}</td>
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
