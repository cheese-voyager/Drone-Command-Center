import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { batteryTone, gpsTone, seedRatio } from "../src/pages/overview/overviewText";
import { DashboardPage } from "../src/pages/DashboardPage";
import { useDroneStore } from "../src/store/droneStore";
import { DEFAULT_LAYOUT, useOverviewWidgets } from "../src/store/overviewWidgetsStore";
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
  useDroneStore.setState({ status: null, stale: false, error: null, client: null, backendOnline: false, connecting: false, lastStatusAt: 0, preflightDone: true });
  useOverviewWidgets.setState({ layout: DEFAULT_LAYOUT.map((slot) => ({ ...slot })) });
});

const showAll = () => useOverviewWidgets.setState({ layout: DEFAULT_LAYOUT.map((slot) => ({ ...slot, visible: true })) });

describe("teks overview", () => {
  it("tanpa telemetri tidak mengarang status", () => {
    expect(seedRatio(null)).toBeNull();
    expect(seedRatio({ loaded: 0, dropped: 0, remaining: 0 })).toBeNull();
    expect(seedRatio(status.seed)).toBeCloseTo(0.7);
    expect(batteryTone(null)).toBe("offline");
    expect(gpsTone(null)).toBe("offline");
  });

  it("nada baterai mengikuti batas keselamatan", () => {
    expect(batteryTone({ ...status.battery, remaining_percent: 80 })).toBe("ok");
    expect(batteryTone({ ...status.battery, remaining_percent: 40 })).toBe("warn");
    expect(batteryTone({ ...status.battery, remaining_percent: 20 })).toBe("danger");
    expect(batteryTone({ ...status.battery, remaining_percent: 70, low: true })).toBe("danger");
  });
});

describe("interaksi overview", () => {
  const renderLive = (send = vi.fn()) => {
    useDroneStore.setState({ status, send: send as never, client: {} as never, backendOnline: true, lastStatusAt: Date.now() });
    return render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );
  };

  it("peta dan drone 3D adalah widget di grid yang sama, tanpa panggung peta atau bottom sheet", () => {
    const { container } = renderLive();
    const widgets = [...container.querySelectorAll(".ov-grid > [data-widget]")].map((node) => node.getAttribute("data-widget"));
    expect(widgets).toEqual(["drone", "map", "flight", "system", "seed", "power", "attitude", "motors", "drops", "weather"]);
    expect(container.querySelector('[data-widget="map"] [data-testid="map"]')).not.toBeNull();
    expect(container.querySelector('[data-widget="drone"] .ov-model')).not.toBeNull();
    expect(container.querySelector(".ov-sheet, .ov-scene")).toBeNull();
  });

  it("drop dari overview dengan menahan tombol, perintah ke hardware dimock", async () => {
    const send = vi.fn().mockResolvedValue({ time: 1_700_000_000, lat: null, lon: null, thrust: 70, duration: 1.5 });
    renderLive(send);
    vi.useFakeTimers();
    const button = screen.getByRole("button", { name: "Tahan untuk drop" });
    fireEvent.click(button);
    expect(send).not.toHaveBeenCalled();
    fireEvent.pointerDown(button, { button: 0 });
    await act(async () => vi.advanceTimersByTimeAsync(1500));
    vi.useRealTimers();
    expect(send).toHaveBeenCalledWith("drop");
  });

  it("widget drone mulai di mode Monitor", () => {
    const { container } = renderLive();
    expect(container.querySelector(".ov-model")).toHaveAttribute("data-scene", "monitor");
  });
});

describe("halaman overview", () => {
  it("menampilkan semua data utama dari telemetri", () => {
    showAll();
    useDroneStore.setState({ status, client: {} as never, backendOnline: true, lastStatusAt: Date.now() });
    const { container } = render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Overview" })).toBeInTheDocument();
    // Mode terbang hanya di Status sistem (selalu tampil), tidak diulang di kepala halaman.
    expect(container.querySelector(".ov-head")!.textContent).not.toMatch(/AUTO/);
    expect(within(container.querySelector('[data-widget="system"]') as HTMLElement).getByText("AUTO")).toBeInTheDocument();
    for (const label of ["Telemetri terbang", "Ketinggian", "Kecepatan", "Heading", "Status GPS", "Output motor", "Benih dan drop", "Baterai dan daya", "Status sistem", "Drone 3D", "Peta live"]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    const strip = within(screen.getByRole("region", { name: "Ringkasan drone" }));
    for (const value of ["3D fix", "14 satelit", "75", "Sisa 18 mnt", "12.4"]) expect(strip.getByText(value)).toBeInTheDocument();
    expect(strip.getByRole("status", { name: "Kondisi keseluruhan drone" })).toBeInTheDocument();
    // Normal: kartu tanpa kalimat penjelasan, statusnya hanya untuk pembaca layar.
    expect(screen.getByText("Benih cukup")).toHaveClass("av-sr-only");
    expect(screen.queryByText(/Muatan cukup/)).not.toBeInTheDocument();
    expect(screen.getByText("28")).toBeInTheDocument();
    expect(screen.getAllByText("Tegangan").map((label) => label.nextElementSibling!.textContent)).toEqual(["15.8 V", "15.8 V"]);
    expect(screen.getByText("18 mnt")).toBeInTheDocument();
    const attitude = screen.getByRole("region", { name: "Attitude IMU" });
    expect(within(attitude).getByText("2.5°")).toBeInTheDocument();
    expect(within(attitude).getByText("-1.2°")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tahan untuk drop" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /detail/i })).not.toBeInTheDocument();
  });

  it("offline: tanpa angka palsu; keadaan kosong kecil di widget, bukan blok besar di kepala", () => {
    showAll();
    const { container } = render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Overview" })).toBeInTheDocument();
    // Alasan kecil di bawah tombol drop tetap ada; paragraf ringkasan misi lama tidak.
    expect(container.querySelector(".ov-head")!.textContent).not.toMatch(/Belum ada telemetri dari drone/);
    expect(within(container.querySelector('[data-widget="drone"]') as HTMLElement).getByText("Tidak ada telemetri")).toBeInTheDocument();
    expect(within(container.querySelector('[data-widget="map"]') as HTMLElement).getByText(/GPS drone belum tersedia/)).toBeInTheDocument();
    expect(screen.getByText("Belum ada data motor.")).toBeInTheDocument();
    // Kartu KPI menyebut datanya belum ada, bukan nol.
    const strip = within(screen.getByRole("region", { name: "Ringkasan drone" }));
    expect(strip.getByText("Tidak diketahui")).toBeInTheDocument();
    expect(strip.getAllByText("Belum ada data")).toHaveLength(2);
    expect(screen.queryByText("0%")).not.toBeInTheDocument();
    expect(screen.queryByText(/DISARMED/)).not.toBeInTheDocument();
  });
});
