import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import { ThrusterTestPage } from "../src/pages/ThrusterTestPage";
import { BatteryPage } from "../src/pages/BatteryPage";
import { MOTOR_ARM, armsForTarget } from "../src/pages/thruster/motorLayout";
import { CommandError } from "../src/api/droneMqtt";
import { useDroneStore } from "../src/store/droneStore";
import type { DroneStatus } from "../src/types";

// WebGL tidak ada di jsdom: viewer diganti daftar label agar konten label tetap teruji.
vi.mock("../src/components/drone3d/LazyDroneViewer", () => ({
  LazyDroneViewer: ({ armLabels, armFocus }: { armLabels?: { arm: number; content: ReactNode }[]; armFocus?: number[] }) => (
    <div data-testid="model" data-focus={armFocus?.join(",") ?? ""}>
      {armLabels?.map((l) => <div key={l.arm}>{l.content}</div>)}
    </div>
  ),
}));

const status = {
  connected: true,
  armed: false,
  mode: "STABILIZE",
  voltage: 15.62,
  current: 2.4,
  motors: [
    { id: 1, pwm: 1100, percent: 10 },
    { id: 2, pwm: 1000, percent: 0 },
    { id: 3, pwm: 1000, percent: 0 },
    { id: 4, pwm: 1000, percent: 0 },
  ],
  battery: { capacity_mah: 5000, used_mah: 1250, remaining_mah: 3750, remaining_percent: 75, avg_current: 2.1, estimated_minutes_left: 107, low: false },
} as DroneStatus;

beforeEach(() => {
  useDroneStore.setState({ status: null, history: [], error: null, backendOnline: true, client: null });
});

const renderPage = (page: JSX.Element) => render(<MemoryRouter>{page}</MemoryRouter>);

describe("pemetaan motor", () => {
  it("target ke lengan", () => {
    expect(armsForTarget("seeder")).toBeNull();
    expect(armsForTarget("all_motors")).toEqual([0, 1, 2, 3]);
    expect(armsForTarget("motor_2")).toEqual([MOTOR_ARM[2]]);
    expect(new Set(Object.values(MOTOR_ARM)).size).toBe(4);
  });
});

describe("halaman tes motor", () => {
  it("tanpa telemetri: izin dan arm tidak diketahui, label motor tanpa angka", () => {
    renderPage(<ThrusterTestPage />);
    expect(screen.getByText("Izin tes motor tidak diketahui")).toBeInTheDocument();
    expect(screen.getByText("Arm tidak diketahui")).toBeInTheDocument();
    expect(screen.getAllByText("tidak ada data")).toHaveLength(4);
    expect(screen.getByText("Belum ada data motor dari Pixhawk.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Stop darurat" })).toBeInTheDocument();
    expect(screen.getByText(/Posisi motor pada lengan adalah asumsi/)).toBeInTheDocument();
  });

  it("armed menolak tes motor", () => {
    useDroneStore.setState({ status: { ...status, armed: true } });
    renderPage(<ThrusterTestPage />);
    expect(screen.getByText("Tes motor ditolak: drone ARMED")).toBeInTheDocument();
  });

  it("memilih motor menyorot lengan dan baris; payload tes tidak berubah", async () => {
    const send = vi.fn(() => Promise.resolve({ target: "motor_1", thrust: 20, duration: 2, pwm: 1200, total_duration: null }));
    useDroneStore.setState({ status, send: send as never });
    renderPage(<ThrusterTestPage />);
    expect(screen.getByText("10%")).toBeInTheDocument();
    expect(screen.getByText("PWM 1100")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Target"), { target: { value: "motor_1" } });
    expect(screen.getByTestId("model")).toHaveAttribute("data-focus", String(MOTOR_ARM[1]));
    const row = screen.getByRole("rowheader", { name: "M1" }).closest("tr")!;
    expect(row).toHaveAttribute("data-active", "true");

    fireEvent.click(screen.getByLabelText(/Baling-baling sudah dilepas/));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Jalankan tes" }));
    });
    expect(send).toHaveBeenCalledWith("thruster-test", { target: "motor_1", thrust_percent: 20, duration_s: 2 });
    expect(screen.getByText(/Diterima backend: Motor 1, 20% selama 2 s\. Pastikan putaran dari output motor/)).toBeInTheDocument();
  });

  it("penolakan backend ditampilkan dengan teks terbaca", async () => {
    const send = vi.fn(() => Promise.reject(new CommandError("drone_armed", "x")));
    useDroneStore.setState({ status, send: send as never });
    renderPage(<ThrusterTestPage />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Jalankan tes" }));
    });
    expect(screen.getByText("Ditolak: Tes motor hanya boleh saat drone disarm")).toBeInTheDocument();
  });
});

describe("halaman baterai", () => {
  it("memisahkan data terukur dan hitungan", () => {
    useDroneStore.setState({ status });
    renderPage(<BatteryPage />);
    expect(screen.getByText("75")).toBeInTheDocument();
    const measured = screen.getByRole("heading", { name: "Terukur" }).closest("section")!;
    expect(within(measured).getByText("15.62")).toBeInTheDocument();
    expect(within(measured).getByText("2.4")).toBeInTheDocument();
    const computed = screen.getByRole("heading", { name: "Estimasi" }).closest("section")!;
    expect(within(computed).getByText("Terpakai").nextElementSibling).toHaveTextContent(/^1250 mAh$/);
    expect(within(computed).getByText("Kapasitas (diisi manual)").nextElementSibling).toHaveTextContent(/^5000 mAh$/);
    expect(screen.getByText("1 jam 47 mnt")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ekspor PDF" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Simpan dan reset hitungan" })).toBeInTheDocument();
  });

  it("peringatan baterai rendah", () => {
    useDroneStore.setState({ status: { ...status, battery: { ...status.battery, remaining_percent: 18, low: true } } });
    renderPage(<BatteryPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Baterai rendah: sisa 18%");
  });

  it("tanpa data tidak menampilkan angka", () => {
    renderPage(<BatteryPage />);
    expect(screen.getByText("Data tidak tersedia")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Kapasitas belum diketahui" })).toBeInTheDocument();
  });
});
