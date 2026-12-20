import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DropControlPage } from "../src/pages/DropControlPage";
import { HOLD_MS } from "../src/components/drop/DropButton";
import { SeedPage } from "../src/pages/SeedPage";
import { dropReadiness } from "../src/components/drop/readiness";
import { CommandError } from "../src/api/droneMqtt";
import { useDroneStore } from "../src/store/droneStore";
import type { DroneStatus } from "../src/types";

// WebGL tidak ada di jsdom; model diuji terpisah di drone3d.test.tsx.
vi.mock("../src/components/drone3d/LazyDroneViewer", () => ({ LazyDroneViewer: () => <div data-testid="model" /> }));
vi.mock("../src/hooks/useDropHistory", () => ({ useDropHistory: () => [] }));

const status = {
  connected: true,
  gps_fix: 3,
  satellites: 9,
  mode: "AUTO",
  armed: false,
  battery: { remaining_percent: 80, low: false },
  seed: { loaded: 40, dropped: 12, remaining: 28 },
} as DroneStatus;

beforeEach(() => {
  useDroneStore.setState({ status: null, history: [], error: null, backendOnline: true, client: null, lastDrop: null, stale: false, preflightDone: true });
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

const renderPage = (page: JSX.Element) => render(<MemoryRouter>{page}</MemoryRouter>);

describe("kesiapan drop", () => {
  it("tanpa telemetri semua cek tidak diketahui, bukan gagal", () => {
    expect(dropReadiness(null).every((c) => c.ok === null)).toBe(true);
  });

  it("mengikuti telemetri", () => {
    const checks = dropReadiness({ ...status, connected: false, gps_fix: 2 });
    expect(checks.map((c) => c.ok)).toEqual([false, false, true, true]);
  });
});

describe("halaman drop benih", () => {
  it("sukses hanya setelah balasan backend, setelah tombol ditahan", async () => {
    vi.useFakeTimers();
    let resolve: (value: unknown) => void = () => undefined;
    const send = vi.fn(() => new Promise((r) => (resolve = r)));
    useDroneStore.setState({ status, send: send as never });
    renderPage(<DropControlPage />);

    expect(screen.getByText("Belum ada pengiriman.")).toBeInTheDocument();
    await holdDrop();
    expect(send).toHaveBeenCalledWith("drop");
    expect(screen.getByText("Menunggu balasan backend")).toBeInTheDocument();
    expect(screen.queryByText(/Dikonfirmasi backend/)).not.toBeInTheDocument();

    await act(async () => resolve({ time: 1_700_000_000, lat: null, lon: null, thrust: 70, duration: 1.5 }));
    expect(screen.getByText(/Dikonfirmasi backend .*thrust 70%, durasi 1.5 s/)).toBeInTheDocument();
  });

  it("penolakan backend ditampilkan dengan teks yang terbaca", async () => {
    vi.useFakeTimers();
    const send = vi.fn(() => Promise.reject(new CommandError("not_enough_seeds", "x")));
    useDroneStore.setState({ status, send: send as never });
    renderPage(<DropControlPage />);
    await holdDrop();
    expect(screen.getByText("Ditolak: Benih tidak cukup, isi dulu benihnya")).toBeInTheDocument();
  });

  it("kontrol dan riwayat tampil bersamaan dalam satu layar, model diberi keterangan ilustrasi", () => {
    useDroneStore.setState({ status });
    renderPage(<DropControlPage />);
    expect(screen.getByText(/bukan posisi benih/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan pengaturan drop" })).toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ringkasan drop" })).toBeInTheDocument();
    expect(screen.getAllByText("Belum ada drop.").length).toBeGreaterThan(0);
    expect(screen.getByText("Siap drop")).toBeInTheDocument();
  });
});

describe("halaman benih", () => {
  it("angka aktual dari telemetri dan ilustrasi dibedakan", () => {
    useDroneStore.setState({ status });
    renderPage(<SeedPage />);
    expect(screen.getByText("28")).toBeInTheDocument();
    expect(screen.getByText("40")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Sisa").nextElementSibling).toHaveTextContent(/^70%$/);
    expect(screen.getByText(/bukan sensor magazine/)).toBeInTheDocument();
    expect(screen.getByText(/bukan posisi benih/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Muat benih" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ekspor PDF" })).toBeInTheDocument();
  });

  it("tanpa data tidak menampilkan angka", () => {
    renderPage(<SeedPage />);
    expect(screen.getByText("data tidak tersedia")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Kapasitas belum diketahui" })).toBeInTheDocument();
  });
});
