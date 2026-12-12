import type { WidgetId } from "../../store/overviewWidgetsStore";

export interface ItemBox {
  id: WidgetId;
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * Posisi tujuan (indeks di antara widget tampil) untuk pointer di (x, y), dalam urutan baca grid.
 * Setiap baris memakai pita setinggi item tertingginya, jadi item pendek di baris campuran tidak
 * membuat celah yang salah dibaca, dan pointer di sela baris tetap punya tujuan yang jelas.
 * Widget lain dihitung "sebelum pointer" bila barisnya sudah lewat, atau sebaris dan titik tengahnya di kiri pointer.
 */
export function dropIndex(boxes: ItemBox[], dragId: WidgetId, x: number, y: number): number {
  const rowBottom = new Map<number, number>();
  for (const box of boxes) {
    const key = Math.round(box.top);
    rowBottom.set(key, Math.max(rowBottom.get(key) ?? box.bottom, box.bottom));
  }
  let index = 0;
  for (const box of boxes) {
    if (box.id === dragId) continue;
    const bandBottom = rowBottom.get(Math.round(box.top))!;
    const passedRow = y > bandBottom;
    const sameRowLeft = y >= box.top && y <= bandBottom && x > (box.left + box.right) / 2;
    if (passedRow || sameRowLeft) index += 1;
  }
  return index;
}
