import { useDroneStore } from "../../store/droneStore";
import { fmtClock } from "../../utils/format";

/**
 * Pengganti kamera saat mode simulasi (padanan DummyVideoPreview di Mobile). Cakrawala mengikuti
 * pitch dan roll telemetri simulasi; /video tidak pernah dibuka dan gambarnya sengaja bukan foto.
 */
export function DummyFeed() {
  const status = useDroneStore((s) => s.status);
  const lastStatusAt = useDroneStore((s) => s.lastStatusAt);
  return (
    <div className="av-video av-dummyfeed" data-state="simulated">
      <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Feed kamera simulasi, bukan gambar kamera">
        <g className="av-dummyfeed__world" style={{ transform: `rotate(${-(status?.roll ?? 0)}deg) translateY(${(status?.pitch ?? 0) * 12}px)` }}>
          <rect x="-400" y="360" width="2080" height="900" className="av-dummyfeed__ground" />
          {[430, 520, 640, 800].map((y) => (
            <line key={y} x1="-400" x2="1680" y1={y} y2={y} />
          ))}
          {[-900, -540, -260, 0, 260, 540, 900].map((x) => (
            <line key={x} x1={640 + x * 0.2} y1="360" x2={640 + x * 2.4} y2="1260" />
          ))}
          <line x1="-400" x2="1680" y1="360" y2="360" className="av-dummyfeed__horizon" />
        </g>
        <path d="M600 360h26M654 360h26M640 320v26M640 374v26" className="av-dummyfeed__cross" />
      </svg>
      <p className="av-dummyfeed__tag">
        SIMULASI, BUKAN KAMERA <span className="av-num">{lastStatusAt ? fmtClock(lastStatusAt / 1000) : ""}</span>
      </p>
    </div>
  );
}
