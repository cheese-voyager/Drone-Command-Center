import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ComponentPage } from "../src/pages/ComponentPage";
import { DashboardPage } from "../src/pages/DashboardPage";
import { COMPONENT_CONTENT, COMPONENT_IDS } from "../src/pages/component/componentContent";
import { DRONE_HOTSPOTS } from "../src/components/drone3d/hotspots";
import { useDroneStore } from "../src/store/droneStore";
import type { DroneStatus } from "../src/types";

vi.mock("../src/components/map/DroneMap", () => ({ DroneMap: () => <div data-testid="map" /> }));
vi.mock("../src/hooks/useWeather", () => ({
  useWeather: () => ({ status: "idle", location: null, slots: [], error: null, updatedAt: null, reload: () => undefined }),
}));

const status = {
  connected: true,
  mode: "AUTO",
  armed: false,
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
  ],
  battery: { capacity_mah: 5200, used_mah: 1300, remaining_mah: 3900, remaining_percent: 75, avg_current: 10.4, estimated_minutes_left: 18, low: false },
  seed: { loaded: 40, dropped: 12, remaining: 28 },
} as DroneStatus;

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/komponen/:id" element={<ComponentPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="*" element={<p>rute lain</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  useDroneStore.setState({ status: null, stale: false, error: null, client: null, backendOnline: false, connecting: false, lastStatusAt: 0, lastDrop: null });
});

describe("titik komponen di model", () => {
  it("setiap titik menuju komponen yang punya halaman", () => {
    for (const spot of DRONE_HOTSPOTS) expect(COMPONENT_IDS).toContain(spot.id);
    expect(new Set(DRONE_HOTSPOTS.map((s) => s.key)).size).toBe(DRONE_HOTSPOTS.length);
  });

  it("posisi baterai ditandai perkiraan karena tidak ada di model CAD", () => {
    expect(DRONE_HOTSPOTS.find((s) => s.id === "baterai")?.estimated).toBe(true);
    expect(DRONE_HOTSPOTS.filter((s) => s.id !== "baterai").every((s) => !s.estimated)).toBe(true);
  });

  it("Overview menyediakan tautan komponen tanpa bergantung pada WebGL", () => {
    renderAt("/dashboard");
    const nav = screen.getByRole("navigation", { name: "Penjelasan komponen drone" });
    for (const id of COMPONENT_IDS) {
      const label = COMPONENT_CONTENT[id].title.split(" ")[0];
      expect(within(nav).getByRole("link", { name: label })).toHaveAttribute("href", `/komponen/${id}`);
    }
  });
});

describe("halaman penjelasan komponen", () => {
  it.each(COMPONENT_IDS)("%s: memuat penjelasan, endpoint, sumber, dan tautan tujuan", (id) => {
    const content = COMPONENT_CONTENT[id];
    renderAt(`/komponen/${id}`);
    expect(screen.getByRole("heading", { level: 1, name: content.title })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cara kerja" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Endpoint terkait" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: content.dataTo.label })).toHaveAttribute("href", content.dataTo.to);
    expect(screen.getByRole("link", { name: content.manageTo.label })).toHaveAttribute("href", content.manageTo.to);
    for (const source of content.sources) expect(screen.getByText(source)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("href", "/dashboard");
  });

  it("tanpa telemetri tidak mengarang angka", () => {
    renderAt("/komponen/baterai");
    expect(screen.getByText("Menunggu data baterai dari drone.")).toBeInTheDocument();
    renderAt("/komponen/drop");
    expect(screen.getByText("Belum ada drop pada sesi ini.")).toBeInTheDocument();
  });

  it("menampilkan data langsung dari telemetri", () => {
    useDroneStore.setState({ status, lastStatusAt: Date.now() });
    renderAt("/komponen/benih");
    expect(screen.getByText("28")).toBeInTheDocument();
    expect(screen.getByText("70% dari dimuat")).toBeInTheDocument();
  });

  it("motor: status armed melarang tes motor", () => {
    useDroneStore.setState({ status: { ...status, armed: true }, lastStatusAt: Date.now() });
    renderAt("/komponen/motor");
    expect(screen.getByText(/ARMED: tes motor tidak diizinkan/)).toBeInTheDocument();
    expect(screen.getByText("Motor 1")).toBeInTheDocument();
  });

  it("id tidak dikenal menampilkan halaman tidak ditemukan", () => {
    renderAt("/komponen/radio");
    expect(screen.queryByRole("heading", { name: "Cara kerja" })).not.toBeInTheDocument();
  });

  it("teks penjelasan tidak memakai tanda pisah panjang", () => {
    for (const id of COMPONENT_IDS) expect(JSON.stringify(COMPONENT_CONTENT[id])).not.toContain("—");
  });
});
