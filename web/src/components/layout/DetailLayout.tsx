import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ConnectionStatus } from "./ConnectionStatus";
import { MissionPlannerGroups } from "../detail/MissionPlannerGroups";
import { useStatusSnapshot } from "../../hooks/useStatusSnapshot";
import { useDroneStore } from "../../store/droneStore";
import { GPS_FIX_NAMES } from "../../utils/constants";
import { fmtClock, fmtNumber } from "../../utils/format";
import logo from "../../assets/icons/Logo.png";
import "../../styles/pages/detail.css";

interface DetailHeaderConfig {
  eyebrow: string;
  title: string;
  description: string;
  source: string;
  main?: { label: string; to: string };
  related?: { label: string; to: string };
  exports?: boolean;
}

export const DETAIL_HEADERS: Record<string, DetailHeaderConfig> = {
  "/detail/status": {
    eyebrow: "Telemetri langsung",
    title: "Status lengkap",
    description: "Posisi, navigasi, daya, dan kesehatan perangkat secara real-time.",
    source: "MQTT status · Mission Planner",
    main: { label: "Kembali ke Dashboard", to: "/dashboard" },
    related: { label: "Detail peta", to: "/detail/peta" },
  },
  "/detail/peta": {
    eyebrow: "Operasi geospasial",
    title: "Peta lengkap",
    description: "Posisi drone, jejak rute, titik drop, dan ekspor laporan penerbangan.",
    source: "GET /drops · MQTT · telemetri browser",
    main: { label: "Kembali ke Peta", to: "/map" },
    related: { label: "Detail status", to: "/detail/status" },
    exports: true,
  },
  "/detail/drop": {
    eyebrow: "Operasi payload",
    title: "Drop benih",
    description: "Kesiapan drop, titik penebaran, dan konfigurasi servo aktif.",
    source: "GET /drops · MQTT status · MQTT drop_event",
    main: { label: "Kembali ke Drop benih", to: "/drop" },
    related: { label: "Detail peta", to: "/detail/peta" },
  },
  "/detail/thruster": {
    eyebrow: "Pemeliharaan aktuator",
    title: "Tes thruster dan motor",
    description: "Pengujian motor dengan pengaman disarmed dan batas daya.",
    source: "MQTT status · Mission Planner servo",
    main: { label: "Kembali ke Tes thruster", to: "/thruster" },
    related: { label: "Detail status", to: "/detail/status" },
  },
  "/detail/baterai": {
    eyebrow: "Kesehatan armada",
    title: "Baterai dan daya",
    description: "Kapasitas, tegangan, arus, dan estimasi waktu operasi tersisa.",
    source: "MQTT status · telemetri browser",
    main: { label: "Kembali ke Baterai", to: "/battery" },
    related: { label: "Detail status", to: "/detail/status" },
  },
  "/detail/benih": {
    eyebrow: "Inventaris payload",
    title: "Benih",
    description: "Sisa stok, komposisi benih, dan riwayat pemakaian.",
    source: "MQTT status · telemetri browser",
    main: { label: "Kembali ke Benih", to: "/seed" },
    related: { label: "Detail status", to: "/detail/status" },
  },
  "/detail/video": {
    eyebrow: "Operasi visual",
    title: "Kamera",
    description: "Pratinjau langsung dari stream kamera dan metadata perangkat.",
    source: "GET /video · MQTT status",
    main: { label: "Kembali ke Kamera", to: "/video" },
    related: { label: "Detail status", to: "/detail/status" },
  },
  "/detail/cuaca": {
    eyebrow: "Kondisi lingkungan",
    title: "Cuaca",
    description: "Prakiraan BMKG dan penilaian risiko untuk penerbangan.",
    source: "BMKG · MQTT status",
    main: { label: "Kembali ke Cuaca", to: "/weather" },
    related: { label: "Detail peta", to: "/detail/peta" },
  },
  "/detail/penerbangan": {
    eyebrow: "Analitik penerbangan",
    title: "Riwayat penerbangan",
    description: "Sesi terbang, jarak tempuh, durasi, dan profil ketinggian.",
    source: "localStorage browser",
    main: { label: "Kembali ke Riwayat", to: "/flights" },
    related: { label: "Detail peta", to: "/detail/peta" },
  },
};

const DEFAULT_HEADER: DetailHeaderConfig = {
  eyebrow: "Operasional drone",
  title: "Detail",
  description: "Ringkasan langsung perangkat dan misi drone.",
  source: "MQTT status",
  main: { label: "Kembali ke Dashboard", to: "/dashboard" },
};

export function DetailLayout() {
  useStatusSnapshot();
  const location = useLocation();
  const status = useDroneStore((state) => state.status);
  const lastStatusAt = useDroneStore((state) => state.lastStatusAt);
  const historyCount = useDroneStore((state) => state.history.length);
  const dropCount = useDroneStore((state) => state.drops.length);
  const canExport = historyCount > 0 || dropCount > 0;
  const shellRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const config = DETAIL_HEADERS[location.pathname] ?? DEFAULT_HEADER;

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    await shellRef.current?.requestFullscreen();
  };

  const fixLabel = status?.gps_fix == null ? "-" : GPS_FIX_NAMES[status.gps_fix] ?? "-";

  return (
    <div className="av-app av-detail" ref={shellRef}>
      <a className="av-skip" href="#av-detail-main">
        Lewati ke konten
      </a>
      <header className="av-detail__head">
        <div className="av-detail__bar">
          <Link to="/dashboard" className="av-brand" aria-label="Astra Versa, ke Overview">
            <img src={logo} alt="" width={28} height={28} />
            <span className="av-brand__name">Astra Versa</span>
          </Link>
          <span className="av-caption">Ground station · mode detail</span>
          <span className="av-detail__clock av-caption av-num">Diperbarui {lastStatusAt ? fmtClock(lastStatusAt / 1000) : "--:--:--"}</span>
          <ConnectionStatus />
        </div>

        <div className="av-detail__main">
          <div className="av-detail__title">
            <nav className="av-detail__crumbs av-caption" aria-label="Breadcrumb">
              <Link to="/dashboard">Dashboard</Link>
              <span aria-hidden>/</span>
              <span>Detail</span>
              <span aria-hidden>/</span>
              <span aria-current="page">{config.title}</span>
            </nav>
            <span className="av-label">{config.eyebrow}</span>
            <h1 className="av-heading">{config.title}</h1>
            <p className="av-caption">{config.description}</p>
          </div>
          <div className="av-detail__actions">
            {config.main ? (
              <Link className="av-btn av-btn--ghost av-btn--sm" to={config.main.to}>
                {config.main.label}
              </Link>
            ) : null}
            {config.related ? (
              <Link className="av-btn av-btn--ghost av-btn--sm" to={config.related.to}>
                {config.related.label}
              </Link>
            ) : null}
            <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => void toggleFullscreen()}>
              {fullscreen ? "Keluar layar penuh" : "Layar penuh"}
            </button>
            {config.exports ? (
              <>
                <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => window.dispatchEvent(new Event("dcc-export-pdf"))} disabled={!canExport}>
                  Ekspor PDF
                </button>
                <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => window.dispatchEvent(new Event("dcc-export-excel"))} disabled={!canExport}>
                  Ekspor Excel
                </button>
              </>
            ) : null}
          </div>
        </div>

        <dl className="av-detail__stats" aria-label="Ringkasan detail">
          <div>
            <dt>Mode</dt>
            <dd>{status?.mode ?? "-"}</dd>
          </div>
          <div>
            <dt>Baterai</dt>
            <dd className="av-num">{status?.battery ? `${fmtNumber(status.battery.remaining_percent, 0)}%` : "-"}</dd>
          </div>
          <div>
            <dt>GPS</dt>
            <dd>{fixLabel}</dd>
          </div>
          <div>
            <dt>Sampel</dt>
            <dd className="av-num">{historyCount}</dd>
          </div>
          <div>
            <dt>Drop</dt>
            <dd className="av-num">{dropCount}</dd>
          </div>
          <div className="av-detail__source">
            <dt>Sumber</dt>
            <dd>{config.source}</dd>
          </div>
        </dl>
      </header>
      <main id="av-detail-main" className="av-detail__body" tabIndex={-1}>
        <Outlet />
        <MissionPlannerGroups />
      </main>
    </div>
  );
}
