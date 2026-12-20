/*
 * Harness QA visual (dev saja: /qa-preview.html, tidak ikut build produksi).
 * Merender tabel rute asli aplikasi dengan DATA CONTOH yang terisolasi: store drone diisi
 * langsung, fetch /drops dan /status dicegat. Tidak ada koneksi MQTT. Prakiraan BMKG tetap
 * memakai data asli lewat proxy Vite.
 *
 * ?page=<rute tanpa garis miring awal, mis. dashboard, detail/status>
 * ?state=live|armed|stale|low|nopixhawk|loading|error|offline|empty
 * ?theme=light|dark
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
// Urutan sama dengan main.tsx: gaya bersama sebelum CSS halaman.
import "leaflet/dist/leaflet.css";
import "../styles/globals.css";
import "../styles/layout.css";
import "../styles/dashboard.css";
import { ToastProvider } from "../components/ui/Toast";
import { routes } from "../routes";
import { useFlightLogStore } from "../store/flightLogStore";
import { useDroneStore } from "../store/droneStore";
import { useSettingsStore } from "../store/settingsStore";
import type { DroneStatus, DropRecord, TelemetrySample } from "../types";

const params = new URLSearchParams(window.location.search);
const state = params.get("state") ?? "live";
const page = params.get("page") ?? "dashboard";
const theme = params.get("theme") === "dark" ? "dark" : "light";
document.documentElement.dataset.theme = theme;
useSettingsStore.setState({ theme, weatherUseManual: false });

const hasTelemetry = !["offline", "loading", "error"].includes(state);
const now = Date.now();

const sample = {
  connected: state !== "nopixhawk",
  mode: "AUTO",
  armed: state === "armed",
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

if (state === "low") {
  sample.battery = { ...sample.battery, remaining_percent: 18, remaining_mah: 936, used_mah: 4264, estimated_minutes_left: 4.5, low: true };
}

const history: TelemetrySample[] = hasTelemetry
  ? Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 1.6;
      return {
        time: now - (40 - i) * 3000,
        lat: -6.89765 + Math.sin(a) * 0.0006,
        lon: 107.63588 + Math.cos(a) * 0.0008,
        alt: 4 + i * 0.25,
        speed: 2 + Math.sin(i / 4),
        yaw: 135,
        voltage: 16.2 - i * 0.01,
        current: 10 + Math.sin(i / 3),
        battery: 90 - i * 0.4,
        satellites: 14,
        gps_fix: 3,
        mode: "AUTO",
        armed: true,
        motors: null,
        seed_remaining: 40 - Math.floor(i / 4),
      };
    })
  : [];

const DAY = 86_400_000;
const sessions =
  hasTelemetry && state !== "empty"
    ? [0.2, 0.9, 1.6, 2.5, 4.1, 6.3, 8.8].map((ago, k) => {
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
      })
    : [];

const drops: DropRecord[] =
  hasTelemetry && state !== "empty"
    ? [
        ...[8, 20, 32].map((i) => ({ time: Math.round(history[i].time / 1000), lat: history[i].lat, lon: history[i].lon, thrust: 70, duration: 1.5 })),
        ...sessions.flatMap((s) => [10, 30].map((i) => ({ time: Math.round(s.points[i].time / 1000), lat: s.points[i].lat, lon: s.points[i].lon, thrust: 70, duration: 1.5 }))),
      ].sort((a, b) => a.time - b.time)
    : [];

// Cegat REST backend; selain itu (BMKG lewat proxy) diteruskan ke fetch asli.
const realFetch = window.fetch.bind(window);
window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
  if (url.endsWith("/drops")) return hasTelemetry ? json(drops) : Promise.reject(new TypeError("Failed to fetch"));
  if (url.endsWith("/status")) return hasTelemetry ? json(sample) : Promise.reject(new TypeError("Failed to fetch"));
  return realFetch(input, init);
};

useFlightLogStore.setState({ sessions, active: null });

if (hasTelemetry) {
  useDroneStore.setState({
    status: sample,
    history,
    drops,
    lastDrop: null,
    client: {
      info: { connected: true, host: "192.168.4.1", port: 1883, ws_port: 9001, base_topic: "drone", commands_enabled: true, topics: { status: "drone/status", drop_event: "drone/drop_event" } },
      // Mock perintah hardware: tidak ada MQTT. Setiap perintah dicatat agar uji browser bisa memeriksanya.
      send: (cmd: string, body: object) => {
        const log = ((window as unknown as { __qaCommands?: unknown[] }).__qaCommands ??= []);
        log.push({ cmd, body });
        return new Promise((resolve) => setTimeout(() => resolve({ time: Math.round(Date.now() / 1000), lat: sample.lat, lon: sample.lon, thrust: 70, duration: 1.5 }), 300));
      },
    } as never,
    backendOnline: true,
    connecting: false,
    error: null,
    stale: state === "stale",
    lastStatusAt: now - (state === "stale" ? 12_000 : 0),
  });
} else {
  useDroneStore.setState({
    status: null,
    history: [],
    drops: [],
    client: null,
    backendOnline: false,
    connecting: state === "loading",
    error: state === "error" ? "Failed to fetch" : null,
  });
}

const router = createMemoryRouter(routes, { initialEntries: [`/${page}`] });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider>
      <RouterProvider router={router} />
      <p className="qa-badge">QA: data contoh ({state}), bukan telemetri</p>
    </ToastProvider>
  </StrictMode>,
);
