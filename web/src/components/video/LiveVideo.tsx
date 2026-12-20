import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useBackendUrl } from "../../hooks/useBackendUrl";
import { useSettingsStore } from "../../store/settingsStore";
import { DummyFeed } from "./DummyFeed";

export type StreamState = "connecting" | "live" | "failed" | "simulated";

/** Kamera sesuai mode sistem: stream backend, atau feed simulasi tanpa membuka /video. */
export function LiveVideo({ onStateChange }: { onStateChange?: (state: StreamState) => void }) {
  const dummyMode = useSettingsStore((s) => s.dummyMode);
  useEffect(() => {
    if (dummyMode) onStateChange?.("simulated");
  }, [dummyMode, onStateChange]);
  return dummyMode ? <DummyFeed /> : <CameraStream onStateChange={onStateChange} />;
}

/**
 * Stream MJPEG dari GET {API}/video. "live" hanya setelah frame pertama benar-benar
 * diterima (naturalWidth > 0); event load pada multipart MJPEG tidak konsisten antar browser.
 */
function CameraStream({ onStateChange }: { onStateChange?: (state: StreamState) => void }) {
  const url = useBackendUrl();
  const [state, setState] = useState<StreamState>("connecting");
  const [attempt, setAttempt] = useState(0);
  const imgRef = useRef<HTMLImageElement>(null);
  const endpoint = `${url.apiUrl.replace(/\/$/, "")}/video`;
  const videoSrc = `${endpoint}${attempt ? `?retry=${attempt}` : ""}`;

  useEffect(() => {
    onStateChange?.(state);
  }, [state, onStateChange]);

  useEffect(() => {
    if (state !== "connecting") return;
    const timer = window.setInterval(() => {
      if ((imgRef.current?.naturalWidth ?? 0) > 0) setState("live");
    }, 500);
    return () => window.clearInterval(timer);
  }, [state, attempt]);

  const retry = () => {
    setState("connecting");
    setAttempt((n) => n + 1);
  };

  return (
    <div className="av-video" data-state={state}>
      {state !== "failed" ? (
        <img
          ref={imgRef}
          src={videoSrc}
          alt="Pratinjau kamera"
          width={1280}
          height={720}
          onLoad={() => setState("live")}
          onError={() => setState("failed")}
        />
      ) : null}

      {state === "connecting" ? (
        <p className="av-video__msg" role="status">
          Menyambungkan ke stream kamera
        </p>
      ) : null}

      {state === "failed" ? (
        <div className="av-video__empty" role="status">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 10l5-3v10l-5-3M3 3l18 18M10.5 6H13a2 2 0 0 1 2 2v2.5M15 15.5V16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2" />
          </svg>
          <p className="av-video__title">Kamera tidak mengirim gambar</p>
          <p className="av-video__text">
            Stream MJPEG dari <code>{endpoint}</code> tidak dapat dibuka. Pastikan kamera terpasang di Raspberry Pi, layanan video backend berjalan, dan alamat API di Pengaturan benar.
          </p>
          <div className="av-video__actions">
            <button type="button" className="av-btn av-btn--primary av-btn--sm" onClick={retry}>
              Coba lagi
            </button>
            <Link className="av-btn av-btn--secondary av-btn--sm" to="/settings">
              Buka Pengaturan
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
