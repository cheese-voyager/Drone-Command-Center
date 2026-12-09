import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { batteryTone, gpsTone, missionSummary, seedRatio } from "../src/pages/overview/overviewText";
import { DashboardPage } from "../src/pages/DashboardPage";
import { useDroneStore } from "../src/store/droneStore";
import { useSettingsStore } from "../src/store/settingsStore";
import { OVERVIEW_WIDGETS, visibleWidgets } from "../src/pages/overview/widgets";
import type { DroneStatus } from "../src/types";

// Leaflet butuh ResizeObserver dan SVG renderer yang tidak ada di jsdom; peta asli dicek di browser.
vi.mock("../src/components/map/DroneMap", () => ({ DroneMap: () => <div data-testid="map" /> }));
vi.mock("../src/hooks/useWeather", () => ({
  useWeather: () => ({ status: "idle", location: null, slots: [], error: null, updatedAt: null, reload: () => undefined }),
}));

const status = {
  connected: true,
  mode: "AUTO",
  armed: true,
  lat: -6.9,
  lon: 107.63,
  alt: 12.4,
  pitch: 2.5,
  roll: -1.2,
  yaw: 135,
  speed: 4.2,
  avg_speed: 3.9,
  voltage: 15.8,
  current: 11.2,
  gps_fix: 3,
  satellites: 14,
  motors: [
    { id: 1, pwm: 1500, percent: 52 },
    { id: 2, pwm: 1510, percent: 53 },
    { id: 3, pwm: 1490, percent: 50 },
    { id: 4, pwm: 1505, percent: 51 },
  ],
  battery: { capacity_mah: 5200, used_mah: 1300, remaining_mah: 3900, remaining_percent: 75, avg_current: 10.4, estimated_minutes_left: 18, low: false },
  seed: { loaded: 40, dropped: 12, remaining: 28 },
} as DroneStatus;

beforeEach(() => {
  useSettingsStore.setState({ overviewHidden: [] });
  useDroneStore.setState({ status: null, stale: false, error: null, client: null, backendOnline: false, connecting: false, lastStatusAt: 0 });
});

describe("teks overview", () => {
  it("tanpa telemetri tidak mengarang status", () => {
    expect(missionSummary(null, false, "-")).toMatch(/Belum ada telemetri/);
    expect(seedRatio(null)).toBeNull();
    expect(seedRatio({ loaded: 0, dropped: 0, remaining: 0 })).toBeNull();
    expect(batteryTone(null)).toBe("offline");
    expect(gpsTone(null)).toBe("offline");
  });

  it("merangkum data nyata dan menandai data basi", () => {
    const text = missionSummary(status, true, "12 dtk lalu");
    expect(text).toContain("Data terakhir 12 dtk lalu.");
    expect(text).toContain("Motor ARMED.");
    expect(text).toContain("GPS 3D fix, 14 satelit.");
    expect(text).toContain("Baterai 75%, sekitar 18 mnt terbang.");
    expect(text).toContain("28 benih tersisa.");
    expect(seedRatio(status.seed)).toBeCloseTo(0.7);
  });

  it("nada baterai mengikuti batas keselamatan", () => {
    expect(batteryTone({ ...status.battery, remaining_percent: 80 })).toBe("ok");
    expect(batteryTone({ ...status.battery, remaining_percent: 40 })).toBe("warn");
    expect(batteryTone({ ...status.battery, remaining_percent: 20 })).toBe("danger");
    expect(batteryTone({ ...status.battery, remaining_percent: 70, low: true })).toBe("danger");
  });
});

describe("halaman overview", () => {
  it("menampilkan semua data utama dari telemetri", () => {
    useDroneStore.setState({ status, client: {} as never, backendOnline: true, lastStatusAt: Date.now() });
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "AUTO" })).toBeInTheDocument();
    for (const label of ["Ketinggian", "Kecepatan", "Heading", "GPS", "Output motor", "Benih", "Daya", "Status sistem"]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(screen.getByText("12.4")).toBeInTheDocument();
    expect(screen.getByText("3D fix")).toBeInTheDocument();
    expect(screen.getByText("14 satelit")).toBeInTheDocument();
    expect(screen.getByText("28")).toBeInTheDocument();
    expect(screen.getByText("15.8 V")).toBeInTheDocument();
    expect(screen.getByText("18 mnt")).toBeInTheDocument();
    const attitude = screen.getByRole("region", { name: "Attitude IMU" });
    expect(within(attitude).getByText("2.5°")).toBeInTheDocument();
    expect(within(attitude).getByText("-1.2°")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Drop sekarang" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Buka detail peta" })).toHaveAttribute("href", "/detail/peta");
  });

  it("offline: tanpa angka palsu dan menyatakan tidak ada telemetri", () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Menunggu telemetri" })).toBeInTheDocument();
    expect(screen.getByText(/Tidak ada telemetri\. Model tanpa orientasi/)).toBeInTheDocument();
    expect(screen.getByText("Belum ada data motor.")).toBeInTheDocument();
    expect(screen.queryByText("0%")).not.toBeInTheDocument();
    expect(screen.queryByText(/DISARMED/)).not.toBeInTheDocument();
  });

  it("kartu drone dan peta selalu tampil, walau semua data disembunyikan", () => {
    useDroneStore.setState({ status, client: {} as never, backendOnline: true, lastStatusAt: Date.now() });
    useSettingsStore.setState({ overviewHidden: OVERVIEW_WIDGETS.map((w) => w.id) });
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("region", { name: "Drone" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Posisi live" })).toBeInTheDocument();
    expect(screen.getByText(/Tidak ada data yang ditampilkan/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pilih data di Pengaturan" })).toHaveAttribute("href", "/settings#cfg-overview");
    expect(screen.queryByText("15.8 V")).not.toBeInTheDocument();
  });

  it("hanya data yang dipilih yang dirender", () => {
    useDroneStore.setState({ status, client: {} as never, backendOnline: true, lastStatusAt: Date.now() });
    useSettingsStore.setState({ overviewHidden: OVERVIEW_WIDGETS.map((w) => w.id).filter((id) => id !== "battery" && id !== "speed") });
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(screen.getByText("15.8 V")).toBeInTheDocument();
    expect(screen.getByText("4.2")).toBeInTheDocument();
    expect(screen.queryByText("14 satelit")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Benih" })).not.toBeInTheDocument();
    expect(screen.getByText("2 dari 11 data tampil")).toBeInTheDocument();
  });

  it("drop terakhir kosong tidak mengarang data", () => {
    useDroneStore.setState({ status, client: {} as never, backendOnline: true, lastStatusAt: Date.now(), lastDrop: null });
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(screen.getByText("Belum ada drop pada sesi ini.")).toBeInTheDocument();
  });
});

describe("katalog widget", () => {
  it("widget baru tampil bawaan karena yang disimpan adalah daftar sembunyi", () => {
    expect(visibleWidgets([])).toHaveLength(OVERVIEW_WIDGETS.length);
    expect(visibleWidgets(["gps", "id-lama-yang-sudah-dihapus"]).map((w) => w.id)).not.toContain("gps");
  });
});
