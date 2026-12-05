import { useState } from "react";
import { useLive } from "../app/live";
import { Banner, Panel } from "../components/ui/kit";

export default function VideoPage() {
  const { conn } = useLive();
  const [key, setKey] = useState(0);
  const [broken, setBroken] = useState(false);
  const [on, setOn] = useState(true);
  const base = conn.apiUrl.trim().replace(/\/$/, "");

  return (
    <div className="stack">
      {conn.demo && <Banner tone="info">Mode demo tidak punya kamera. Matikan mode demo di halaman Sistem untuk melihat tayangan asli.</Banner>}
      <Panel
        title="Tayangan langsung"
        hue="camera"
        tag={
          <span className="btn-row">
            <button type="button" className="btn" onClick={() => setOn((v) => !v)}>
              {on ? "Hentikan" : "Mulai"}
            </button>
            <button type="button" className="btn" onClick={() => { setBroken(false); setOn(true); setKey((k) => k + 1); }}>
              Muat ulang
            </button>
          </span>
        }
      >
        <div className="video-box">
          {!on ? (
            <p>Tayangan dihentikan. Koneksi ke kamera ditutup.</p>
          ) : conn.demo || !base ? (
            <p>Tidak ada sumber video.</p>
          ) : broken ? (
            <div style={{ padding: 24 }}>
              <p style={{ fontWeight: 650 }}>Kamera tidak tersedia</p>
              <p style={{ opacity: 0.8, marginTop: 6, maxWidth: "44ch" }}>
                Backend menjawab 503 kalau kamera tidak ditemukan. Pastikan kamera terpasang dan tidak dipakai program lain (kamera hanya bisa dibuka satu proses), lalu tekan Muat ulang.
              </p>
            </div>
          ) : (
            <img key={key} src={`${base}/video?t=${key}`} alt="Tayangan kamera drone" onError={() => setBroken(true)} />
          )}
        </div>
        <p className="note" style={{ marginTop: 10 }}>
          Format MJPEG dari <code>{base || "backend"}/video</code>. Hentikan tayangan kalau tidak dipakai, supaya jaringan drone tidak terbebani.
        </p>
      </Panel>
    </div>
  );
}
