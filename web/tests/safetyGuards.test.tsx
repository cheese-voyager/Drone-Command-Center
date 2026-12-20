import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DropButton, HOLD_MS } from "../src/components/drop/DropButton";
import { dropBlockReason, dropGate } from "../src/components/drop/readiness";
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
  useDroneStore.setState({ status: null, client: null, error: null, stale: false, preflightDone: true });
});

afterEach(() => {
  vi.useRealTimers();
});

/** Menahan tombol drop selama ms (timer palsu harus aktif). */
async function holdDrop(ms = HOLD_MS) {
  const button = screen.getByRole("button", { name: "Tahan untuk drop" });
  fireEvent.pointerDown(button, { button: 0 });
  await act(async () => vi.advanceTimersByTimeAsync(ms));
  fireEvent.pointerUp(button);
}

describe("B5: drop dinonaktifkan saat Pixhawk terputus atau kesiapan tidak diketahui", () => {
  it("aturan", () => {
    expect(dropBlockReason(null)).toMatch(/belum ada telemetri/);
    expect(dropBlockReason({ ...ready, connected: false })).toBe("Pixhawk terputus.");
    expect(dropBlockReason({ ...ready, gps_fix: null } as DroneStatus)).toMatch(/gps 3d fix/);
    expect(dropBlockReason(ready)).toBeNull();
    // Cek yang diketahui gagal tidak memblokir; backend yang menolak.
    expect(dropBlockReason({ ...ready, gps_fix: 2 })).toBeNull();
  });

  it("telemetri basi dan preflight yang belum selesai juga mengunci", () => {
    expect(dropGate({ status: ready, stale: true, preflightDone: true })).toMatch(/basi/);
    expect(dropGate({ status: ready, stale: false, preflightDone: false })).toBe("Preflight belum selesai.");
    expect(dropGate({ status: ready, stale: false, preflightDone: true })).toBeNull();
  });

  it("preflight belum selesai: tombol terkunci dan mengarahkan ke preflight", () => {
    useDroneStore.setState({ status: ready, preflightDone: false });
    render(<DropButton />, { wrapper: MemoryRouter });
    expect(screen.getByRole("button", { name: "Tahan untuk drop" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "Buka preflight" })).toHaveAttribute("href", "/preflight");
  });
});

describe("tahan untuk drop", () => {
  const setup = () => {
    vi.useFakeTimers();
    const send = vi.fn(() => Promise.resolve({ time: 1, lat: null, lon: null, thrust: 70, duration: 1.5 }));
    useDroneStore.setState({ send: send as never, status: ready });
    render(<DropButton />);
    return send;
  };

  it("klik biasa tidak mengirim", async () => {
    const send = setup();
    fireEvent.click(screen.getByRole("button", { name: "Tahan untuk drop" }));
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(send).not.toHaveBeenCalled();
  });

  it("dilepas sebelum 1,5 detik membatalkan", async () => {
    const send = setup();
    await holdDrop(HOLD_MS - 1);
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(send).not.toHaveBeenCalled();
  });

  it("ditahan penuh mengirim tepat satu kali walau tetap ditahan", async () => {
    const send = setup();
    await holdDrop(HOLD_MS * 4);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("drop");
  });

  it("kursor keluar dari tombol membatalkan", async () => {
    const send = setup();
    const button = screen.getByRole("button", { name: "Tahan untuk drop" });
    fireEvent.pointerDown(button, { button: 0 });
    expect(screen.getByRole("button", { name: "Tahan terus" })).toBeInTheDocument();
    fireEvent.pointerLeave(button);
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(send).not.toHaveBeenCalled();
  });

  it("keyboard: pengulangan tombol tidak mengulang hitungan, keyup membatalkan", async () => {
    const send = setup();
    const button = screen.getByRole("button", { name: "Tahan untuk drop" });
    fireEvent.keyDown(button, { key: " " });
    await act(async () => vi.advanceTimersByTimeAsync(1000));
    fireEvent.keyUp(button, { key: " " });
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(send).not.toHaveBeenCalled();

    fireEvent.keyDown(button, { key: " " });
    await act(async () => vi.advanceTimersByTimeAsync(1000));
    fireEvent.keyDown(button, { key: " ", repeat: true });
    await act(async () => vi.advanceTimersByTimeAsync(500));
    fireEvent.keyDown(button, { key: " ", repeat: true });
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("Pixhawk terputus saat ditahan: tidak mengirim", async () => {
    const send = setup();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Tahan untuk drop" }), { button: 0 });
    await act(async () => vi.advanceTimersByTimeAsync(700));
    act(() => useDroneStore.setState({ status: { ...ready, connected: false } }));
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByText("Pixhawk terputus.")).toBeInTheDocument();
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
