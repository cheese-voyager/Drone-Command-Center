import { NavLink } from "react-router-dom";
import type { ReactNode } from "react";
import { useDroneStore } from "../../store/droneStore";

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

function IconDashboard() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  );
}

function IconMap() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" />
      <path d="M9 4v14M15 6v14" />
    </svg>
  );
}

function IconDrop() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3c3.5 4.2 6 7.2 6 10.2A6 6 0 0 1 6 13.2C6 10.2 8.5 7.2 12 3z" />
    </svg>
  );
}

function IconThruster() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </svg>
  );
}

function IconBattery() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="18" height="12" rx="2" />
      <path d="M22 10h2a2 2 0 0 1 0 4h-2" />
      <path d="M6 12v.01" />
    </svg>
  );
}

function IconSeed() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 21v-9" />
      <path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7z" />
      <path d="M12 14c0-3-2-5-6-5 0 3 2 5 6 5z" />
    </svg>
  );
}

function IconFlight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="m21 3-7 18-4-8-8-4 19-6z" />
      <path d="m10 13 4-4" />
    </svg>
  );
}

function IconVideo() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="6" width="13" height="12" rx="2" />
      <path d="m15 10 6-3v10l-6-3" />
    </svg>
  );
}

function IconWeather() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="8" cy="9" r="4" />
      <path d="M8 2v2M3.5 4.5 5 6M2 9h2M3.5 13.5 5 12" />
      <path d="M14 18h5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 9 12" />
      <path d="M13 21l-1 2M17 21l-1 2" />
    </svg>
  );
}

function IconSettings() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.8 4.9 17 7M7 17l-2.1 2.1" />
    </svg>
  );
}

export function Sidebar({
  open,
  collapsed,
  onClose,
  onToggleCollapse,
}: {
  open: boolean;
  collapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}) {
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const connecting = useDroneStore((state) => state.connecting);
  const status = useDroneStore((state) => state.status);
  const pixhawk = status === null ? "menunggu" : status.connected ? "terhubung" : "terputus";
  const mqttConnected = useDroneStore((state) => state.mqttConnected);
  const stale = useDroneStore((state) => state.stale);

  const operations: NavItem[] = [
    { to: "/", label: "Dashboard", icon: <IconDashboard /> },
    { to: "/map", label: "Peta", icon: <IconMap /> },
    { to: "/drop", label: "Drop benih", icon: <IconDrop /> },
    { to: "/thruster", label: "Tes thruster dan motor", icon: <IconThruster /> },
  ];
  const system: NavItem[] = [
    { to: "/battery", label: "Baterai", icon: <IconBattery /> },
    { to: "/seed", label: "Benih", icon: <IconSeed /> },
    { to: "/flights", label: "Riwayat penerbangan", icon: <IconFlight /> },
    { to: "/video", label: "Kamera", icon: <IconVideo /> },
    { to: "/weather", label: "Cuaca", icon: <IconWeather /> },
    { to: "/settings", label: "Pengaturan", icon: <IconSettings /> },
  ];

  const renderItems = (items: NavItem[]) =>
    items.map((item) => (
      <NavLink key={item.to} to={item.to} end={item.to === "/"} title={collapsed ? item.label : undefined} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={onClose}>
        {item.icon}
        <span>{item.label}</span>
      </NavLink>
    ));

  const airframeLabel = status === null ? "Menunggu telemetri" : status.connected ? "Airframe terhubung" : "Airframe terputus";

  return (
    <aside className={`app-sidebar${open ? " open" : ""}${collapsed ? " collapsed" : ""}`}>
      <div className="sidebar-head">
        <div className="sidebar-head-copy">
          <span className="sidebar-overline">GROUND STATION</span>
          <strong>Flight systems</strong>
        </div>
        <button
          type="button"
          className="sidebar-collapse"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Perbesar navigasi" : "Kecilkan navigasi"}
          aria-expanded={!collapsed}
          title={collapsed ? "Perbesar navigasi" : "Kecilkan navigasi"}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {collapsed ? <path d="m9 18 6-6-6-6" /> : <path d="m15 18-6-6 6-6" />}
          </svg>
        </button>
      </div>
      <div className="sidebar-device" title={airframeLabel}>
        <span className={`sidebar-device-light ${status === null ? "pending" : status.connected ? "online" : "offline"}`} />
        <div className="sidebar-device-copy">
          <span>{airframeLabel}</span>
          <strong>{status?.mode ? status.mode.replace(/_/g, " ") : "MODE —"}</strong>
        </div>
        <span className={`sidebar-device-state ${status === null ? "pending" : status.connected ? "online" : "offline"}`}>
          {status === null ? "WAIT" : status.connected ? "LINK" : "LOST"}
        </span>
      </div>
      <nav className="nav" aria-label="Navigasi utama">
        <div className="nav-section"><span>Operasi</span><small>04</small></div>
        {renderItems(operations)}
        <div className="nav-section"><span>Sistem</span><small>06</small></div>
        {renderItems(system)}
      </nav>
      <div className="sidebar-footer">
        <div className="sidebar-footer-head">
          <span className="title">Tautan data</span>
          <span className={`sidebar-live-tag ${backendOnline && mqttConnected ? "is-live" : ""}`}>
            {backendOnline && mqttConnected ? "LIVE" : "CHECK"}
          </span>
        </div>
        <div className="row">
          <span><i className={`sidebar-status-dot ${backendOnline ? "ok" : connecting ? "warn" : "error"}`} />API status</span>
          <b>{backendOnline ? "online" : connecting ? "connecting" : "offline"}</b>
        </div>
        <div className="row">
          <span><i className={`sidebar-status-dot ${mqttConnected ? "ok" : connecting ? "warn" : "error"}`} />MQTT browser</span>
          <b>{mqttConnected ? "terhubung" : connecting ? "connecting" : "terputus"}</b>
        </div>
        <div className="row">
          <span><i className={`sidebar-status-dot ${status === null ? "warn" : status.connected ? "ok" : "error"}`} />Pixhawk</span>
          <b>{pixhawk}</b>
        </div>
        <div className="row">
          <span><i className={`sidebar-status-dot ${status === null || stale ? "warn" : "ok"}`} />Telemetri</span>
          <b>{status === null ? "menunggu" : stale ? "stale" : "live"}</b>
        </div>
      </div>
      <div className="sidebar-rail-status" aria-label="Status singkat sistem">
        <i className={backendOnline ? "ok" : "error"} title={`API ${backendOnline ? "online" : "offline"}`} />
        <i className={mqttConnected ? "ok" : "error"} title={`MQTT ${mqttConnected ? "connected" : "disconnected"}`} />
        <i className={status?.connected ? "ok" : "warn"} title={`Pixhawk ${pixhawk}`} />
      </div>
    </aside>
  );
}
