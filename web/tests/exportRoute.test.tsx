import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import * as XLSX from "xlsx";
import { DropPointTable, RouteTable } from "../src/components/map/RouteTables";
import { useSettingsStore } from "../src/store/settingsStore";
import type { FlightLogSession } from "../src/store/flightLogStore";
import type { DropRecord, TelemetrySample } from "../src/types";
import { flightPathFromHistory } from "../src/utils/flight";
import { exportDrops, exportFlight, exportSessions } from "../src/utils/reports";

// Build Node jsPDF menulis berkas ke disk saat save(); tangkap isinya di memori.
const pdfs = vi.hoisted(() => [] as { name: string; body: string }[]);
vi.mock("jspdf", async (original) => {
  const real = await original<typeof import("jspdf")>();
  return {
    ...real,
    jsPDF: function (...args: ConstructorParameters<typeof real.jsPDF>) {
      const doc = new real.jsPDF(...args);
      doc.save = ((name: string) => void pdfs.push({ name, body: doc.output() })) as never;
      return doc;
    },
  };
});

const sample = (i: number, over: Partial<TelemetrySample> = {}): TelemetrySample => ({
  time: 1_700_000_000_000 + i * 1000, lat: -6.9 + i * 0.0001, lon: 107.6, alt: 10 + i, speed: 3, yaw: 90, voltage: 16, current: 10, battery: 80,
  satellites: 12, gps_fix: 3, mode: 'AUTO, "uji"', armed: true, motors: null, seed_remaining: 40, ...over,
});
const history = [sample(0), sample(1, { lat: null, lon: null }), sample(2)];
const drops: DropRecord[] = [{ time: 1_700_000_001, lat: -6.9, lon: 107.6, thrust: 70, duration: 1.5 }];
const session: FlightLogSession = { id: "s1", startedAt: 1_700_000_000_000, endedAt: 1_700_000_060_000, duration_s: 60, distance_km: 0.5, max_alt: 12, avg_speed: 3, seeds_start: 40, seeds_end: 38, seeds_dropped: 2, points: [] };

let saved: { name: string; blob: Blob } | null = null;
const read = (blob: Blob) =>
  new Promise<Uint8Array>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.readAsArrayBuffer(blob);
  });
const text = async () => new TextDecoder("utf-8", { ignoreBOM: true }).decode(await read(saved!.blob));

beforeEach(() => {
  saved = null;
  useSettingsStore.setState({ dummyMode: false });
  let blob: Blob;
  URL.createObjectURL = vi.fn((b: Blob) => ((blob = b), "blob:x"));
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    saved = { name: this.download, blob };
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  useSettingsStore.setState({ dummyMode: false });
});

describe("ekspor", () => {
  it("CSV telemetri: BOM, kolom rata, dan tanda kutip aman saat dibaca ulang", async () => {
    exportFlight.csv(history, drops);
    expect(saved!.name).toMatch(/^telemetri-.*\.csv$/);
    const csv = await text();
    expect(csv.startsWith("\uFEFF")).toBe(true);
    const rows = XLSX.utils.sheet_to_json<string[]>(XLSX.read(csv.slice(1), { type: "string", raw: true }).Sheets.Sheet1, { header: 1 });
    expect(rows).toHaveLength(4);
    expect(rows[1][0]).toBe("2023-11-14T22:13:20.000Z");
    expect(rows[1][1]).toBe("-6.900000");
    expect(rows[1][11]).toBe('AUTO, "uji"');
    expect(rows[1][14]).toBe("drone");
  });

  it("JSON memuat metadata, telemetri, dan titik drop", async () => {
    exportFlight.json(history, drops);
    const data = JSON.parse(await text());
    expect(data.metadata).toMatchObject({ title: "Laporan Penerbangan", simulated: false });
    expect(Date.parse(data.metadata.exported_at)).not.toBeNaN();
    expect(data.telemetry_samples).toHaveLength(3);
    expect(data.drops[0].time).toBe("2023-11-14T22:13:21.000Z");
    expect(data.summary.points).toBe(2);
  });

  it("Excel dapat dibuka kembali dan berisi telemetri serta metadata", async () => {
    exportFlight.excel(history, drops);
    const book = XLSX.read(await read(saved!.blob), { type: "array" });
    expect(book.SheetNames).toEqual(["Ringkasan", "Jalur", "Telemetri", "Titik Drop", "Koordinat Drop", "Info"]);
    expect(XLSX.utils.sheet_to_json(book.Sheets.Telemetri)).toHaveLength(3);
  });

  it("data simulasi ditandai di nama dan isi; riwayat terbang nyata tidak", async () => {
    useSettingsStore.setState({ dummyMode: true });
    exportDrops.json(drops);
    expect(saved!.name).toMatch(/^SIMULASI-/);
    expect(JSON.parse(await text()).metadata.simulated).toBe(true);
    exportDrops.csv(drops);
    expect((await text()).trim().split("\n")[1]).toMatch(/simulasi$/);
    exportSessions.json([session]);
    expect(saved!.name).toMatch(/^riwayat-penerbangan-/);
    expect(JSON.parse(await text()).flight_sessions[0].duration_s).toBe(60);
  });

  it("PDF riwayat terbang dan jalur valid serta menyebut sumber data", () => {
    exportSessions.pdf([session]);
    useSettingsStore.setState({ dummyMode: true });
    exportFlight.pdf(history, drops);
    expect(pdfs.map((p) => p.name.replace(/\d.*/, ""))).toEqual(["riwayat-penerbangan-", "SIMULASI-jalur-terbang-"]);
    for (const pdf of pdfs) expect(pdf.body).toMatch(/^%PDF-[\s\S]*%%EOF\s*$/);
    expect(pdfs[0].body).toContain("Telemetri drone");
    expect(pdfs[1].body).toContain("SIMULASI, bukan data drone");
  });
});

describe("informasi rute", () => {
  it("tabel memakai titik yang sama dengan peta: terbaru dulu, tanpa sampel tanpa GPS", () => {
    render(<RouteTable points={flightPathFromHistory(history)} />);
    expect(screen.getByText("2 titik rute")).toBeInTheDocument();
    const [, first] = screen.getAllByRole("row");
    expect(within(first).getAllByRole("cell").map((c) => c.textContent)).toEqual(["2", "05:13:22", "-6.899800", "107.600000", "12.0 m", "3.0 m/s"]);
  });

  it("dibagi per halaman, terbaru dulu, dan tidak keluar dari rentang saat data menyusut", () => {
    const path = flightPathFromHistory(Array.from({ length: 12 }, (_, i) => sample(i)));
    const { rerender } = render(<RouteTable points={path} />);
    expect(screen.getAllByRole("row")).toHaveLength(6);
    expect(screen.getByRole("button", { name: "Sebelumnya" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));
    fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));
    expect(screen.getByText("11-12 dari 12")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Berikutnya" })).toBeDisabled();
    rerender(<RouteTable points={path.slice(0, 7)} />);
    expect(screen.getByText("6-7 dari 7")).toBeInTheDocument();
  });

  it("tanpa data tidak mengarang angka", () => {
    render(<RouteTable points={[]} />);
    render(<DropPointTable drops={[]} />);
    expect(screen.getByText(/Belum ada titik rute/)).toBeInTheDocument();
    expect(screen.getByText("Belum ada titik drop.")).toBeInTheDocument();
  });
});
