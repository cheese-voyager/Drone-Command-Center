import { GROUND_OFFSET, armTip } from "./geometry";

/** Satu titik yang bisa diklik di model. `id` adalah tujuan halaman penjelasan (/komponen/:id). */
export interface DroneHotspot {
  /** Kunci unik titik. */
  key: string;
  /** Id komponen, dipakai sebagai tujuan halaman. */
  id: ComponentId;
  label: string;
  /** Posisi dunia (satuan 100 mm). */
  position: [number, number, number];
  /** true bila posisi di model adalah perkiraan, bukan hasil pengukuran drone asli. */
  estimated?: boolean;
}

export type ComponentId = "baterai" | "benih" | "drop" | "motor";

const toWorldY = (mmFromOrigin: number) => (GROUND_OFFSET + mmFromOrigin) / 100;

/*
 * Posisi titik mengikuti bagian model yang sudah ada (magazine, rotary chamber, ujung lengan).
 * Baterai TIDAK ada di model karena render CAD tidak memuatnya, jadi titiknya perkiraan.
 * TODO: ganti BATTERY_POSITION dengan letak baterai drone sungguhan begitu posisinya dikirim tim.
 */
const BATTERY_POSITION: [number, number, number] = [0, toWorldY(-5) + 0.35, 0];

export const DRONE_HOTSPOTS: readonly DroneHotspot[] = [
  { key: "baterai", id: "baterai", label: "Baterai", position: BATTERY_POSITION, estimated: true },
  { key: "benih", id: "benih", label: "Benih", position: [-0.45, toWorldY(-79), 0.3] },
  { key: "drop", id: "drop", label: "Drop", position: [0.2, toWorldY(-141), 0.2] },
  ...[0, 1, 2, 3].map((arm) => ({ key: `motor-${arm + 1}`, id: "motor" as const, label: `Motor ${arm + 1}`, position: armTip(arm) })),
];

/** Komponen yang punya halaman penjelasan, urutan sama dengan tombol di bawah kartu drone. */
export const COMPONENT_LINKS: readonly { id: ComponentId; label: string }[] = [
  { id: "baterai", label: "Baterai" },
  { id: "benih", label: "Benih" },
  { id: "drop", label: "Drop" },
  { id: "motor", label: "Motor" },
];
