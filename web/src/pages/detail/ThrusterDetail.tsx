import { Card } from "../../components/ui/Card";
import { DetailBar, DetailEmpty, DetailMetrics } from "../../components/detail/DetailPrimitives";
import { useDroneStore } from "../../store/droneStore";
import { MOTOR_TEST_MAX_PERCENT } from "../../utils/constants";
import { fmtNumber } from "../../utils/format";

export function ThrusterDetailPage() {
  const status = useDroneStore((state) => state.status);
  const motors = status?.motors ?? [];
  // Tanpa telemetri, izin tes tidak diketahui; sebelumnya tampil "DIIZINKAN" saat offline.
  const testPermission = !status ? "TIDAK DIKETAHUI" : status.armed ? "DITOLAK" : "DIIZINKAN";

  return (
    <div className="av-detail__grid">
      <Card title="Status pengaman" meta="MQTT /status">
        <DetailMetrics
          className="grid-2"
          items={[
            { label: "Drone", value: status ? (status.connected ? "TERHUBUNG" : "TERPUTUS") : "-" },
            { label: "Armed", value: status ? (status.armed ? "YA" : "TIDAK") : "-" },
            { label: "Tes motor", value: testPermission, sub: `Batas uji ${MOTOR_TEST_MAX_PERCENT}%` },
            { label: "Mode", value: status?.mode ?? "-" },
          ]}
        />
      </Card>

      <Card title="Output motor" meta={`${motors.length} motor terdeteksi`}>
        {motors.length === 0 ? (
          <DetailEmpty>Belum ada data motor dari Mission Planner.</DetailEmpty>
        ) : (
          <ul className="av-motorlist">
            {motors.map((motor) => (
              <li key={motor.id}>
                <b>M{motor.id}</b>
                <DetailBar value={motor.percent} tone={motor.percent > MOTOR_TEST_MAX_PERCENT ? "warn" : "ok"} />
                <span className="av-num">{fmtNumber(motor.percent, 0)}%</span>
                <span className="av-caption av-num">PWM {Math.round(motor.pwm)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Konfigurasi servo" meta="Belum tersedia dari endpoint">
        <p className="av-caption">Backend belum mengirim channel servo, rentang PWM, thrust dan durasi bawaan, atau target terakhir.</p>
      </Card>

      <Card title="Riwayat perintah tes" meta="Tidak disimpan di backend">
        <p className="av-caption">Backend belum menyimpan riwayat perintah thruster test.</p>
      </Card>
    </div>
  );
}
