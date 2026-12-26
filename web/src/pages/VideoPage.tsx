import { useCallback, useEffect, useRef, useState } from "react";
import { CameraMarker } from "../components/video/CameraMarker";
import { MarkerToggle } from "../components/video/MarkerToggle";
import { LiveVideo, type StreamState } from "../components/video/LiveVideo";
import { CardHead } from "../components/av/CardHead";
import { Insight } from "../components/av/Insight";
import { MetricGrid, StatusList } from "../components/av/MetricGrid";
import type { Tone } from "../components/av/StatusIndicator";
import { useLinkSnapshot } from "../components/layout/LinkStatus";
import { armState } from "../components/layout/linkHealth";
import { useBackendUrl } from "../hooks/useBackendUrl";
import { useDroneStore } from "../store/droneStore";
import { GPS_FIX_NAMES } from "../utils/constants";
import { fmtNumber } from "../utils/format";
import { compassFromDeg } from "../utils/weather";
import { interpretBattery, interpretGps } from "../utils/interpret";
import "../styles/pages/video.css";

const STREAM: Record<StreamState, { tone: Tone; label: string }> = {
  connecting: { tone: "info", label: "Menyambungkan" },
  live: { tone: "ok", label: "Menerima gambar" },
  failed: { tone: "danger", label: "Stream gagal dibuka" },
  simulated: { tone: "warn", label: "Feed simulasi" },
};

export function VideoPage() {
  const { apiUrl } = useBackendUrl();
  const status = useDroneStore((s) => s.status);
  const snapshot = useLinkSnapshot();
  const [stream, setStream] = useState<StreamState>("connecting");
  const [overlay, setOverlay] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [marker, setMarker] = useState(() => localStorage.getItem("camera-marker") !== "off");
  useEffect(() => localStorage.setItem("camera-marker", marker ? "on" : "off"), [marker]);
  const stageRef = useRef<HTMLElement>(null);
  const onStreamState = useCallback((next: StreamState) => setStream(next), []);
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
    <div className="av-page vp">
      <header className="av-pagehead">
        <div className="av-pagehead__title">
          <h1 className="av-heading">Kamera</h1>
        </div>
        <div className="av-pagehead__actions" role="toolbar" aria-label="Kontrol kamera">
          <button type="button" className="av-btn av-btn--ghost av-btn--sm" aria-pressed={overlay} onClick={() => setOverlay((value) => !value)}>
            Overlay telemetri
          </button>
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={toggleFullscreen}>
            {fullscreen ? "Keluar layar penuh" : "Layar penuh"}
          </button>
        </div>
      </header>

      <section className="vp-stage" ref={stageRef} aria-label="Pratinjau kamera">
        <LiveVideo onStateChange={onStreamState} />
        {marker ? <CameraMarker /> : null}

        {overlay && (stream === "live" || stream === "simulated") ? (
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

      <div className="vp-rail">
        <section className="av-card" aria-labelledby="vp-status-title">
          <CardHead id="vp-status-title" title="Status kamera" />
          <StatusList
            rows={[
              { label: "Stream", value: STREAM[stream].label, tone: STREAM[stream].tone, title: `${apiUrl.replace(/\/$/, "")}/video` },
              { label: "Arm", value: arm.label, tone: arm.tone },
              { label: "Format", value: stream === "simulated" ? "Gambar buatan" : "MJPEG" },
            ]}
          />
        </section>

        <section className="av-card" aria-labelledby="vp-telemetry-title">
          <CardHead id="vp-telemetry-title" title="Telemetri" sub="nilai yang sama dengan overlay video" />
          <MetricGrid
            columns={2}
            items={[
              { label: "Mode", value: status?.mode },
              { label: "Ketinggian", value: status?.alt, unit: "m" },
              { label: "Kecepatan", value: status?.speed, unit: "m/s" },
              { label: "Heading", value: status?.yaw == null ? null : `${fmtNumber(status.yaw, 0)}°`, unit: compassFromDeg(status?.yaw) ?? undefined },
              { label: "GPS", value: fix === null ? null : GPS_FIX_NAMES[fix] ?? `fix ${fix}`, sub: status?.satellites != null ? `${Math.round(status.satellites)} satelit` : undefined },
              { label: "Baterai", value: battery, unit: "%", digits: 0 },
            ]}
          />
        <Insight insight={interpretBattery(status?.battery)} compact />
        <Insight insight={interpretGps(fix, status?.satellites)} compact />
        </section>

        <MarkerToggle on={marker} onChange={setMarker} />
      </div>
    </div>
  );
}
