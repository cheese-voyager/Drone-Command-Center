import { lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { useLive } from "../app/live";
import { num } from "../lib/format";

// three.js dimuat terpisah supaya halaman lain tetap ringan
const Drone3D = lazy(() => import("../three/Drone3D"));

export default function DashboardPage() {
  const nav = useNavigate();
  const { status, stale, error, connecting, conn } = useLive();
  const noData = !status;

  return (
    <div className="stage">
      <div className="stage-grid" />
      <Suspense fallback={<p className="note" style={{ padding: 24 }}>Menyiapkan model 3D…</p>}>
        <Drone3D status={status} interactive labels onNavigate={(to) => nav(to)} />
      </Suspense>

      <div className="hud">
        {noData && (
          <div className="panel">
            <p style={{ fontWeight: 650 }}>
              {connecting ? "Menyambung ke backend…" : error ? "Belum ada data dari drone" : "Menunggu status pertama…"}
            </p>
            <p className="note" style={{ marginTop: 4 }}>
              {error ?? "Drone tetap bisa diputar dan diklik. Angkanya terisi begitu data masuk."}
            </p>
            <p className="note" style={{ marginTop: 8 }}>
              Alamat backend: {conn.apiUrl}. Ubah di halaman Sistem, atau nyalakan mode demo untuk mencoba tampilan.
            </p>
          </div>
        )}
        {status && (
          <div className="panel" style={stale ? { opacity: 0.7 } : undefined}>
            <div className="hud-row">
              <span>Ketinggian</span>
              <b>{num(status.alt, 1, "m")}</b>
            </div>
            <div className="hud-row">
              <span>Kecepatan</span>
              <b>{num(status.speed, 1, "m/s")}</b>
            </div>
            <div className="hud-row">
              <span>Arah (yaw)</span>
              <b>{num(status.yaw, 0, "°")}</b>
            </div>
            <div className="hud-row">
              <span>Sisa terbang</span>
              <b>{status.battery.estimated_minutes_left != null ? `${Math.round(status.battery.estimated_minutes_left)} menit` : "—"}</b>
            </div>
            {stale && <p className="note" style={{ marginTop: 6 }}>Data sudah lama tidak diperbarui</p>}
          </div>
        )}
      </div>
      <div className="hint-float">Putar dengan geser. Klik bagian drone atau labelnya untuk membuka halamannya.</div>
    </div>
  );
}
