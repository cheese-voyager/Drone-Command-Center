import { Link, useParams } from "react-router-dom";
import { Card } from "../components/ui/Card";
import { BatteryGauge } from "../components/telemetry/BatteryGauge";
import { DetailEmpty, DetailMetrics } from "../components/detail/DetailPrimitives";
import { LazyDroneViewer } from "../components/drone3d/LazyDroneViewer";
import { COMPONENT_LINKS, type ComponentId } from "../components/drone3d/hotspots";
import type { DroneViewMode } from "../components/drone3d";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { useDroneStore } from "../store/droneStore";
import { fmtAge } from "../components/layout/linkHealth";
import { fmtCoord, fmtInt, fmtMinutes, fmtNumber } from "../utils/format";
import { seedRatio } from "./overview/overviewText";
import { COMPONENT_CONTENT, COMPONENT_IDS } from "./component/componentContent";
import { NotFoundPage } from "./NotFoundPage";
import "../styles/pages/component.css";

const VIEW_FOR: Partial<Record<ComponentId, DroneViewMode>> = { benih: "seed", drop: "chamber", motor: "motors" };

function BatteryLive() {
  const status = useDroneStore((s) => s.status);
  const battery = status?.battery ?? null;
  if (!battery) return <DetailEmpty>Menunggu data baterai dari drone.</DetailEmpty>;
  return (
    <div className="cmp-live">
      <BatteryGauge percent={battery.remaining_percent} />
      <DetailMetrics
        className="grid-2"
        items={[
          { label: "Sisa kapasitas", value: `${fmtNumber(battery.remaining_mah, 0)} mAh` },
          { label: "Terpakai", value: `${fmtNumber(battery.used_mah, 0)} mAh` },
          { label: "Kapasitas", value: `${fmtNumber(battery.capacity_mah, 0)} mAh`, sub: "Diisi manual" },
          { label: "Tegangan", value: status?.voltage != null ? `${fmtNumber(status.voltage, 1)} V` : "-" },
          { label: "Arus", value: status?.current != null ? `${fmtNumber(status.current)} A` : "-" },
          { label: "Estimasi terbang", value: fmtMinutes(battery.estimated_minutes_left) },
        ]}
      />
      {battery.low ? <StatusIndicator tone="danger" label="Baterai low" /> : null}
    </div>
  );
}

function SeedLive() {
  const seed = useDroneStore((s) => s.status?.seed ?? null);
  if (!seed) return <DetailEmpty>Menunggu data benih dari drone.</DetailEmpty>;
  return (
    <DetailMetrics
      className="grid-3"
      items={[
        { label: "Dimuat", value: fmtInt(seed.loaded) },
        { label: "Ditebar", value: fmtInt(seed.dropped) },
        { label: "Tersisa", value: fmtInt(seed.remaining), sub: seedRatio(seed) === null ? undefined : `${fmtNumber((seedRatio(seed) ?? 0) * 100, 0)}% dari dimuat` },
      ]}
    />
  );
}

function DropLive() {
  const lastDrop = useDroneStore((s) => s.lastDrop);
  const remaining = useDroneStore((s) => s.status?.seed?.remaining ?? null);
  const lastStatusAt = useDroneStore((s) => s.lastStatusAt);
  return lastDrop ? (
    <DetailMetrics
      className="grid-2"
      items={[
        { label: "Drop terakhir", value: fmtAge(lastDrop.time * 1000, Date.now()) },
        { label: "Thrust", value: `${fmtNumber(lastDrop.thrust, 0)}%` },
        { label: "Durasi", value: `${fmtNumber(lastDrop.duration)} dtk` },
        { label: "Posisi", value: lastDrop.lat !== null && lastDrop.lon !== null ? fmtCoord(lastDrop.lat, lastDrop.lon) : "Tidak tercatat" },
        { label: "Benih tersisa", value: fmtInt(remaining), sub: lastStatusAt ? undefined : "Menunggu telemetri" },
      ]}
    />
  ) : (
    <DetailEmpty>Belum ada drop pada sesi ini.</DetailEmpty>
  );
}

function MotorLive() {
  const status = useDroneStore((s) => s.status);
  const motors = status?.motors ?? null;
  if (!status) return <DetailEmpty>Menunggu telemetri dari drone.</DetailEmpty>;
  return (
    <div className="cmp-live">
      <p>
        <StatusIndicator tone={status.armed ? "danger" : "ok"} label={status.armed ? "ARMED: tes motor tidak diizinkan" : "Disarmed"} />
      </p>
      {motors && motors.length > 0 ? (
        <DetailMetrics className="grid-2" items={motors.map((motor) => ({ label: `Motor ${motor.id}`, value: `${fmtNumber(motor.percent, 0)}%`, sub: `PWM ${fmtNumber(motor.pwm, 0)}` }))} />
      ) : (
        <DetailEmpty>Belum ada data motor.</DetailEmpty>
      )}
    </div>
  );
}

const LIVE: Record<ComponentId, () => JSX.Element> = { baterai: BatteryLive, benih: SeedLive, drop: DropLive, motor: MotorLive };

/**
 * Halaman penjelasan satu komponen drone. Dibuka dari titik di model 3D Overview.
 * Teks dari componentContent.ts (diturunkan dari kode backend), angka dari telemetri langsung.
 */
export function ComponentPage() {
  const { id } = useParams();
  const status = useDroneStore((s) => s.status);
  const content = COMPONENT_IDS.find((item) => item === id) ? COMPONENT_CONTENT[id as ComponentId] : null;
  if (!content) return <NotFoundPage />;

  const Live = LIVE[content.id];
  const mode = VIEW_FOR[content.id];

  return (
    <div className="cmp">
      <header className="cmp-head">
        <nav className="av-caption cmp-crumbs" aria-label="Breadcrumb">
          <Link to="/dashboard">Overview</Link>
          <span aria-hidden>/</span>
          <span>Komponen</span>
          <span aria-hidden>/</span>
          <span aria-current="page">{content.title}</span>
        </nav>
        <p className="av-label">Komponen drone</p>
        <h1 className="av-heading">{content.title}</h1>
        <p className="cmp-lead">{content.lead}</p>
        <div className="cmp-actions">
          <Link className="av-btn av-btn--secondary av-btn--sm" to={content.dataTo.to}>
            {content.dataTo.label}
          </Link>
          <Link className="av-btn av-btn--ghost av-btn--sm" to={content.manageTo.to}>
            {content.manageTo.label}
          </Link>
        </div>
      </header>

      <div className="cmp-body">
        <aside className="cmp-side">
          {mode ? (
            <div className="cmp-view">
              <LazyDroneViewer
                mode={mode}
                seedFill={status ? seedRatio(status.seed) : null}
                attitude={null}
                armLabels={content.id === "motor" ? [0, 1, 2, 3].map((arm) => ({ arm, content: <span className="cmp-armtag">M{arm + 1}</span> })) : undefined}
              />
            </div>
          ) : null}
          <Card title="Data langsung" meta="Telemetri saat ini">
            <Live />
          </Card>
        </aside>

        <div className="cmp-text">
          <Card title="Cara kerja">
            <ol className="cmp-steps">
              {content.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </Card>

          <Card title="Batas dan aturan">
            <ul className="cmp-list">
              {content.limits.map((limit) => (
                <li key={limit}>{limit}</li>
              ))}
            </ul>
          </Card>

          <Card title="Endpoint terkait">
            <dl className="cmp-endpoints">
              {content.endpoints.map((endpoint) => (
                <div key={endpoint.name}>
                  <dt className="av-num">{endpoint.name}</dt>
                  <dd>{endpoint.note}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card title="Belum tersedia atau perlu diketahui">
            <ul className="cmp-list">
              {content.gaps.map((gap) => (
                <li key={gap}>{gap}</li>
              ))}
            </ul>
          </Card>

          <p className="av-caption cmp-sources">
            Sumber penjelasan:{" "}
            {content.sources.map((source, index) => (
              <span key={source}>
                {index > 0 ? ", " : ""}
                <code>{source}</code>
              </span>
            ))}
            .
          </p>
        </div>
      </div>

      <nav className="cmp-others" aria-label="Komponen lain">
        <span className="av-label">Komponen lain</span>
        {COMPONENT_LINKS.filter((part) => part.id !== content.id).map((part) => (
          <Link key={part.id} className="av-btn av-btn--secondary av-btn--sm" to={`/komponen/${part.id}`}>
            {part.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
