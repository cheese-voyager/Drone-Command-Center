import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { LazyDroneViewer } from "../../components/drone3d/LazyDroneViewer";
import { StatusIndicator } from "../../components/av/StatusIndicator";
import { fmtAge } from "../../components/layout/linkHealth";
import { useDroneStore } from "../../store/droneStore";
import type { InspectApi } from "../../components/drone3d/DroneViewer";
import type { PartPick } from "../../components/drone3d/inspect";
import { MOTOR_LAYOUT_VERIFIED } from "../thruster/motorLayout";
import { COMPONENTS, armMotors, componentInfo, motorForArm } from "./componentInfo";
import { seedRatio } from "./overviewText";
import { useNow } from "./useNow";
import type { SceneMode } from "./sceneMode";

const STEP = Math.PI / 12;
/** Lebar widget (px) yang memindah panel komponen dari kanan ke bawah. Sama dengan @container di overview.css. */
const DOCK = 720;

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM4 7.5l8 4.5 8-4.5M12 12v9",
  orbit: "M4 12a8 8 0 0 1 14.5-4.6M20 12a8 8 0 0 1-14.5 4.6M18.5 3.5v4h-4M5.5 20.5v-4h4",
  xray: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z M9 10.5l3 1.7 3-1.7v3.4l-3 1.7-3-1.7z",
  explode: "M9 9H4V4M15 9h5V4M9 15H4v5M15 15h5v5M9.5 9.5l-5-5M14.5 9.5l5-5M9.5 14.5l-5 5M14.5 14.5l5 5",
  reset: "M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4M12 9v3l2 2",
  full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  fullExit: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
  close: "M6 6l12 12M18 6L6 18",
  zoomIn: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4M8 11h6M11 8v6",
  zoomOut: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4M8 11h6",
};

/**
 * Tombol kontrol 3D dengan label terlihat di bawah ikon: tooltip tidak muncul di layar sentuh, jadi nama
 * tidak boleh hanya ada di title. `label` (nama aksesibel) selalu memuat teks `short` yang terlihat.
 */
function ToolButton({ label, short, icon, pressed, disabled, className, onClick }: { label: string; short: string; icon: string; pressed?: boolean; disabled?: boolean; className?: string; onClick: () => void }) {
  return (
    <button type="button" className={`ov-tool${className ? ` ${className}` : ""}`} aria-label={label === short ? undefined : label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      <Icon d={icon} />
      <span className="ov-tool__label">{short}</span>
    </button>
  );
}

const reducedMotion = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const samePick = (a: PartPick | null, b: PartPick) => a !== null && a.part === b.part && (a.arm === b.arm || b.part !== "arms");

/** Panel komponen: daftar untuk keyboard dan layar sentuh, rincian kontekstual untuk komponen terpilih. */
const ComponentPanel = forwardRef<HTMLElement, { selected: PartPick | null; onSelect: (pick: PartPick | null) => void; exploded: boolean }>(function ComponentPanel({ selected, onSelect, exploded }, ref) {
  const status = useDroneStore((s) => s.status);
  const lastDrop = useDroneStore((s) => s.lastDrop);
  const info = selected ? componentInfo(selected, status, lastDrop) : null;

  return (
    <aside ref={ref} className="ov-inspect" aria-labelledby="ov-inspect-title">
      <div className="ov-inspect__head">
        <h2 id="ov-inspect-title" className="av-label">
          Komponen
        </h2>
        {selected ? (
          <button type="button" className="av-btn av-btn--ghost av-iconbtn" aria-label="Lepas pilihan" title="Lepas pilihan" onClick={() => onSelect(null)}>
            <Icon d={ICONS.close} />
          </button>
        ) : null}
      </div>
      {exploded ? <p className="av-caption ov-inspect__note">Tampilan urai ilustratif: jarak antarbagian bukan posisi assembly CAD.</p> : null}
      <div className="ov-inspect__list" role="group" aria-label="Pilih komponen">
        {COMPONENTS.map(({ pick, label }) => (
          <button key={label} type="button" className="ov-inspect__chip" aria-pressed={selected?.part === pick.part} onClick={() => onSelect(selected?.part === pick.part ? null : pick)}>
            {label}
          </button>
        ))}
      </div>
      {info ? (
        <div className="ov-inspect__body" aria-live="polite">
          <p className="ov-inspect__title">{info.title}</p>
          <p className="av-caption">{info.source}</p>
          {/* Pilihan per motor hanya bila posisi motor pada lengan sudah terverifikasi. */}
          {selected?.part === "arms" && MOTOR_LAYOUT_VERIFIED ? (
            <div className="ov-inspect__arms" role="group" aria-label="Pilih motor">
              {[1, 2, 3, 4].map((id) => {
                const arm = [0, 1, 2, 3].find((index) => motorForArm(index) === id)!;
                return (
                  <button key={id} type="button" aria-pressed={selected.arm === arm} onClick={() => onSelect({ part: "arms", arm })}>
                    M{id}
                  </button>
                );
              })}
            </div>
          ) : null}
          <dl className="ov-rows">
            {info.rows.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd className="av-num">{row.value}</dd>
              </div>
            ))}
          </dl>
          {info.note ? <p className="av-caption ov-inspect__note">{info.note}</p> : null}
        </div>
      ) : (
        <p className="av-caption ov-inspect__hint" id="ov-inspect-hint">
          Klik bagian model atau pilih di atas. Seret: putar · gulir atau cubit: zoom · klik kanan atau dua jari: geser · keyboard: panah, + -, 0.
        </p>
      )}
    </aside>
  );
});

/**
 * Isi widget Drone 3D. Mode Monitor: kamera tetap, model tembus pointer agar gulir halaman tidak tertangkap,
 * satu tombol Inspeksi 3D. Mode Inspect: kamera bebas, pilih komponen, X-ray, urai, layar penuh; semuanya
 * tetap di dalam widget. Tidak ada perintah hardware di sini: semua kontrol hanya mengubah tampilan.
 */
export function DroneStage({ scene, onScene }: { scene: SceneMode; onScene: (scene: SceneMode) => void }) {
  const status = useDroneStore((s) => s.status);
  const stale = useDroneStore((s) => s.stale);
  const lastStatusAt = useDroneStore((s) => s.lastStatusAt);
  const now = useNow();
  const state = !status ? "offline" : stale ? "stale" : "live";
  const inspecting = scene === "inspect";

  const stage = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const api = useRef<InspectApi | null>(null);
  const [selected, setSelected] = useState<PartPick | null>(null);
  const [xray, setXray] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const reduced = reducedMotion();
  const canFullscreen = typeof document !== "undefined" && Boolean(document.fullscreenEnabled);

  /**
   * Bingkai ulang model setelah kanvas seukuran areanya. Kanvas menyusul beberapa frame setelah layout berubah;
   * reset sebelum itu memakai ukuran lama, jadi model terlempar ke pinggir.
   */
  const reframe = () => {
    let frame = 0;
    let tries = 0;
    const step = () => {
      const canvas = view.current?.querySelector("canvas");
      const sized = !canvas || (Math.abs(canvas.clientWidth - view.current!.clientWidth) < 2 && Math.abs(canvas.clientHeight - view.current!.clientHeight) < 2);
      if (api.current && (sized || tries >= 120)) frame = requestAnimationFrame(() => api.current?.reset());
      else if (tries++ < 120) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  };
  const cancelReframe = useRef<() => void>(() => undefined);

  useEffect(() => {
    // Ukuran kanvas berubah total: bingkai ulang model ke area baru setelah layout selesai.
    const sync = () => {
      setFullscreen(document.fullscreenElement === stage.current);
      cancelReframe.current();
      cancelReframe.current = reframe();
    };
    document.addEventListener("fullscreenchange", sync);
    return () => {
      cancelReframe.current();
      document.removeEventListener("fullscreenchange", sync);
    };
  }, []);

  /*
   * Panel komponen tidak boleh keluar dari widget. Lebar (sama dengan container query DOCK di overview.css):
   * kartu di kanan, tinggi dipotong di tepi bawah widget. Sempit: kartu menempel di bawah, paling tinggi
   * separuh widget. Diukur ulang saat widget berubah ukuran (ukuran widget, layar penuh, jendela).
   */
  useLayoutEffect(() => {
    if (!inspecting) return;
    const layout = () => {
      const card = panel.current;
      const area = view.current?.getBoundingClientRect();
      if (!card || !area) return;
      if (area.width <= DOCK) card.style.maxHeight = `${Math.max(96, area.height * 0.5)}px`;
      else card.style.maxHeight = `${Math.max(120, area.bottom - card.getBoundingClientRect().top - 12)}px`;
    };
    layout();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(layout);
    if (stage.current) observer?.observe(stage.current);
    return () => observer?.disconnect();
  }, [inspecting, selected]);

  /** Piksel kanvas yang tertutup toolbar dan panel komponen. */
  const getInsets = () => {
    const area = view.current?.getBoundingClientRect();
    if (!area) return { top: 0, right: 0, bottom: 0 };
    const tools = toolbar.current?.getBoundingClientRect();
    const card = panel.current?.getBoundingClientRect();
    const docked = area.width <= DOCK;
    return {
      top: tools ? Math.max(0, tools.bottom - area.top + 8) : 0,
      right: card && !docked ? Math.max(0, area.right - card.left + 8) : 0,
      bottom: card && docked ? Math.max(0, area.bottom - card.top + 8) : 0,
    };
  };

  // Masuk Inspect: bingkai ulang model ke area yang tidak tertutup kontrol (kamera monitor tidak tahu panel).
  useEffect(() => {
    if (inspecting) return reframe();
  }, [inspecting]);

  // Keluar dari Inspect: pilihan dan efek dilepas, layar penuh ditutup, kamera kembali ke tampilan monitor.
  useEffect(() => {
    if (inspecting) return;
    setSelected(null);
    setXray(false);
    setExploded(false);
    setAutoRotate(false);
    if (document.fullscreenElement && document.fullscreenElement === stage.current) void document.exitFullscreen();
  }, [inspecting]);

  const select = (pick: PartPick | null) => {
    setSelected(pick);
    setAutoRotate(false);
    if (pick) api.current?.focus(pick);
  };

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!inspecting) return;
    if (event.key === "Escape") {
      // Layar penuh ditutup browser lebih dulu; Escape berikutnya melepas pilihan, lalu keluar dari Inspect.
      event.preventDefault();
      if (selected) select(null);
      else onScene("monitor");
      return;
    }
    if (event.target !== event.currentTarget.querySelector(".ov-model__view")) return;
    const actions: Record<string, () => void> = {
      ArrowLeft: () => api.current?.rotate(-STEP, 0),
      ArrowRight: () => api.current?.rotate(STEP, 0),
      ArrowUp: () => api.current?.rotate(0, -STEP),
      ArrowDown: () => api.current?.rotate(0, STEP),
      "+": () => api.current?.zoom(1.25),
      "=": () => api.current?.zoom(1.25),
      "-": () => api.current?.zoom(0.8),
      "0": () => api.current?.reset(),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    setAutoRotate(false);
    action();
  }

  let tools: ReactNode;
  if (!inspecting) {
    tools = (
      <button type="button" className="av-btn av-btn--secondary av-btn--sm ov-model__enter" onClick={() => onScene("inspect")}>
        <Icon d={ICONS.cube} />
        Inspeksi 3D
      </button>
    );
  } else {
    tools = (
      <>
        <ToolButton label={reduced ? "Putar 360°, nonaktif karena gerak dikurangi" : "Putar 360°"} short="Putar" icon={ICONS.orbit} pressed={autoRotate} disabled={reduced} onClick={() => setAutoRotate((on) => !on)} />
        <ToolButton label="X-ray" short="X-ray" icon={ICONS.xray} pressed={xray} onClick={() => setXray((on) => !on)} />
        <ToolButton label="Urai komponen" short="Urai" icon={ICONS.explode} pressed={exploded} onClick={() => setExploded((on) => !on)} />
        <span className="ov-model__sep" aria-hidden />
        {/* Layar sentuh memakai cubit; tombol zoom untuk mouse tanpa roda dan trackpad. */}
        <ToolButton label="Perbesar" short="Perbesar" icon={ICONS.zoomIn} className="ov-tool--fine" onClick={() => api.current?.zoom(1.25)} />
        <ToolButton label="Perkecil" short="Perkecil" icon={ICONS.zoomOut} className="ov-tool--fine" onClick={() => api.current?.zoom(0.8)} />
        <ToolButton label="Reset kamera" short="Reset" icon={ICONS.reset} onClick={() => api.current?.reset()} />
        {canFullscreen ? (
          <ToolButton
            label={fullscreen ? "Keluar layar penuh" : "Layar penuh"}
            short="Penuh"
            icon={fullscreen ? ICONS.fullExit : ICONS.full}
            pressed={fullscreen}
            onClick={() => (fullscreen ? void document.exitFullscreen() : void stage.current?.requestFullscreen())}
          />
        ) : null}
        <span className="ov-model__sep" aria-hidden />
        <button type="button" className="av-btn av-btn--primary av-btn--sm ov-model__done" aria-label="Selesai, kembali ke mode Monitor" onClick={() => onScene("monitor")}>
          Selesai
        </button>
      </>
    );
  }

  return (
    <div ref={stage} className="ov-media__frame ov-model" data-scene={scene} data-state={state} data-fullscreen={fullscreen || undefined} onKeyDown={onKey}>
      <div
        ref={view}
        className="ov-model__view"
        tabIndex={inspecting ? 0 : -1}
        role={inspecting ? "group" : undefined}
        aria-label={inspecting ? "Model 3D, mode inspeksi" : undefined}
        aria-describedby={inspecting && !selected ? "ov-inspect-hint" : undefined}
      >
        <LazyDroneViewer
          mode="full"
          seedFill={status ? seedRatio(status.seed) : null}
          attitude={status ? { pitch: status.pitch, roll: status.roll } : null}
          inspect={
            inspecting
              ? {
                  selected,
                  onSelect: (pick) => {
                    if (pick && samePick(selected, pick)) return;
                    select(pick);
                  },
                  xray,
                  exploded,
                  autoRotate,
                  onUserCamera: () => setAutoRotate(false),
                  armMotors: armMotors(status),
                  apiRef: api,
                  getInsets,
                }
              : undefined
          }
        />
      </div>
      {/* group, bukan toolbar: pola toolbar ARIA menjanjikan navigasi panah yang tidak ada di sini. */}
      <div ref={toolbar} className="ov-model__tools" role="group" aria-label={inspecting ? "Kontrol inspeksi 3D" : "Model 3D"}>
        {tools}
      </div>
      {/* Monitor: baris di bawah model, tidak menutupinya. Inspect: status kembali melayang di bawah toolbar. */}
      <div className="ov-model__bar">
        {status && !inspecting ? (
          <dl className="ov-model__att" aria-label="Orientasi drone">
            {([["Pitch", status.pitch], ["Roll", status.roll], ["Yaw", status.yaw]] as const).map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd className="av-num">{value === null ? "-" : `${value.toFixed(name === "Yaw" ? 0 : 1)}°`}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {state !== "live" ? (
          <p className="ov-model__state">
            {state === "offline" ? (
              <StatusIndicator tone="offline" label="Tidak ada telemetri" />
            ) : (
              <StatusIndicator tone="warn" label={`Orientasi terakhir, ${fmtAge(lastStatusAt, now)}`} />
            )}
          </p>
        ) : null}
      </div>
      {inspecting ? <ComponentPanel ref={panel} selected={selected} onSelect={select} exploded={exploded} /> : null}
    </div>
  );
}
