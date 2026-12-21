import { beforeEach, describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { OverviewAlert } from "../src/pages/overview/OverviewAlert";
import { HeroStatus } from "../src/pages/overview/widgets";
import { useDroneStore } from "../src/store/droneStore";
import type { LinkSnapshot } from "../src/components/layout/linkHealth";
import type { DroneStatus } from "../src/types";
import { assessDrone, interpretAttitude, interpretBattery, interpretGps, interpretMotors, interpretSeed } from "../src/utils/interpret";

const battery = (remaining_percent: number, extra: Partial<DroneStatus["battery"]> = {}): DroneStatus["battery"] => ({
  capacity_mah: 10000,
  used_mah: 10000 - remaining_percent * 100,
  remaining_mah: remaining_percent * 100,
  remaining_percent,
  avg_current: 20,
  estimated_minutes_left: 10,
  low: false,
  ...extra,
});

const link: LinkSnapshot = { error: null, connecting: false, client: true, backendOnline: true, hasStatus: true, pixhawk: true, armed: false, stale: false, lastStatusAt: 1 };

const healthy: DroneStatus = {
  connected: true,
  mode: "LOITER",
  armed: false,
  lat: -6.9,
  lon: 107.6,
  alt: 0,
  pitch: 1,
  roll: 1,
  yaw: 90,
  speed: 0,
  voltage: 24.6,
  current: 2,
  gps_fix: 3,
  satellites: 12,
  motors: [1, 2, 3, 4].map((id) => ({ id, pwm: 1100, percent: 0 })),
  battery: battery(80),
  seed: { loaded: 40, dropped: 5, remaining: 35 },
  avg_speed: 0,
};

describe("interpretasi baterai", () => {
  it("baterai 20% berarti segera kembali dan mendarat", () => {
    const result = interpretBattery(battery(20));
    expect(result.tone).toBe("danger");
    expect(result.detail).toMatch(/kembali/);
    expect(result.detail).toMatch(/mendarat/);
  });

  it("tingkat berjenjang: baik, separuh, menipis, rendah, kritis", () => {
    expect(interpretBattery(battery(85)).tone).toBe("ok");
    expect(interpretBattery(battery(55)).tone).toBe("warn");
    expect(interpretBattery(battery(35)).tone).toBe("warn");
    expect(interpretBattery(battery(22)).tone).toBe("danger");
    expect(interpretBattery(battery(10)).headline).toBe("Baterai kritis");
  });

  it("flag low dari backend dan estimasi waktu singkat selalu bahaya", () => {
    expect(interpretBattery(battery(60, { low: true })).tone).toBe("danger");
    expect(interpretBattery(battery(60, { estimated_minutes_left: 2 })).tone).toBe("danger");
  });

  it("tanpa data = tidak diketahui, bukan status palsu", () => {
    expect(interpretBattery(null).tone).toBe("offline");
  });
});

describe("interpretasi sensor lain", () => {
  it("GPS", () => {
    expect(interpretGps(null, null).tone).toBe("offline");
    expect(interpretGps(1, 0).tone).toBe("danger");
    expect(interpretGps(2, 9).tone).toBe("warn");
    expect(interpretGps(3, 5).tone).toBe("warn");
    expect(interpretGps(3, 12).tone).toBe("ok");
  });

  it("benih", () => {
    expect(interpretSeed({ loaded: 40, dropped: 40, remaining: 0 }).tone).toBe("danger");
    expect(interpretSeed({ loaded: 40, dropped: 36, remaining: 4 }).tone).toBe("warn");
    expect(interpretSeed({ loaded: 40, dropped: 5, remaining: 35 }).tone).toBe("ok");
  });

  it("motor dan attitude", () => {
    const motors = (values: number[]) => values.map((percent, i) => ({ id: i + 1, pwm: 1500, percent }));
    expect(interpretMotors(motors([0, 0, 0, 0])).tone).toBe("info");
    expect(interpretMotors(motors([50, 52, 51, 49])).tone).toBe("ok");
    expect(interpretMotors(motors([30, 70, 50, 50])).tone).toBe("warn");
    expect(interpretMotors(motors([95, 90, 92, 91])).tone).toBe("danger");
    expect(interpretAttitude(3, -2).tone).toBe("ok");
    expect(interpretAttitude(30, 0).tone).toBe("warn");
    expect(interpretAttitude(0, -50).tone).toBe("danger");
  });
});

describe("penilaian keseluruhan", () => {
  it("semua normal", () => {
    const result = assessDrone(healthy, link);
    expect(result.tone).toBe("ok");
    expect(result.headline).toBe("Semua sistem normal");
  });

  it("temuan terparah menentukan status dan tindakan diurutkan", () => {
    const result = assessDrone({ ...healthy, battery: battery(20), seed: { loaded: 40, dropped: 36, remaining: 4 } }, link);
    expect(result.tone).toBe("danger");
    expect(result.actions[0]).toMatch(/^Baterai/);
    expect(result.actions.length).toBeGreaterThan(1);
  });

  it("tanpa telemetri tidak mengaku aman", () => {
    expect(assessDrone(null, { ...link, hasStatus: false }).tone).not.toBe("ok");
  });
});

describe("ringkasan Overview", () => {
  beforeEach(() => {
    useDroneStore.setState({ status: null, client: null, backendOnline: false, stale: false, error: null, connecting: false, lastStatusAt: 0 });
  });

  it("baris peringatan: kosong saat normal, galat koneksi didahulukan", () => {
    useDroneStore.setState({ status: healthy, client: {} as never, backendOnline: true, lastStatusAt: Date.now() });
    const { container } = render(<OverviewAlert />);
    expect(container).toBeEmptyDOMElement();
    act(() => useDroneStore.setState({ status: { ...healthy, battery: battery(20) }, error: "timeout" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Koneksi ke backend gagal: timeout");
  });

  it("menampilkan kondisi keseluruhan dan tindakan baterai rendah", () => {
    useDroneStore.setState({ status: { ...healthy, battery: battery(20) }, client: {} as never, backendOnline: true, lastStatusAt: Date.now() });
    render(
      <MemoryRouter>
        <OverviewAlert />
        <HeroStatus />
      </MemoryRouter>,
    );
    expect(screen.getByText("Tindakan segera diperlukan")).toBeInTheDocument();
    expect(screen.getByText(/Baterai: Baterai rendah/)).toBeInTheDocument();
  });
});
