/*
 * Harness QA visual Overview (dev saja, /overview-preview.html, tidak ikut build produksi).
 * Mengisi store dengan DATA CONTOH agar tata letak bisa dievaluasi tanpa broker MQTT.
 * Aplikasi asli tidak pernah memakai data ini. ?page=dashboard|komponen/baterai|settings|map|video|drop|seed|thruster|battery|flights|analytics, ?state=live|stale|offline|low, ?theme=light|dark.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { ToastProvider } from "../components/ui/Toast";
import { DashboardPage } from "../pages/DashboardPage";
import { MapPage } from "../pages/MapPage";
import { VideoPage } from "../pages/VideoPage";
import { DropControlPage } from "../pages/DropControlPage";
import { SeedPage } from "../pages/SeedPage";
import { ThrusterTestPage } from "../pages/ThrusterTestPage";
import { BatteryPage } from "../pages/BatteryPage";
import { FlightHistoryPage } from "../pages/FlightHistoryPage";
import { AnalyticsPage } from "../pages/AnalyticsPage";
import { SettingsPage } from "../pages/SettingsPage";
import { ComponentPage } from "../pages/ComponentPage";
import { useFlightLogStore } from "../store/flightLogStore";
import { useDroneStore } from "../store/droneStore";
import type { DroneStatus } from "../types";
import "leaflet/dist/leaflet.css";
import "../styles/globals.css";
import "../styles/layout.css";
import "../styles/dashboard.css";

const params = new URLSearchParams(window.location.search);
const state = params.get("state") ?? "live";
const page = params.get("page") ?? "dashboard";
document.documentElement.dataset.theme = params.get("theme") === "dark" ? "dark" : "light";

const sample = {
  connected: true,
  mode: "AUTO",
  armed: true,
  lat: -6.89705,
  lon: 107.63668,
  alt: 12.4,
  pitch: 4.5,
  roll: -3.2,
  yaw: 135,
  speed: 4.2,
  avg_speed: 3.9,
  voltage: 15.8,
  current: 11.2,
  gps_fix: 3,
  satellites: 14,
  motors: [1, 2, 3, 4].map((id) => ({ id, pwm: 1500 + id * 5, percent: 50 + id })),
  battery: { capacity_mah: 5200, used_mah: 1300, remaining_mah: 3900, remaining_percent: 75, avg_current: 10.4, estimated_minutes_left: 18, low: false },
  seed: { loaded: 40, dropped: 12, remaining: 28 },
} as DroneStatus;

// Contoh jejak melingkar dan tiga titik drop di sekitar titik contoh (data QA, bukan telemetri).
const now = Date.now();
const history = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 40) * Math.PI * 1.6;
  return {
    time: now - (40 - i) * 3000,
    lat: sample.lat! - 0.0006 + Math.sin(a) * 0.0006,
    lon: sample.lon! - 0.0008 + Math.cos(a) * 0.0008,
    alt: 4 + i * 0.25,
    speed: 2 + Math.sin(i / 4),
    yaw: 135,
    voltage: 15.8,
    current: 11,
    battery: 90 - i * 0.4,
    satellites: 14,
    gps_fix: 3,
    mode: "AUTO",
    armed: true,
    motors: null,
    seed_remaining: 28,
  };
});
const drops = [8, 20, 32].map((i) => ({ time: Math.round(history[i].time / 1000), lat: history[i].lat, lon: history[i].lon, thrust: 70, duration: 1.5 }));

if (state === "low") {
  sample.battery = { ...sample.battery, remaining_percent: 18, remaining_mah: 936, used_mah: 4264, estimated_minutes_left: 4.5, low: true };
}

// Sesi terbang contoh tersebar 10 hari terakhir (data QA, bukan riwayat nyata).
if (state !== "offline" && (page === "flights" || page === "analytics")) {
  const DAY = 86_400_000;
  const sessions = [0.2, 0.9, 1.6, 2.5, 4.1, 6.3, 8.8].map((ago, k) => {
    const startedAt = now - ago * DAY;
    const pts = Array.from({ length: 60 + k * 10 }, (_, i) => ({
      time: startedAt + i * 5000,
      lat: -6.8971 + Math.sin(i / 9) * 0.0005,
      lon: 107.6364 + Math.cos(i / 9) * 0.0006,
      alt: 6 + 8 * Math.sin((i / (60 + k * 10)) * Math.PI) + k,
      speed: 2 + Math.abs(Math.sin(i / 7)) * 3,
    }));
    const duration_s = (pts.length - 1) * 5;
    return {
      id: `qa-${k}`,
      startedAt,
      endedAt: startedAt + duration_s * 1000,
      duration_s,
      distance_km: 0.4 + k * 0.15,
      max_alt: Math.max(...pts.map((p) => p.alt)),
      avg_speed: 3.4,
      seeds_start: 40,
      seeds_end: 40 - (k + 2),
      seeds_dropped: k + 2,
      points: pts,
    };
  });
  useFlightLogStore.setState({ sessions, active: null });
  history.length = 0;
  drops.push(...sessions.flatMap((s) => [10, 30].map((i) => ({ time: Math.round(s.points[i].time / 1000), lat: s.points[i].lat, lon: s.points[i].lon, thrust: 70, duration: 1.5 }))));
}

if (state !== "offline") {
  useDroneStore.setState({
    history,
    drops,
    lastDrop: drops[drops.length - 1],
    status: sample,
    // useDropHistory mengosongkan drop lalu memanggil GET /drops bila klien ada; di peta klien dikosongkan agar contoh drop tetap tampil.
    client: page === "map" || page === "settings" || page.startsWith("drop") || page === "analytics" ? null : ({ info: {} } as never),
    backendOnline: true,
    connecting: false,
    stale: state === "stale",
    lastStatusAt: Date.now() - (state === "stale" ? 12_000 : 0),
  });
} else {
  useDroneStore.setState({ connecting: false, error: null });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider>
      <MemoryRouter initialEntries={[`/${page}`]}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/map" element={<MapPage />} />
            <Route path="/video" element={<VideoPage />} />
            <Route path="/drop" element={<DropControlPage />} />
            <Route path="/seed" element={<SeedPage />} />
            <Route path="/thruster" element={<ThrusterTestPage />} />
            <Route path="/battery" element={<BatteryPage />} />
            <Route path="/flights" element={<FlightHistoryPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/komponen/:id" element={<ComponentPage />} />
            <Route path="*" element={<DashboardPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
      <p style={{ position: "fixed", left: 8, bottom: 8, zIndex: 999, margin: 0, padding: "4px 8px", background: "#fff3", font: "600 11px system-ui" }}>
        QA preview: data contoh, bukan telemetri
      </p>
    </ToastProvider>
  </StrictMode>,
);
