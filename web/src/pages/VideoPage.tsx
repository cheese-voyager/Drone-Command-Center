import { useCallback, useEffect, useRef, useState } from "react";
import { LiveVideo, type StreamState } from "../components/video/LiveVideo";
import { DetailLink } from "../components/detail/DetailLink";
import { Readout } from "../components/av/Readout";
import { StatusIndicator, type Tone } from "../components/av/StatusIndicator";
import { useLinkSnapshot } from "../components/layout/LinkStatus";
import { armState, linkRows } from "../components/layout/linkHealth";
import { useBackendUrl } from "../hooks/useBackendUrl";
import { useDroneStore } from "../store/droneStore";
import { GPS_FIX_NAMES } from "../utils/constants";
import { fmtNumber } from "../utils/format";
import { compassFromDeg } from "../utils/weather";
import "../styles/pages/video.css";

const STREAM: Record<StreamState, { tone: Tone; label: string }> = {
  connecting: { tone: "info", label: "Menyambungkan" },
  live: { tone: "ok", label: "Menerima gambar" },
  failed: { tone: "danger", label: "Stream gagal dibuka" },
};

export function VideoPage() {
  const { apiUrl } = useBackendUrl();
  const status = useDroneStore((s) => s.status);
  const snapshot = useLinkSnapshot();
  const [stream, setStream] = useState<StreamState>("connecting");
  const [overlay, setOverlay] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const stageRef = useRef<HTMLElement>(null);
  const onStreamState = useCallback((next: StreamState) => setStream(next), []);
  const backend = linkRows(snapshot, Date.now()).find((row) => row.key === "backend")!;
  const arm = armState(snapshot);
  const fix = status?.gps_fix ?? null;
  const battery = status?.battery?.remaining_percent;

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      const exit = document.exitFullscreen();
      if (exit) void exit.catch(() => undefined);
      return;
    }
    const request = stageRef.current?.requestFullscreen?.();
    if (request) void request.catch(() => undefined);
  };

  return (
    <div className="vp">
      <section className="vp-stage" ref={stageRef} aria-label="Pratinjau kamera">
        <LiveVideo onStateChange={onStreamState} />

        {overlay && stream === "live" ? (
          <dl className="vp-hud" aria-label="Telemetri di atas video">
            <div>
              <dt>ALT</dt>
              <dd>{status?.alt != null ? `${fmtNumber(status.alt)} m` : "-"}</dd>
            </div>
            <div>
              <dt>SPD</dt>
              <dd>{status?.speed != null ? `${fmtNumber(status.speed)} m/s` : "-"}</dd>
            </div>
            <div>
              <dt>HDG</dt>
              <dd>{status?.yaw != null ? `${fmtNumber(status.yaw, 0)}°` : "-"}</dd>
            </div>
            <div>
              <dt>BAT</dt>
              <dd>{battery != null ? `${Math.round(battery)}%` : "-"}</dd>
            </div>
          </dl>
        ) : null}
      </section>

      <div className="vp-bar" role="toolbar" aria-label="Kontrol kamera">
        <span className="av-caption av-num vp-bar__endpoint">{`${apiUrl.replace(/\/$/, "")}/video`}</span>
        <button type="button" className="av-btn av-btn--ghost av-btn--sm" aria-pressed={overlay} onClick={() => setOverlay((value) => !value)}>
          Overlay telemetri
        </button>
        <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={toggleFullscreen}>
          {fullscreen ? "Keluar layar penuh" : "Layar penuh"}
        </button>
      </div>

      <aside className="vp-rail" aria-labelledby="vp-title">
        <header className="vp-rail__head">
          <h1 id="vp-title" className="av-title">
            Kamera
          </h1>
          <DetailLink to="/detail/video" label="Buka detail kamera" />
        </header>

        <dl className="vp-links">
          <div>
            <dt>Stream</dt>
            <dd>
              <StatusIndicator tone={STREAM[stream].tone} label={STREAM[stream].label} />
            </dd>
          </div>
          <div>
            <dt>Backend</dt>
            <dd>
              <StatusIndicator tone={backend.tone} label={backend.value} />
            </dd>
          </div>
          <div>
            <dt>Arm</dt>
            <dd>
              <StatusIndicator tone={arm.tone} label={arm.label} />
            </dd>
          </div>
          <div>
            <dt>Format</dt>
            <dd>MJPEG</dd>
          </div>
        </dl>

        <div className="vp-readouts">
          <Readout label="Mode" value={status ? status.mode ?? "-" : null} />
          <Readout label="Ketinggian" value={status?.alt} unit="m" />
          <Readout label="Kecepatan" value={status?.speed} unit="m/s" />
          <Readout label="Heading" value={status?.yaw} unit="°" digits={0} sub={compassFromDeg(status?.yaw) ?? undefined} />
          <Readout label="GPS" value={fix === null ? null : GPS_FIX_NAMES[fix] ?? `fix ${fix}`} sub={status?.satellites != null ? `${Math.round(status.satellites)} satelit` : undefined} />
          <Readout label="Baterai" value={battery} unit="%" digits={0} />
        </div>
      </aside>
    </div>
  );
}
