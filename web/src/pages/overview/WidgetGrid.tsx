import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { SIZE_LABEL, WIDGET_META, useOverviewWidgets, type WidgetId, type WidgetSize } from "../../store/overviewWidgetsStore";
import { WIDGETS } from "./widgetRegistry";
import { dropIndex, type ItemBox } from "./dropIndex";
import { rowSpans } from "./rowSpans";

const SIZE_SHORT: Record<WidgetSize, string> = { s: "S", m: "M", l: "L" };
/** Zona tepi panel yang memicu gulir otomatis saat menyeret, dan kecepatan maksimumnya per frame. */
const EDGE = 56;
const MAX_SCROLL = 16;
/** Pointer harus bergerak sejauh ini setelah satu tukar sebelum tukar berikutnya, supaya ukuran campuran tidak bolak-balik. */
const HYSTERESIS = 12;

function GripIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      {[7, 12, 17].map((y) => [9, 15].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="currentColor" />))}
    </svg>
  );
}

interface DragState {
  id: WidgetId;
  x: number;
  y: number;
  anchor: { x: number; y: number } | null;
  body: HTMLElement | null;
  frame: number;
  /** Melepas semua pendengar window dan frame gulir. Aman dipanggil lebih dari sekali. */
  stop: () => void;
}

/**
 * Grid widget Overview, termasuk peta dan drone 3D. Saat mengatur, setiap widget mendapat baris alat:
 * pegangan geser (pointer, sentuh, atau panah keyboard), ukuran, dan sembunyikan.
 * Seret hanya dimulai dari pegangan, jadi gulir halaman, peta, dan model tidak terpengaruh.
 */
export function WidgetGrid({ editing }: { editing: boolean }) {
  const layout = useOverviewWidgets((s) => s.layout);
  const move = useOverviewWidgets((s) => s.move);
  const setSize = useOverviewWidgets((s) => s.setSize);
  const setVisible = useOverviewWidgets((s) => s.setVisible);
  const visible = layout.filter((slot) => slot.visible);
  const hidden = layout.filter((slot) => !slot.visible);
  const spans = rowSpans(visible);
  const tabletSpans = rowSpans(visible, true);

  const items = useRef(new Map<WidgetId, HTMLElement>());
  const drag = useRef<DragState | null>(null);
  const refocus = useRef<WidgetId | null>(null);
  const [dragging, setDragging] = useState<WidgetId | null>(null);
  const [message, setMessage] = useState("");

  const visibleIds = () => useOverviewWidgets.getState().layout.filter((slot) => slot.visible).map((slot) => slot.id);
  const position = (id: WidgetId) => {
    const ids = visibleIds();
    return `posisi ${ids.indexOf(id) + 1} dari ${ids.length}`;
  };

  // Node yang dipindah atau dihapus melepas fokus; arahkan ke pegangan widget yang relevan setelah render.
  useLayoutEffect(() => {
    if (!refocus.current) return;
    items.current.get(refocus.current)?.querySelector<HTMLElement>(".ov-w__grip")?.focus();
    refocus.current = null;
  }, [layout]);

  // Halaman berpindah atau mode atur ditutup di tengah seretan: lepas pendengar window, jangan tinggalkan seretan yatim.
  useEffect(() => () => drag.current?.stop(), []);
  useEffect(() => {
    if (!editing) drag.current?.stop();
  }, [editing]);

  function reorder(state: DragState) {
    const boxes: ItemBox[] = visibleIds().map((id) => {
      const rect = items.current.get(id)!.getBoundingClientRect();
      return { id, top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
    });
    const target = dropIndex(boxes, state.id, state.x, state.y);
    if (target === boxes.findIndex((box) => box.id === state.id)) return;
    if (state.anchor && Math.hypot(state.x - state.anchor.x, state.y - state.anchor.y) < HYSTERESIS) return;
    state.anchor = { x: state.x, y: state.y };
    move(state.id, target);
  }

  // Gulir otomatis berjalan per frame selama pointer diam di tepi, lalu posisi tujuan dihitung ulang.
  function tick() {
    const state = drag.current;
    if (!state) return;
    if (state.body) {
      const edge = state.body.getBoundingClientRect();
      const up = edge.top + EDGE - state.y;
      const down = state.y - (edge.bottom - EDGE);
      const speed = up > 0 ? -Math.min(1, up / EDGE) * MAX_SCROLL : down > 0 ? Math.min(1, down / EDGE) * MAX_SCROLL : 0;
      if (speed !== 0) {
        const before = state.body.scrollTop;
        state.body.scrollTop += speed;
        if (state.body.scrollTop !== before) reorder(state);
      }
    }
    state.frame = requestAnimationFrame(tick);
  }

  // Pendengar di window, bukan pointer capture di pegangan: React memindah node widget saat urutan
  // berubah, dan node yang dipindah kehilangan capture sehingga sisa seretan tidak terbaca.
  function onGripDown(event: PointerEvent<HTMLButtonElement>, id: WidgetId) {
    if (event.button !== 0 || drag.current) return;
    event.preventDefault();
    const pointerId = event.pointerId;
    // Area konten halaman yang digulir (header aplikasi tetap di atasnya).
    const body = event.currentTarget.closest<HTMLElement>(".av-main");
    const onMove = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      e.preventDefault();
      state.x = e.clientX;
      state.y = e.clientY;
      reorder(state);
    };
    const onUp = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      state.stop();
      setMessage(`${WIDGET_META[state.id].title} di ${position(state.id)}.`);
    };
    // Jendela kehilangan fokus (alt-tab, dialog sistem): pointerup bisa tidak pernah datang.
    const onBlur = () => state.stop();
    const state: DragState = {
      id,
      x: event.clientX,
      y: event.clientY,
      anchor: null,
      body,
      frame: 0,
      stop: () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        window.removeEventListener("blur", onBlur);
        cancelAnimationFrame(state.frame);
        if (drag.current === state) {
          drag.current = null;
          setDragging(null);
        }
      },
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", onBlur);
    drag.current = state;
    state.frame = requestAnimationFrame(tick);
    setDragging(id);
  }

  function onGripKey(event: KeyboardEvent<HTMLButtonElement>, id: WidgetId) {
    const ids = visibleIds();
    const index = ids.indexOf(id);
    const target = { ArrowLeft: index - 1, ArrowUp: index - 1, ArrowRight: index + 1, ArrowDown: index + 1, Home: 0, End: ids.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    if (target < 0 || target >= ids.length || target === index) return;
    refocus.current = id;
    move(id, target);
    setMessage(`${WIDGET_META[id].title} di ${position(id)}.`);
  }

  function hide(id: WidgetId) {
    const ids = visibleIds();
    const index = ids.indexOf(id);
    // Fokus pindah ke widget berikutnya (atau sebelumnya bila ini yang terakhir), tidak jatuh ke body.
    refocus.current = ids[index + 1] ?? ids[index - 1] ?? null;
    setVisible(id, false);
    setMessage(`${WIDGET_META[id].title} disembunyikan. Tersedia lagi di Tambah widget.`);
  }

  function add(id: WidgetId) {
    refocus.current = id;
    setVisible(id, true);
    setMessage(`${WIDGET_META[id].title} ditambahkan di ${position(id)}.`);
  }

  return (
    <>
      <div className="ov-grid" data-editing={editing || undefined}>
        {visible.map((slot, index) => {
          const Widget = WIDGETS[slot.id];
          const meta = WIDGET_META[slot.id];
          return (
            <div
              key={slot.id}
              ref={(element) => {
                if (element) items.current.set(slot.id, element);
                else items.current.delete(slot.id);
              }}
              className="ov-w"
              data-widget={slot.id}
              data-size={slot.size}
              style={{ "--ov-span": spans[index], "--ov-span-tablet": tabletSpans[index] } as CSSProperties}
              data-dragging={dragging === slot.id || undefined}
            >
              {editing ? (
                <div className="ov-w__tools" role="group" aria-label={`Atur widget ${meta.title}`}>
                  <button
                    type="button"
                    className="ov-w__grip"
                    aria-label={`Pindahkan ${meta.title}, posisi ${index + 1} dari ${visible.length}. Seret, atau tekan panah.`}
                    onPointerDown={(event) => onGripDown(event, slot.id)}
                    onKeyDown={(event) => onGripKey(event, slot.id)}
                  >
                    <GripIcon />
                  </button>
                  <span className="ov-w__name">{meta.title}</span>
                  {meta.sizes.length > 1 ? (
                    <span className="ov-w__sizes" role="group" aria-label={`Ukuran ${meta.title}`}>
                      {meta.sizes.map((size) => (
                        <button key={size} type="button" aria-pressed={slot.size === size} aria-label={`Ukuran ${SIZE_LABEL[size].toLowerCase()}`} onClick={() => setSize(slot.id, size)}>
                          {SIZE_SHORT[size]}
                        </button>
                      ))}
                    </span>
                  ) : null}
                  {meta.locked ? (
                    <span className="av-caption ov-w__lock">Selalu tampil</span>
                  ) : (
                    <button type="button" className="av-btn av-btn--ghost av-btn--sm" aria-label={`Sembunyikan ${meta.title}`} onClick={() => hide(slot.id)}>
                      Sembunyikan
                    </button>
                  )}
                </div>
              ) : null}
              {/* Saat mengatur, isi widget hanya pratinjau: tautan dan tombolnya tidak bisa difokus. */}
              <div className="ov-w__body" ref={(element) => element?.toggleAttribute("inert", editing)}>
                <Widget size={slot.size} editing={editing} />
              </div>
            </div>
          );
        })}
      </div>

      {editing ? (
        <section className="ov-tray" aria-labelledby="ov-tray-title">
          <h2 id="ov-tray-title" className="av-label">
            Tambah widget
          </h2>
          {hidden.length === 0 ? (
            <p className="av-caption">Semua widget sudah tampil.</p>
          ) : (
            <ul>
              {hidden.map((slot) => (
                <li key={slot.id}>
                  <span>{WIDGET_META[slot.id].title}</span>
                  <button type="button" className="av-btn av-btn--secondary av-btn--sm" aria-label={`Tambah ${WIDGET_META[slot.id].title}`} onClick={() => add(slot.id)}>
                    Tambah
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <p className="av-sr-only" aria-live="polite">
        {message}
      </p>
    </>
  );
}
