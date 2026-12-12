import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { DropButton } from "../src/components/drop/DropButton";
import { dropBlockReason } from "../src/components/drop/readiness";
import { ThrusterTestForm, motorTestBlockReason } from "../src/components/thruster/ThrusterTestForm";
import { EmergencyStopButton } from "../src/components/thruster/EmergencyStopButton";
import { useDroneStore } from "../src/store/droneStore";
import type { DroneStatus } from "../src/types";

const ready = {
  connected: true,
  armed: false,
  gps_fix: 3,
  satellites: 12,
  battery: { remaining_percent: 80, low: false },
  seed: { loaded: 40, dropped: 0, remaining: 40 },
} as DroneStatus;

beforeEach(() => {
  useDroneStore.setState({ status: null, client: null, error: null });
});

describe("B5: drop dinonaktifkan saat Pixhawk terputus atau kesiapan tidak diketahui", () => {
  it("aturan", () => {
    expect(dropBlockReason(null)).toMatch(/belum ada telemetri/);
    expect(dropBlockReason({ ...ready, connected: false })).toBe("Pixhawk terputus.");
    expect(dropBlockReason({ ...ready, gps_fix: null } as DroneStatus)).toMatch(/gps 3d fix/);
    expect(dropBlockReason(ready)).toBeNull();
    // Cek yang diketahui gagal tidak memblokir; backend yang menolak.
    expect(dropBlockReason({ ...ready, gps_fix: 2 })).toBeNull();
  });

  it("tombol nonaktif dengan alasan, aktif saat siap dan tetap meminta konfirmasi", async () => {
    const send = vi.fn(() => Promise.resolve({ time: 1, lat: null, lon: null, thrust: 70, duration: 1.5 }));
    useDroneStore.setState({ send: send as never, status: { ...ready, connected: false } });
    const { rerender } = render(<DropButton />);
    expect(screen.getByRole("button", { name: "Drop sekarang" })).toBeDisabled();
    expect(screen.getByText("Pixhawk terputus.")).toBeInTheDocument();

    useDroneStore.setState({ status: ready });
    rerender(<DropButton />);
    const button = screen.getByRole("button", { name: "Drop sekarang" });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(send).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Jalankan drop" }));
    });
    expect(send).toHaveBeenCalledWith("drop");
  });

  it("tidak mengirim bila Pixhawk terputus saat dialog terbuka", async () => {
    const send = vi.fn();
    useDroneStore.setState({ send: send as never, status: ready });
    render(<DropButton />);
    fireEvent.click(screen.getByRole("button", { name: "Drop sekarang" }));
    act(() => useDroneStore.setState({ status: { ...ready, connected: false } }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Jalankan drop" }));
    });
    expect(send).not.toHaveBeenCalled();
  });
});

describe("B6: tes motor diblokir saat armed, status tidak diketahui, atau baling-baling belum dikonfirmasi", () => {
  it("aturan", () => {
    expect(motorTestBlockReason("seeder", null, false)).toBeNull();
    expect(motorTestBlockReason("motor_1", null, true)).toMatch(/tidak diketahui/);
    expect(motorTestBlockReason("motor_1", true, true)).toMatch(/ARMED/);
    expect(motorTestBlockReason("all_motors", false, false)).toMatch(/baling-baling/);
    expect(motorTestBlockReason("motor_4", false, true)).toBeNull();
  });

  it("form: armed memblokir walau baling-baling dicentang", () => {
    useDroneStore.setState({ status: { ...ready, armed: true } });
    render(<ThrusterTestForm />);
    fireEvent.change(screen.getByLabelText("Target"), { target: { value: "motor_2" } });
    fireEvent.click(screen.getByLabelText(/Baling-baling sudah dilepas/));
    expect(screen.getByRole("button", { name: "Jalankan tes" })).toBeDisabled();
    expect(screen.getByText(/Drone ARMED/)).toBeInTheDocument();
  });

  it("form: thruster penebar tidak memerlukan konfirmasi baling-baling", () => {
    render(<ThrusterTestForm />);
    expect(screen.queryByLabelText(/Baling-baling sudah dilepas/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Jalankan tes" })).toBeEnabled();
  });
});

describe("B7: stop darurat selalu tersedia dan jujur saat gagal", () => {
  it("tidak pernah disabled, bahkan saat mengirim", async () => {
    let resolve: (v: unknown) => void = () => undefined;
    const send = vi.fn(() => new Promise((r) => (resolve = r)));
    useDroneStore.setState({ send: send as never });
    render(<EmergencyStopButton />);
    fireEvent.click(screen.getByRole("button", { name: "Stop darurat" }));
    const sending = screen.getByRole("button", { name: "Mengirim stop" });
    expect(sending).toBeEnabled();
    fireEvent.click(sending);
    expect(send).toHaveBeenCalledTimes(2);
    await act(async () => resolve({ stopped: true }));
    expect(screen.getByRole("button", { name: "Stop terkirim" })).toBeEnabled();
  });

  it("gagal kirim: label dan pengumuman menyebut kegagalan", async () => {
    // Store asli melempar error ini saat klien MQTT belum ada.
    useDroneStore.setState({ client: null, send: useDroneStore.getInitialState().send });
    render(<EmergencyStopButton />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Stop darurat" }));
    });
    expect(screen.getByRole("button", { name: "Stop gagal, ulangi" })).toBeEnabled();
    expect(screen.getByRole("alert")).toHaveTextContent(/gagal terkirim \(Koneksi drone belum siap\)\. Putuskan daya secara manual/);
  });

  it("terkirim tanpa konfirmasi Pixhawk tidak diklaim berhasil", async () => {
    useDroneStore.setState({ send: vi.fn(() => Promise.resolve({ stopped: false })) as never });
    render(<EmergencyStopButton />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Stop darurat" }));
    });
    expect(screen.getByRole("button", { name: "Stop tak terkonfirmasi" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/tidak mengonfirmasi/);
  });
});
