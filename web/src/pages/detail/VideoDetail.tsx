import { Card } from "../../components/ui/Card";
import { LiveVideo } from "../../components/video/LiveVideo";
import { DetailMetrics } from "../../components/detail/DetailPrimitives";
import { useBackendUrl } from "../../hooks/useBackendUrl";
import { useDroneStore } from "../../store/droneStore";
import { fmtCoord } from "../../utils/format";

export function VideoDetailPage() {
  const { apiUrl } = useBackendUrl();
  const status = useDroneStore((state) => state.status);

  return (
    <div className="av-detail__grid">
      <Card title="Pratinjau langsung" meta="MJPEG /video" className="av-panel--wide">
        <div className="av-detail__video">
          <LiveVideo />
        </div>
      </Card>

      <Card title="Koneksi kamera" meta="Backend endpoint">
        <DetailMetrics
          className="grid-2"
          items={[
            { label: "Endpoint", value: `${apiUrl.replace(/\/$/, "")}/video` },
            { label: "Drone", value: status ? (status.connected ? "TERHUBUNG" : "TERPUTUS") : "-" },
            { label: "Mode", value: status?.mode ?? "-" },
            { label: "Posisi", value: fmtCoord(status?.lat ?? null, status?.lon ?? null) },
          ]}
        />
      </Card>

      <Card title="Metadata kamera" meta="Belum tersedia dari endpoint">
        <DetailMetrics className="grid-2" items={[{ label: "Format", value: "MJPEG" }]} />
        <p className="av-caption">Nama kamera, resolusi, frame rate, exposure, zoom, dan fokus belum dikirim backend.</p>
      </Card>
    </div>
  );
}
