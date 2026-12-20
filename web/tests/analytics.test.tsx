import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { FlightHistoryPage } from "../src/pages/FlightHistoryPage";
import { AnalyticsPage } from "../src/pages/AnalyticsPage";
import { statsOf, summarizePeriod } from "../src/pages/analytics/periodStats";
import { useFlightLogStore, type FlightLogSession } from "../src/store/flightLogStore";
import { useDroneStore } from "../src/store/droneStore";
import type { DropRecord } from "../src/types";

// jsdom tidak punya ResizeObserver dan tata letak untuk Leaflet.
vi.mock("../src/components/map/DroneMap", () => ({ DroneMap: () => null }));
vi.mock("../src/hooks/useDropHistory", () => ({ useDropHistory: () => useDroneStore.getState().drops }));

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 2, 12, 0, 0);

function session(id: string, startedAt: number, minutes: number, alts: number[]): FlightLogSession {
  const endedAt = startedAt + minutes * 60_000;
  return {
    id,
    startedAt,
    endedAt,
    duration_s: minutes * 60,
    distance_km: 1.2,
    max_alt: Math.max(...alts),
    avg_speed: 3,
    seeds_start: 40,
    seeds_end: 30,
    seeds_dropped: 10,
    points: alts.map((alt, i) => ({ time: startedAt + i * 5000, lat: -6.9, lon: 107.6, alt, speed: 2 + i })),
  };
}

describe("statistik periode", () => {
  it("statistik kosong tanpa angka", () => {
    expect(statsOf([null, undefined, Number.NaN])).toEqual({ count: 0, avg: null, min: null, max: null });
    expect(statsOf([2, 4, null])).toEqual({ count: 2, avg: 3, min: 2, max: 4 });
  });

  it("memotong durasi pada batas periode dan menghitung drop dalam detik", () => {
    const sessions = [session("a", NOW - 25 * HOUR, 120, [5, 10]), session("b", NOW - 2 * HOUR, 30, [20, 30, 40])];
    const drops: DropRecord[] = [
      { time: (NOW - HOUR) / 1000, lat: null, lon: null, thrust: 70, duration: 1.5 },
      { time: (NOW - 30 * HOUR) / 1000, lat: null, lon: null, thrust: 70, duration: 1.5 },
    ];
    const day = summarizePeriod(sessions, drops, 1, NOW);
    expect(day.buckets).toHaveLength(24);
    expect(day.sessions).toBe(2);
    // Sesi "a" mulai 25 jam lalu selama 2 jam: hanya 1 jam yang masuk periode 1 hari.
    expect(day.flightSeconds).toBe(3600 + 1800);
    expect(day.drops).toBe(1);
    expect(day.alt).toEqual({ count: 3, avg: 30, min: 20, max: 40 });
    expect(day.lastUpdate).toBe(NOW - HOUR);

    const week = summarizePeriod(sessions, drops, 7, NOW);
    expect(week.buckets).toHaveLength(7);
    expect(week.flightSeconds).toBe(7200 + 1800);
    expect(week.drops).toBe(2);
    expect(week.buckets.reduce((sum, b) => sum + b.drops, 0)).toBe(2);
  });

  it("tanpa data: nol dan pembaruan terakhir kosong", () => {
    const empty = summarizePeriod([], [], 30, NOW);
    expect(empty.sessions).toBe(0);
    expect(empty.lastUpdate).toBeNull();
    expect(empty.buckets).toHaveLength(30);
  });
});

beforeEach(() => {
  useFlightLogStore.setState({ sessions: [], active: null });
  useDroneStore.setState({ drops: [], lastDrop: null, backendOnline: true });
});

const renderPage = (page: JSX.Element) => render(<MemoryRouter>{page}</MemoryRouter>);

describe("halaman riwayat terbang", () => {
  it("empty state menjelaskan alasan dan hapus nonaktif", () => {
    renderPage(<FlightHistoryPage />);
    expect(screen.getByRole("heading", { name: "Belum ada sesi terbang tersimpan" })).toBeInTheDocument();
    expect(screen.getByText(/drone armed dan GPS aktif/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hapus riwayat" })).toBeDisabled();
  });

  it("memilih sesi dan menghapus lewat dialog konfirmasi", () => {
    useFlightLogStore.setState({ sessions: [session("a", NOW - 3 * HOUR, 10, [5, 12]), session("b", NOW - 5 * HOUR, 20, [7])] });
    renderPage(<FlightHistoryPage />);
    // Sesi pertama terpilih otomatis; klik sesi kedua memindahkan pilihan.
    const [first, second] = screen.getAllByRole("button", { name: /\d{2}/, pressed: undefined }).filter((b) => b.classList.contains("fh-select"));
    expect(first).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(second);
    expect(second).toHaveAttribute("aria-pressed", "true");
    expect(first).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByRole("button", { name: "Hapus riwayat" }));
    expect(useFlightLogStore.getState().sessions).toHaveLength(2);
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Hapus riwayat" }));
    expect(useFlightLogStore.getState().sessions).toHaveLength(0);
  });
});

describe("halaman pengolahan data", () => {
  it("menyatakan backend historis belum tersedia dan tidak mengarang persentase benih", () => {
    renderPage(<AnalyticsPage />);
    expect(screen.getByText("Pengolahan historis di backend belum tersedia")).toBeInTheDocument();
    expect(screen.getByText("Belum tersedia")).toBeInTheDocument();
    expect(screen.getByText(/Tidak ada sesi terbang di browser ini dalam 7 hari terakhir/)).toBeInTheDocument();
    expect(screen.getByText(/tidak ada data di periode ini/)).toBeInTheDocument();
  });

  it("filter periode mengubah cakupan", () => {
    useFlightLogStore.setState({ sessions: [session("a", Date.now() - 3 * 24 * HOUR, 10, [5, 15])] });
    renderPage(<AnalyticsPage />);
    expect(screen.getByRole("button", { name: "7 hari" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("rowheader", { name: "Ketinggian" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "1 hari" }));
    expect(screen.queryByRole("rowheader", { name: "Ketinggian" })).not.toBeInTheDocument();
    expect(screen.getByText(/dalam 1 hari terakhir/)).toBeInTheDocument();
  });
});
