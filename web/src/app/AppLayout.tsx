import { NavLink, Outlet, useLocation } from "react-router-dom";
import type { CSSProperties, ReactNode } from "react";
import { useLive } from "./live";
import { gpsFixLabel } from "../lib/format";
import {
  IconBattery,
  IconCamera,
  IconDrop,
  IconFlight,
  IconHistory,
  IconHome,
  IconMap,
  IconMotor,
  IconSeed,
  IconStop,
  IconSystem,
} from "../components/ui/icons";

interface NavItem {
  to: string;
  label: string;
  title: string;
  sub?: string;
  hue: string;
  icon: ReactNode;
  end?: boolean;
}

export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Pantau",
    items: [
      { to: "/", label: "Dashboard", title: "Dashboard", sub: "Klik bagian drone untuk membuka datanya", hue: "system", icon: <IconHome />, end: true },
      { to: "/baterai", label: "Baterai", title: "Baterai", sub: "Sisa daya, tegangan, arus, dan estimasi terbang", hue: "battery", icon: <IconBattery /> },
      { to: "/motor", label: "Motor", title: "Motor & thruster", sub: "Output 4 motor dan tes thruster", hue: "motor", icon: <IconMotor /> },
      { to: "/penerbangan", label: "Penerbangan", title: "Penerbangan", sub: "Sikap drone, ketinggian, dan kecepatan", hue: "flight", icon: <IconFlight /> },
      { to: "/peta", label: "GPS & peta", title: "GPS & peta", sub: "Posisi, kualitas sinyal, dan jejak terbang", hue: "gps", icon: <IconMap /> },
    ],
  },
  {
    group: "Muatan",
    items: [
      { to: "/benih", label: "Benih", title: "Benih", sub: "Stok benih di hopper", hue: "seed", icon: <IconSeed /> },
      { to: "/drop", label: "Drop", title: "Drop benih", sub: "Atur dan jalankan penebar", hue: "seed", icon: <IconDrop /> },
      { to: "/riwayat", label: "Riwayat drop", title: "Riwayat drop", sub: "Semua titik drop yang tercatat", hue: "seed", icon: <IconHistory /> },
    ],
  },
  {
    group: "Lainnya",
    items: [
      { to: "/kamera", label: "Kamera", title: "Kamera", sub: "Tayangan langsung dari drone", hue: "camera", icon: <IconCamera /> },
      { to: "/sistem", label: "Sistem", title: "Sistem & koneksi", sub: "Sambungan backend, broker MQTT, dan data mentah", hue: "system", icon: <IconSystem /> },
    ],
  },
];

export function AppLayout() {
  const live = useLive();
  const { pathname } = useLocation();
  const { status, client, error, backendOnline, stale, connecting, conn } = live;
  const current = NAV.flatMap((g) => g.items).find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)));
  const isDash = pathname === "/";

  const backendTone = connecting ? "warn" : !client || error ? "bad" : !backendOnline || stale ? "warn" : "ok";
  const backendText = connecting
    ? "Menyambung…"
    : error
      ? "Backend tidak terhubung"
      : !client
        ? "Backend terputus"
        : !backendOnline
          ? "Backend offline"
          : stale
            ? "Data basi"
            : "Backend aktif";

  const batt = status?.battery.remaining_percent;

  return (
    <div className="shell">
      <nav className="rail" aria-label="Navigasi utama">
        <NavLink to="/" className="brand" aria-label="Ke dashboard">
          <span className="brand-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
              <path d="M5 5l14 14M19 5L5 19" />
              <circle cx="12" cy="12" r="2.4" fill="#fff" />
            </svg>
          </span>
          <span>
            <b>Penebar</b>
            <small>Command center</small>
          </span>
        </NavLink>
        {NAV.map((g) => (
          <div key={g.group} style={{ display: "contents" }}>
            <div className="nav-group">{g.group}</div>
            {g.items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className="nav-link" style={{ "--hue": `var(--${i.hue})` } as CSSProperties}>
                <span className="ico">{i.icon}</span>
                {i.label}
                {i.to === "/baterai" && batt != null && <span className="live">{Math.round(batt)}%</span>}
                {i.to === "/benih" && status && <span className="live">{status.seed.remaining}</span>}
                {i.to === "/peta" && status?.gps_fix != null && <span className="live">{status.satellites ?? ""}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="main">
        <header className="topbar">
          <h1>
            {current?.title ?? "Halaman tidak ditemukan"}
            {current?.sub && <small>{current.sub}</small>}
          </h1>
          <div className="status-pills">
            {conn.demo && <span className="pill demo">Mode demo, bukan data drone</span>}
            <span className={`pill ${backendTone}`} title="Koneksi dashboard ke backend/broker">
              <i />
              {backendText}
            </span>
            <span className={`pill ${status ? (status.connected ? "ok" : "bad") : ""}`} title="Koneksi backend ke Pixhawk">
              <i />
              {status ? (status.connected ? "Pixhawk terhubung" : "Pixhawk tidak terhubung") : "Pixhawk —"}
            </span>
            {status && (
              <span className={`pill ${status.armed ? "warn" : ""}`}>
                <i />
                {status.armed ? "Armed" : "Disarm"}
                {status.mode ? ` · ${status.mode}` : ""}
              </span>
            )}
            {isDash && status?.gps_fix != null && (
              <span className={`pill ${status.gps_fix >= 3 ? "ok" : "warn"}`}>
                <i />
                {gpsFixLabel(status.gps_fix)}
              </span>
            )}
          </div>
          <button type="button" className="stop" onClick={live.stop} aria-label="Stop darurat thruster">
            <IconStop size={16} />
            STOP
          </button>
        </header>
        <main className={`content${isDash ? " flush" : ""}`}>
          <Outlet />
        </main>
      </div>

      <div className="toasts" role="status" aria-live="polite">
        {live.toasts.map((t) => (
          <button key={t.id} type="button" className={`toast ${t.tone}`} onClick={() => live.dismissToast(t.id)}>
            {t.text}
          </button>
        ))}
      </div>
    </div>
  );
}
