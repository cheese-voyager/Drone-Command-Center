import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Vector3 } from "three";
import type { ReactNode } from "react";
import { DashboardPage } from "../src/pages/DashboardPage";
import { WidgetGrid } from "../src/pages/overview/WidgetGrid";
import { armMotors, componentInfo, motorForArm } from "../src/pages/overview/componentInfo";
import { explodeOffset, matchesPick } from "../src/components/drone3d/inspect";
import { DroneLookProvider, usePartMaterials } from "../src/components/drone3d/materials";
import { DEFAULT_LAYOUT, useOverviewWidgets } from "../src/store/overviewWidgetsStore";
import { useDroneStore } from "../src/store/droneStore";
import type { DroneViewerProps } from "../src/components/drone3d/DroneViewer";
import type { DroneStatus, DropRecord } from "../src/types";

const viewer = vi.hoisted(() => ({ last: null as DroneViewerProps | null }));
vi.mock("../src/components/drone3d/LazyDroneViewer", () => ({
  LazyDroneViewer: (props: DroneViewerProps) => {
    viewer.last = props;
    return <div data-testid="model" />;
  },
}));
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
    { id: 4, pwm: 1505, percent: 61 },
  ],
  battery: { capacity_mah: 5200, used_mah: 1300, remaining_mah: 3900, remaining_percent: 75, avg_current: 10.4, estimated_minutes_left: 18, low: false },
  seed: { loaded: 40, dropped: 12, remaining: 28 },
} as DroneStatus;

const send = vi.fn();

// jsdom tidak punya PointerEvent; tanpa ini `button` dan `pointerId` hilang dari event uji.
if (!("PointerEvent" in window)) {
  class PointerEventPolyfill extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
    }
  }
  Object.assign(window, { PointerEvent: PointerEventPolyfill });
}

beforeEach(() => {
  localStorage.clear();
  send.mockReset();
  viewer.last = null;
  useOverviewWidgets.setState({ layout: DEFAULT_LAYOUT.map((slot) => ({ ...slot })), customizable: true });
  useDroneStore.setState({ status, stale: false, error: null, client: null, backendOnline: true, history: [], drops: [], lastDrop: null, send } as never);
});

const renderOverview = () =>
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );

describe("info komponen 3D", () => {
  it("pemetaan motor belum terverifikasi: data motor tidak ditempel ke lengan", () => {
    const info = componentInfo({ part: "arms", arm: 1 }, status, null, false);
    expect(info.title).toBe("Lengan");
    expect(info.rows.map((row) => row.label)).toEqual(["M1", "M2", "M3", "M4", "Status"]);
    expect(info.note).toMatch(/belum diverifikasi/);
    expect(armMotors(status, false)).toBeNull();
  });

  it("pemetaan terverifikasi: judul dan label 3D per lengan dari MOTOR_ARM", () => {
    const arm = 1; // MOTOR_ARM: M3 -> lengan 1
    expect(motorForArm(arm)).toBe(3);
    const info = componentInfo({ part: "arms", arm }, status, null, true);
    expect(info.title).toBe("Lengan depan-kiri, motor M3");
    expect(info.rows).toEqual([
      { label: "Output", value: "50%" },
      { label: "PWM", value: "1490 µs" },
      { label: "Status", value: "Armed" },
    ]);
    // Label 3D per indeks lengan, bukan per nomor motor.
    expect(armMotors(status, true)?.map((m) => m?.percent)).toEqual([52, 50, 53, 61]);
    expect(armMotors({ ...status, motors: null }, true)).toBeNull();
  });

  it("tanpa telemetri tidak mengarang nilai; komponen tanpa sensor mengatakannya", () => {
    const frame = componentInfo({ part: "frame" }, null, null, false);
    expect(frame.rows.every((row) => row.value === "-")).toBe(true);
    expect(frame.note).toMatch(/Tidak ada telemetri/);
    expect(componentInfo({ part: "landingGear" }, status, null, false).note).toMatch(/tidak punya sensor/);
    const drop: DropRecord = { time: Date.now(), lat: null, lon: null, thrust: 70, duration: 1.5 };
    // Tanpa firmware/telemetri stepper ESP32: rotor tidak diklaim bergerak, drop hanya perintah.
    const chamber = componentInfo({ part: "rotaryChamber" }, status, drop);
    expect(chamber.rows[0]).toEqual({ label: "Posisi rotor", value: "Tidak dilaporkan" });
    expect(chamber.rows.map((row) => row.label)).not.toContain("Thrust");
    expect(chamber.note).toMatch(/rotor di model diam/);
    expect(componentInfo({ part: "rotaryChamber" }, status, null).rows[1].value).toBe("Belum ada");
  });

  it("pilihan lengan per indeks; arah urai menjaga modul benih utuh", () => {
    expect(matchesPick({ part: "arms", arm: 2 }, "arms", 2)).toBe(true);
    expect(matchesPick({ part: "arms", arm: 2 }, "arms", 0)).toBe(false);
    expect(matchesPick({ part: "frame" }, "arms", 0)).toBe(false);
    const seed = explodeOffset("seedBalls", new Vector3());
    expect(explodeOffset("seedMagazine", new Vector3(5, -80, 3))).toEqual(seed);
    expect(explodeOffset("rotaryChamber", new Vector3(0, -160, 0))).toEqual(seed);
    expect(explodeOffset("landingGear", new Vector3(-120, -150, 0)).x).toBeLessThan(0);
    expect(explodeOffset("frame", new Vector3()).y).toBeGreaterThan(0);
  });
});

describe("material X-ray", () => {
  const wrap = (props: { highlight: null | ("frame" | "arms")[]; xray: boolean }) =>
    function Wrapper({ children }: { children: ReactNode }) {
      return (
        <DroneLookProvider highlight={props.highlight} transparentSeeder={false} xray={props.xray}>
          {children}
        </DroneLookProvider>
      );
    };

  it("X-ray menembus cangkang, mekanisme benih tetap padat; sorotan lama tetap memakai bayangan", () => {
    const frame = renderHook(() => usePartMaterials("frame"), { wrapper: wrap({ highlight: null, xray: true }) }).result.current;
    const chamber = renderHook(() => usePartMaterials("rotaryChamber"), { wrapper: wrap({ highlight: null, xray: true }) }).result.current;
    expect(frame.get("plate").opacity).toBeLessThan(0.3);
    expect(chamber.rotor().opacity).toBe(1);
    const old = renderHook(() => usePartMaterials("landingGear"), { wrapper: wrap({ highlight: ["frame"], xray: false }) }).result.current;
    expect(old.ghosted).toBe(true);
    expect(old.get("gear").opacity).toBeCloseTo(0.09);
  });
});

describe("mode Monitor dan Inspect di Overview", () => {
  it("masuk Inspect di dalam widget Drone 3D: kontrol tampilan, pilih komponen, Escape bertahap, tanpa perintah hardware", () => {
    const { container } = renderOverview();
    // Mode tercatat di bingkai model di dalam widget, bukan di halaman.
    const ov = container.querySelector('[data-widget="drone"] .ov-model')!;
    expect(ov).toHaveAttribute("data-scene", "monitor");
    expect(viewer.last?.inspect).toBeUndefined();

    fireEvent.click(screen.getByRole("button", { name: "Inspeksi 3D" }));
    expect(ov).toHaveAttribute("data-scene", "inspect");
    expect(screen.getByRole("group", { name: "Kontrol inspeksi 3D" })).toBeInTheDocument();
    // Label terlihat ikut dalam nama aksesibel (layar sentuh tidak punya tooltip).
    expect(screen.getByRole("button", { name: "Urai komponen" })).toHaveTextContent("Urai");
    expect(viewer.last?.inspect?.armMotors).toBeNull();
    expect(viewer.last?.attitude).toEqual({ pitch: 2.5, roll: -1.2 });

    fireEvent.click(screen.getByRole("button", { name: "X-ray" }));
    fireEvent.click(screen.getByRole("button", { name: "Urai komponen" }));
    expect(screen.getByRole("button", { name: "X-ray" })).toHaveAttribute("aria-pressed", "true");
    expect(viewer.last?.inspect).toMatchObject({ xray: true, exploded: true });
    expect(screen.getByText(/Tampilan urai ilustratif/)).toBeInTheDocument();

    // Pilih dari daftar (setara klik di model): rincian kontekstual muncul.
    fireEvent.click(screen.getByRole("button", { name: "Magazine" }));
    expect(screen.getByText("Magazine benih")).toBeInTheDocument();
    expect(within(container.querySelector(".ov-inspect")! as HTMLElement).getByText("28 benih")).toBeInTheDocument();
    // Klik di model memanggil onSelect dari viewer.
    // Pemetaan belum terverifikasi: lengan terpilih tidak diberi nama motor, tanpa pemilih M1-M4.
    act(() => viewer.last!.inspect!.onSelect({ part: "arms", arm: 3 }));
    expect(viewer.last?.inspect?.selected).toEqual({ part: "arms", arm: 3 });
    expect(container.querySelector(".ov-inspect__title")).toHaveTextContent(/^Lengan$/);
    expect(screen.queryByRole("group", { name: "Pilih motor" })).not.toBeInTheDocument();

    const stage = container.querySelector(".ov-model")!;
    fireEvent.keyDown(stage, { key: "Escape" });
    expect(container.querySelector(".ov-inspect__title")).toBeNull();
    expect(ov).toHaveAttribute("data-scene", "inspect");
    fireEvent.keyDown(stage, { key: "Escape" });
    expect(ov).toHaveAttribute("data-scene", "monitor");
    expect(viewer.last?.inspect).toBeUndefined();
    expect(send).not.toHaveBeenCalled();
  });

  it("keyboard di area model memutar, zoom, dan reset kamera lewat api", () => {
    const { container } = renderOverview();
    fireEvent.click(screen.getByRole("button", { name: "Inspeksi 3D" }));
    const api = { reset: vi.fn(), zoom: vi.fn(), rotate: vi.fn(), focus: vi.fn() };
    viewer.last!.inspect!.apiRef.current = api;
    const view = container.querySelector(".ov-model__view")!;
    fireEvent.keyDown(view, { key: "ArrowRight" });
    fireEvent.keyDown(view, { key: "+" });
    fireEvent.keyDown(view, { key: "0" });
    expect(api.rotate).toHaveBeenCalledWith(Math.PI / 12, 0);
    expect(api.zoom).toHaveBeenCalledWith(1.25);
    expect(api.reset).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Rotary chamber" }));
    expect(api.focus).toHaveBeenCalledWith({ part: "rotaryChamber" });
  });

  it("Atur widget mengembalikan panggung ke Monitor agar dua mode seret tidak aktif bersamaan", () => {
    const { container } = renderOverview();
    fireEvent.click(screen.getByRole("button", { name: "Inspeksi 3D" }));
    fireEvent.click(screen.getByRole("button", { name: "Atur widget" }));
    expect(container.querySelector(".ov-model")).toHaveAttribute("data-scene", "monitor");
  });
});

describe("pembersihan seret widget", () => {
  const pointer = (type: string, init: Record<string, number>) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, { pointerId: 1, clientX: 0, clientY: 0, button: 0, ...init });
    return event;
  };

  it("pointercancel dan pindah halaman melepas semua pendengar window", () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const view = render(
      <MemoryRouter>
        <WidgetGrid editing />
      </MemoryRouter>,
    );
    const grip = screen.getByRole("button", { name: /^Pindahkan Daya/ });

    fireEvent.pointerDown(grip, { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    expect(view.container.querySelector('[data-widget="power"]')).toHaveAttribute("data-dragging");
    act(() => {
      window.dispatchEvent(pointer("pointercancel", {}));
    });
    expect(view.container.querySelector('[data-widget="power"]')).not.toHaveAttribute("data-dragging");

    fireEvent.pointerDown(grip, { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    const added = add.mock.calls.filter(([type]) => ["pointermove", "pointerup", "pointercancel", "blur"].includes(String(type))).map(([type, fn]) => [type, fn]);
    view.unmount();
    for (const [type, fn] of added) expect(remove).toHaveBeenCalledWith(type, fn);
    add.mockRestore();
    remove.mockRestore();
  });
});
