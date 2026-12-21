import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { preflightChecks, preflightPassed } from "../src/components/preflight/checks";
import type { LinkSnapshot } from "../src/components/layout/linkHealth";
import { PreflightPanel } from "../src/components/preflight/PreflightPanel";
import { useDroneStore } from "../src/store/droneStore";
import type { DroneStatus } from "../src/types";

vi.mock("../src/hooks/useWeather", () => ({ useWeather: () => ({ status: "error", location: null, slots: [], error: "offline", updatedAt: null, reload: () => undefined }) }));

const link: LinkSnapshot = { error: null, connecting: false, client: true, backendOnline: true, hasStatus: true, pixhawk: true, armed: false, stale: false, lastStatusAt: 1 };
const status = {
  connected: true,
  armed: false,
  gps_fix: 3,
  satellites: 12,
  battery: { remaining_percent: 80, low: false },
  seed: { loaded: 40, dropped: 0, remaining: 40 },
} as DroneStatus;

const passed = (l: Partial<LinkSnapshot>, s: DroneStatus | null = status) => preflightPassed(preflightChecks({ ...link, ...l }, s, null));

describe("syarat preflight", () => {
  it("lolos hanya bila setiap syarat wajib terpenuhi", () => {
    expect(passed({})).toBe(true);
    expect(passed({ client: false })).toBe(false);
    expect(passed({ error: "x" })).toBe(false);
    expect(passed({ backendOnline: false })).toBe(false);
    expect(passed({ stale: true })).toBe(false);
    expect(passed({ hasStatus: false }, null)).toBe(false);
    expect(passed({}, { ...status, connected: false })).toBe(false);
    expect(passed({}, { ...status, gps_fix: 2 })).toBe(false);
    expect(passed({}, { ...status, gps_fix: null })).toBe(false);
    expect(passed({}, { ...status, battery: { ...status.battery, low: true } })).toBe(false);
  });

  it("benih kosong dan cuaca buruk hanya anjuran", () => {
    const checks = preflightChecks(link, { ...status, seed: { loaded: 40, dropped: 40, remaining: 0 } }, { level: "bad", reasons: ["Angin kencang 35 km/jam"] });
    expect(checks.filter((c) => c.ok === false).map((c) => c.key)).toEqual(["seed", "weather"]);
    expect(preflightPassed(checks)).toBe(true);
  });
});

describe("halaman preflight", () => {
  beforeEach(() => {
    useDroneStore.setState({ client: {} as never, status, backendOnline: true, stale: false, error: null, connecting: false, lastStatusAt: Date.now(), preflightDone: false });
  });
  const renderPage = () =>
    render(
      <MemoryRouter initialEntries={["/flights"]}>
        <Routes>
          <Route path="/flights" element={<PreflightPanel />} />
          <Route path="/dashboard" element={<p>Isi Overview</p>} />
        </Routes>
      </MemoryRouter>,
    );
  const slider = () => screen.getByRole("slider", { name: "Geser untuk mulai misi" });

  it("slider terkunci sampai area dikonfirmasi, lalu menyebut apa yang kurang", () => {
    renderPage();
    expect(slider()).toBeDisabled();
    expect(screen.getByText("Belum terpenuhi: konfirmasi area.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(slider()).toBeEnabled();
  });

  it("baterai rendah tetap mengunci walau area dikonfirmasi", () => {
    useDroneStore.setState({ status: { ...status, battery: { ...status.battery, low: true } } });
    renderPage();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(slider()).toBeDisabled();
    expect(screen.getByText(/baterai di atas batas aman/)).toBeInTheDocument();
  });

  it("dilepas di bawah 92% kembali ke awal; dilepas di ujung membuka kunci drop", () => {
    renderPage();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.pointerDown(slider(), { clientX: 10 });
    fireEvent.change(slider(), { target: { value: "91" } });
    fireEvent.pointerUp(slider());
    expect(slider()).toHaveValue("0");
    expect(useDroneStore.getState().preflightDone).toBe(false);

    fireEvent.pointerDown(slider(), { clientX: 10 });
    fireEvent.change(slider(), { target: { value: "95" } });
    expect(useDroneStore.getState().preflightDone).toBe(false);
    fireEvent.pointerUp(slider());
    expect(useDroneStore.getState().preflightDone).toBe(true);
    expect(screen.getByText("Isi Overview")).toBeInTheDocument();
  });

  it("klik langsung di ujung rel tidak dihitung sebagai geseran", () => {
    renderPage();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.pointerDown(slider(), { clientX: 400 });
    fireEvent.change(slider(), { target: { value: "100" } });
    fireEvent.pointerUp(slider());
    expect(useDroneStore.getState().preflightDone).toBe(false);
  });

  it("keyboard: geser dengan panah lalu lepas di ujung", () => {
    renderPage();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.change(slider(), { target: { value: "50" } });
    fireEvent.keyUp(slider(), { key: "ArrowRight" });
    expect(slider()).toHaveValue("50");
    fireEvent.change(slider(), { target: { value: "100" } });
    fireEvent.keyUp(slider(), { key: "ArrowRight" });
    expect(useDroneStore.getState().preflightDone).toBe(true);
  });
});
