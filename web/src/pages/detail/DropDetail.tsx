import { Card } from "../../components/ui/Card";
import { DropHistoryPanel } from "../../components/drop/DropHistoryPanel";
import { DetailBar, DetailMetrics } from "../../components/detail/DetailPrimitives";
import { useDroneStore } from "../../store/droneStore";
import { useDropHistory } from "../../hooks/useDropHistory";
import { fmtCoord, fmtDateTime, fmtNumber } from "../../utils/format";

export function DropDetailPage() {
  const status = useDroneStore((state) => state.status);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const drops = useDropHistory(lastDrop);
  const seed = status?.seed ?? null;

  return (
    <div className="av-detail__grid">
      <Card title="Kondisi drop" meta="MQTT /status">
        <DetailMetrics
          className="grid-2"
          items={[
            { label: "Total drop tersimpan", value: drops.length },
            { label: "Benih tersisa", value: seed ? seed.remaining : "-" },
            { label: "Benih sudah ditebar", value: seed ? seed.dropped : "-" },
            { label: "Drop terakhir", value: lastDrop ? fmtDateTime(lastDrop.time) : "-" },
          ]}
        />
        {seed ? <DetailBar value={seed.loaded > 0 ? (seed.remaining / seed.loaded) * 100 : 0} tone={seed.remaining === 0 ? "error" : ""} /> : null}
      </Card>

      <Card title="Konfigurasi drop aktif" meta="Belum tersedia dari endpoint">
        <p className="av-caption">
          Backend tidak menyediakan pembacaan konfigurasi drop. Thrust, durasi, channel servo, rentang PWM, dan benih per drop terlihat setelah pengaturan disimpan dari halaman Drop benih.
        </p>
      </Card>

      {lastDrop ? (
        <Card title="Drop event terakhir" meta="MQTT /drop_event" className="av-panel--wide">
          <DetailMetrics
            items={[
              { label: "Waktu", value: fmtDateTime(lastDrop.time) },
              { label: "Koordinat", value: fmtCoord(lastDrop.lat, lastDrop.lon) },
              { label: "Thrust", value: `${fmtNumber(lastDrop.thrust, 0)}%` },
              { label: "Durasi", value: `${fmtNumber(lastDrop.duration, 1)} s` },
            ]}
          />
        </Card>
      ) : null}

      {/* Panel riwayat sudah memuat tabel semua titik drop beserta ekspor; tabel kedua dihapus. */}
      <section className="av-panel av-panel--wide">
        <DropHistoryPanel drops={drops} />
      </section>
    </div>
  );
}
