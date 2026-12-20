import type { WidgetId, WidgetSize, WidgetSlot } from "../../store/overviewWidgetsStore";

const COLUMNS = 12;
const DESKTOP: Record<WidgetSize, number> = { s: 3, m: 4, l: COLUMNS };
const TABLET: Record<WidgetSize, number> = { s: 6, m: 6, l: COLUMNS };
/** 5/12 dan 7/12 = 42% dan 58%: dua visual utama berdampingan. */
const HERO: Partial<Record<WidgetId, number>> = { drone: 5, map: 7 };

/**
 * Lebar kolom tiap widget di grid 12 kolom. Baris yang tidak penuh dilebarkan mulai dari kartu tersempit,
 * jadi tidak ada lubang saat widget disembunyikan atau dipindah.
 */
export function rowSpans(slots: Pick<WidgetSlot, "id" | "size">[], tablet = false): number[] {
  const spans = slots.map(({ id, size }) => (size === "l" ? COLUMNS : HERO[id] ?? (tablet ? TABLET : DESKTOP)[size]));
  let start = 0;
  while (start < spans.length) {
    let end = start;
    let used = 0;
    while (end < spans.length && used + spans[end] <= COLUMNS) used += spans[end++];
    for (; used < COLUMNS; used++) {
      const row = spans.slice(start, end);
      spans[start + row.indexOf(Math.min(...row))]++;
    }
    start = end;
  }
  return spans;
}
