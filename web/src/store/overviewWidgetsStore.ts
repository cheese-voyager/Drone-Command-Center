import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type WidgetId = "drone" | "map" | "flight" | "power" | "seed" | "system" | "motors" | "attitude" | "weather" | "trend" | "drops";
export type WidgetSize = "s" | "m" | "l";

export interface WidgetSlot {
  id: WidgetId;
  size: WidgetSize;
  visible: boolean;
}

interface WidgetMeta {
  title: string;
  sizes: WidgetSize[];
  /** Status kritis: boleh dipindah dan diubah ukuran, tidak boleh disembunyikan. */
  locked?: boolean;
}

export const WIDGET_META: Record<WidgetId, WidgetMeta> = {
  drone: { title: "Drone 3D", sizes: ["m", "l"] },
  map: { title: "Peta", sizes: ["m", "l"] },
  flight: { title: "Penerbangan", sizes: ["s", "m"] },
  power: { title: "Daya", sizes: ["s", "m"] },
  seed: { title: "Benih", sizes: ["s", "m"] },
  system: { title: "Status sistem", sizes: ["s", "m"], locked: true },
  motors: { title: "Output motor", sizes: ["s", "m", "l"] },
  attitude: { title: "Attitude IMU", sizes: ["s"] },
  weather: { title: "Cuaca", sizes: ["m", "l"] },
  trend: { title: "Tren ketinggian", sizes: ["m", "l"] },
  drops: { title: "Drop terakhir", sizes: ["s", "m"] },
};

export const SIZE_LABEL: Record<WidgetSize, string> = { s: "Kecil", m: "Sedang", l: "Lebar" };

/**
 * Grid 12 kolom, setiap baris penuh: drone + peta (6 + 6), penerbangan + status + benih (6 + 3 + 3),
 * daya + cuaca (6 + 6), motor + drop + attitude (6 + 3 + 3). Tren menunggu ditambahkan.
 */
export const DEFAULT_LAYOUT: WidgetSlot[] = [
  { id: "drone", size: "m", visible: true },
  { id: "map", size: "m", visible: true },
  { id: "flight", size: "m", visible: true },
  { id: "system", size: "s", visible: true },
  { id: "seed", size: "s", visible: true },
  { id: "power", size: "m", visible: true },
  { id: "weather", size: "m", visible: true },
  { id: "motors", size: "m", visible: true },
  { id: "drops", size: "s", visible: true },
  { id: "attitude", size: "s", visible: true },
  { id: "trend", size: "m", visible: false },
];

const isId = (value: unknown): value is WidgetId => typeof value === "string" && value in WIDGET_META;

/**
 * Batas kepercayaan: isi localStorage bisa rusak atau berasal dari versi lama.
 * Id asing dan duplikat dibuang, ukuran dipaksa ke ukuran yang didukung, widget terkunci selalu tampil,
 * dan widget yang belum ada di simpanan ditambahkan di akhir dengan nilai default.
 */
export function sanitizeLayout(raw: unknown): WidgetSlot[] {
  const seen = new Set<WidgetId>();
  const slots: WidgetSlot[] = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    const id = (item as Partial<WidgetSlot> | null)?.id;
    if (!isId(id) || seen.has(id)) continue;
    seen.add(id);
    const meta = WIDGET_META[id];
    const fallback = DEFAULT_LAYOUT.find((slot) => slot.id === id)!;
    const size = (item as WidgetSlot).size;
    slots.push({
      id,
      size: meta.sizes.includes(size) ? size : fallback.size,
      visible: meta.locked ? true : typeof (item as WidgetSlot).visible === "boolean" ? (item as WidgetSlot).visible : fallback.visible,
    });
  }
  for (const slot of DEFAULT_LAYOUT) if (!seen.has(slot.id)) slots.push({ ...slot });
  return slots;
}

/** Pindahkan widget ke posisi ke-n di antara widget yang tampil; widget tersembunyi menjaga posisinya. */
export function moveWidget(layout: WidgetSlot[], id: WidgetId, toVisibleIndex: number): WidgetSlot[] {
  const moving = layout.find((slot) => slot.id === id);
  if (!moving) return layout;
  const rest = layout.filter((slot) => slot.id !== id);
  const visible = rest.filter((slot) => slot.visible);
  const clamped = Math.max(0, Math.min(visible.length, toVisibleIndex));
  const insertAt = clamped >= visible.length ? rest.length : rest.indexOf(visible[clamped]);
  return [...rest.slice(0, insertAt), moving, ...rest.slice(insertAt)];
}

interface OverviewWidgetsState {
  layout: WidgetSlot[];
  /** Diatur di Pengaturan: menampilkan tombol Atur widget di Overview. Tata letak tersimpan tetap dipakai. */
  customizable: boolean;
  move: (id: WidgetId, toVisibleIndex: number) => void;
  setSize: (id: WidgetId, size: WidgetSize) => void;
  setVisible: (id: WidgetId, visible: boolean) => void;
  setCustomizable: (customizable: boolean) => void;
  reset: () => void;
}

const update = (layout: WidgetSlot[], id: WidgetId, patch: Partial<WidgetSlot>) => layout.map((slot) => (slot.id === id ? { ...slot, ...patch } : slot));

export const useOverviewWidgets = create<OverviewWidgetsState>()(
  persist(
    (set) => ({
      layout: DEFAULT_LAYOUT.map((slot) => ({ ...slot })),
      customizable: true,
      move: (id, toVisibleIndex) => set((state) => ({ layout: moveWidget(state.layout, id, toVisibleIndex) })),
      setSize: (id, size) => set((state) => ({ layout: WIDGET_META[id].sizes.includes(size) ? update(state.layout, id, { size }) : state.layout })),
      setVisible: (id, visible) => set((state) => ({ layout: WIDGET_META[id].locked && !visible ? state.layout : update(state.layout, id, { visible }) })),
      setCustomizable: (customizable) => set({ customizable }),
      reset: () => set({ layout: DEFAULT_LAYOUT.map((slot) => ({ ...slot })) }),
    }),
    {
      name: "overview-widgets",
      // v3: peta dan drone 3D kembali menjadi widget. Susunan lama (bottom sheet, panel di atas scene) tidak
      // memuat keduanya, jadi diganti default; pilihan tombol Atur widget tetap dibawa.
      version: 3,
      migrate: (persisted, version) => (version < 3 ? { ...(persisted as object), layout: DEFAULT_LAYOUT } : persisted) as OverviewWidgetsState,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ layout: state.layout, customizable: state.customizable }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<OverviewWidgetsState>;
        return { ...current, layout: sanitizeLayout(saved.layout), customizable: typeof saved.customizable === "boolean" ? saved.customizable : current.customizable };
      },
    },
  ),
);
