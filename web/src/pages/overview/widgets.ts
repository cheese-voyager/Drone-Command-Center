/**
 * Katalog widget Overview yang bisa dipilih operator. Kartu drone dan peta tidak ada di sini:
 * keduanya tetap. Urutan array = urutan tampil. `span` adalah lebar di grid 12 kolom (desktop),
 * disesuaikan dengan isi: satu nilai instrumen sempit, data majemuk lebar.
 */
export type OverviewWidgetId =
  | "speed"
  | "altitude"
  | "heading"
  | "gps"
  | "battery"
  | "seed"
  | "attitude"
  | "drop"
  | "motors"
  | "system"
  | "weather";

export interface OverviewWidgetDef {
  id: OverviewWidgetId;
  label: string;
  hint: string;
  span: 3 | 4 | 6 | 8;
  /** Path ikon (stroke 1.8, viewBox 24) untuk tombol di Pengaturan. */
  icon: string;
}

export const OVERVIEW_WIDGETS: readonly OverviewWidgetDef[] = [
  { id: "speed", label: "Kecepatan", hint: "Kecepatan dan rata-rata", span: 3, icon: "M4 17a8 8 0 1 1 16 0M12 17l4-5M7 17h.01M17 17h.01" },
  { id: "altitude", label: "Ketinggian", hint: "Tinggi di atas titik lepas", span: 3, icon: "M12 20V5M6 11l6-6 6 6M5 20h14" },
  { id: "heading", label: "Heading", hint: "Kompas arah hadap", span: 3, icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z" },
  { id: "gps", label: "GPS", hint: "Jenis fix dan jumlah satelit", span: 3, icon: "M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10zM12 8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" },
  { id: "battery", label: "Daya", hint: "Baterai, tegangan, arus, estimasi", span: 6, icon: "M3 9h15v6H3zM18 11h3v2h-3zM6 11v2M9 11v2" },
  { id: "seed", label: "Benih", hint: "Dimuat, ditebar, tersisa", span: 6, icon: "M12 21c-4-2-6-5-6-8 0-3 2-6 6-9 4 3 6 6 6 9 0 3-2 6-6 8zM12 8v13" },
  { id: "attitude", label: "Attitude IMU", hint: "Pitch, roll, yaw", span: 3, icon: "M3 12h18M12 4v16M7 8l-3 4 3 4M17 8l3 4-3 4" },
  { id: "drop", label: "Drop terakhir", hint: "Waktu dan titik drop terakhir", span: 3, icon: "M12 3v12M7 11l5 5 5-5M5 20h14" },
  { id: "motors", label: "Output motor", hint: "Persen output tiap motor", span: 6, icon: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v4M12 17v4M3 12h4M17 12h4" },
  { id: "system", label: "Status sistem", hint: "Backend, telemetri, mode terbang", span: 4, icon: "M4 6h16v5H4zM4 13h16v5H4zM8 8.5h.01M8 15.5h.01" },
  { id: "weather", label: "Cuaca", hint: "Prakiraan BMKG di lokasi", span: 8, icon: "M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8.5a4.8 4.8 0 0 1 0 9.5z" },
] as const;

/** Widget yang tampil: semua kecuali yang disembunyikan, sesuai urutan katalog. */
export function visibleWidgets(hidden: readonly string[]): OverviewWidgetDef[] {
  return OVERVIEW_WIDGETS.filter((widget) => !hidden.includes(widget.id));
}
