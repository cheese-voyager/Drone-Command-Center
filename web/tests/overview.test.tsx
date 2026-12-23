import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { batteryTone, gpsTone, seedRatio } from "../src/pages/overview/overviewText";
import { DashboardPage } from "../src/pages/DashboardPage";
import { useDroneStore } from "../src/store/droneStore";
import { OVERVIEW_CARDS_DEFAULT, useSettingsStore } from "../src/store/settingsStore";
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
  useSettingsStore.setState({ overviewCards: OVERVIEW_CARDS_DEFAULT });
});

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

  it("susunan bawaan: peta latar zona atas, tiga kartu per kolom di atasnya, motor di zona bawah", () => {
    const { container } = renderLive();
    const hero = container.querySelector(".ov-hero")!;
    expect(hero.querySelector('.ov-hero__map [data-testid="map"]')).not.toBeNull();
    const cols = [...hero.querySelectorAll(".ov-hero__col")].map((col) => [...col.querySelectorAll(":scope > [data-card]")].map((node) => node.getAttribute("data-card")));
    expect(cols).toEqual([
      ["flight", "drone", "weather"],
      ["power", "seed", "drops"],
    ]);
    expect(hero.querySelector('[data-card="drone"] .ov-model')).not.toBeNull();
    expect(container.querySelectorAll(".ov-band .ov-motor")).toHaveLength(4);
    // Bawaan: status sistem dan attitude tidak tampil sampai dipilih di Pengaturan; kartu kondisi keseluruhan sudah dihapus.
    expect(hero.querySelector('[data-card="system"]')).toBeNull();
    expect(screen.queryByRole("region", { name: "Attitude IMU" })).not.toBeInTheDocument();
    expect(screen.queryByText("Semua sistem normal")).not.toBeInTheDocument();
  });

  it("kartu di atas peta dipilih di Pengaturan: urut sesuai dicentang, dibatasi enam, id asing diabaikan, motor tetap di bawah", () => {
    useSettingsStore.setState({ overviewCards: [] });
    const { setOverviewCard } = useSettingsStore.getState();
    for (const id of ["weather", "drops", "attitude", "flight", "drone", "system", "power"]) setOverviewCard(id, true);
    expect(useSettingsStore.getState().overviewCards).toEqual(["weather", "drops", "attitude", "flight", "drone", "system"]);
    setOverviewCard("drops", false);
    useSettingsStore.setState({ overviewCards: ["bogus", "headline", ...useSettingsStore.getState().overviewCards] });
    const { container } = renderLive();
    const cols = [...container.querySelectorAll(".ov-hero__col")].map((col) => [...col.querySelectorAll(":scope > [data-card]")].map((node) => node.getAttribute("data-card")));
    expect(cols).toEqual([
      ["weather", "attitude", "flight"],
      ["drone", "system"],
    ]);
    expect([...container.querySelectorAll(".ov-band [data-card]")].map((node) => node.getAttribute("data-card"))).toEqual(["motors"]);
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
  it("menampilkan data utama dari telemetri", () => {
    useDroneStore.setState({ status, client: {} as never, backendOnline: true, lastStatusAt: Date.now() });
    const { container } = render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Overview" })).toBeInTheDocument();
    const card = (id: string) => within(container.querySelector(`[data-card="${id}"]`) as HTMLElement);
    expect(card("flight").getByText("12.4")).toBeInTheDocument();
    expect(card("flight").getByText("Kecepatan")).toBeInTheDocument();
    expect(card("power").getByText("75")).toBeInTheDocument();
    expect(card("power").getByText("18 mnt")).toBeInTheDocument();
    expect(card("seed").getByText("28")).toBeInTheDocument();
    // Normal: kartu tanpa kalimat penjelasan, statusnya hanya untuk pembaca layar.
    expect(screen.getByText("Benih cukup")).toHaveClass("av-sr-only");
    expect(within(container.querySelector(".ov-band") as HTMLElement).getByText(/^PWM 1\D?500 µs$/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tahan untuk drop" })).toBeInTheDocument();
  });

  it("offline: tanpa angka palsu; keadaan kosong kecil di kartu", () => {
    const { container } = render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Overview" })).toBeInTheDocument();
    expect(within(container.querySelector('[data-card="drone"]') as HTMLElement).getByText("Tidak ada telemetri")).toBeInTheDocument();
    expect(within(container.querySelector(".ov-hero__map") as HTMLElement).getByText("GPS drone belum tersedia")).toBeInTheDocument();
    expect(screen.getByText("Belum ada data motor.")).toBeInTheDocument();
    expect(screen.queryByText("0%")).not.toBeInTheDocument();
    expect(screen.queryByText(/DISARMED/)).not.toBeInTheDocument();
  });
});
