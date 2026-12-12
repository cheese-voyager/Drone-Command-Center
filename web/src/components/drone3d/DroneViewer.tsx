import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Html, Lightformer, OrbitControls, OrthographicCamera } from "@react-three/drei";
import { Box3, NeutralToneMapping, Spherical, Vector3, type OrthographicCamera as OrthoCam } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { GroundShadow } from "./GroundShadow";
import { armTip } from "./geometry";
import { CanvasErrorBoundary } from "../../pages/landing/scene/core/CanvasErrorBoundary";
import { SeederDrone, type SeederDroneProps } from "./SeederDrone";
import type { PartKey } from "./materials";
import { InspectContext, type ArmMotor, type InspectLook, type PartPick } from "./inspect";

export type DroneViewMode = "full" | "top" | "motors" | "front" | "seed" | "seed-transparent" | "chamber" | "chamber-transparent" | "highlight";

interface ViewConfig {
  direction: [number, number, number];
  up: [number, number, number];
  target: [number, number, number];
  /** Lebar dan tinggi dunia yang harus muat di layar (satuan 100 mm). */
  frame: [number, number];
  label: string;
}

export const VIEWS: Record<DroneViewMode, ViewConfig> = {
  full: { direction: [1, 0.62, 1.25], up: [0, 1, 0], target: [0, 1.12, 0], frame: [5.2, 3.9], label: "tampak three-quarter" },
  top: { direction: [0, 1, 0], up: [0, 0, -1], target: [0, 1.2, 0], frame: [4.2, 4.2], label: "tampak atas" },
  // Tampak atas dengan sisi lengan merah (+x) menghadap ke atas layar, untuk tata letak motor.
  motors: { direction: [0, 1, 0], up: [1, 0, 0], target: [0, 1.2, 0], frame: [5.4, 5.4], label: "tampak atas tata letak motor" },
  front: { direction: [0, 0, 1], up: [0, 1, 0], target: [0, 1.15, 0], frame: [4.3, 2.65], label: "tampak depan" },
  // Agak frontal supaya chamber terlihat lewat bukaan lengkung landing gear.
  seed: { direction: [0.45, 0.22, 1], up: [0, 1, 0], target: [0, 0.98, 0], frame: [2.7, 2.15], label: "fokus mekanisme seed" },
  "seed-transparent": { direction: [0.45, 0.22, 1], up: [0, 1, 0], target: [0, 0.98, 0], frame: [2.7, 2.15], label: "mekanisme seed transparan" },
  // Close-up rotary chamber: hampir frontal agar rotor dan pipa Y terbaca.
  chamber: { direction: [0.32, 0.14, 1], up: [0, 1, 0], target: [0, 0.68, 0], frame: [1.6, 1.4], label: "close-up rotary chamber" },
  "chamber-transparent": { direction: [0.32, 0.14, 1], up: [0, 1, 0], target: [0, 0.68, 0], frame: [1.6, 1.4], label: "rotary chamber transparan" },
  highlight: { direction: [1, 0.62, 1.25], up: [0, 1, 0], target: [0, 1.12, 0], frame: [5.2, 3.9], label: "sorotan komponen" },
};

function detectWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    (context as WebGLRenderingContext | null)?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const fitZoom = (mode: DroneViewMode, width: number, height: number) => Math.min(width / VIEWS[mode].frame[0], height / VIEWS[mode].frame[1]);

/**
 * Kamera ortografis tetap per mode, tanpa animasi perpindahan (MOTION 1, aman untuk reduced motion).
 * Saat interaktif, perubahan ukuran (mis. layar penuh) menskala zoom, bukan mengulang kamera pengguna.
 */
function ViewRig({ mode, interactive }: { mode: DroneViewMode; interactive: boolean }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const lastFit = useRef(0);

  useLayoutEffect(() => {
    const view = VIEWS[mode];
    const target = new Vector3(...view.target);
    camera.up.set(...view.up);
    camera.position.copy(new Vector3(...view.direction).normalize().multiplyScalar(12).add(target));
    camera.lookAt(target);
    lastFit.current = 0;
    invalidate();
  }, [camera, mode, interactive, invalidate]);

  useLayoutEffect(() => {
    const fit = fitZoom(mode, size.width, size.height);
    camera.zoom = interactive && lastFit.current > 0 ? (camera.zoom * fit) / lastFit.current : fit;
    lastFit.current = fit;
    camera.updateProjectionMatrix();
    // Kontrol orbit menyimpan sudut sendiri: sinkronkan agar "Pandangan awal" benar-benar kembali.
    controls?.update?.();
    invalidate();
  }, [camera, size.width, size.height, mode, interactive, invalidate]);

  return null;
}

/**
 * Warna --av-primary tema aktif. Tema diganti lewat data-theme di <html>, dan bisa juga lewat preferensi sistem,
 * jadi keduanya diamati: sorotan berganti warna saat itu juga, tidak menunggu interaksi berikutnya.
 */
function useThemeAccent(wrapper: RefObject<HTMLElement>, active: boolean): string {
  const [accent, setAccent] = useState("#1f4535");
  useEffect(() => {
    if (!active) return;
    const read = () => {
      const value = wrapper.current ? getComputedStyle(wrapper.current).getPropertyValue("--av-primary").trim() : "";
      if (value) setAccent(value);
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    const scheme = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    scheme?.addEventListener?.("change", read);
    return () => {
      observer.disconnect();
      scheme?.removeEventListener?.("change", read);
    };
  }, [wrapper, active]);
  return accent;
}

/** Perintah kamera mode Inspect dari kontrol DOM (tombol dan keyboard). */
export interface InspectApi {
  reset: () => void;
  zoom: (factor: number) => void;
  rotate: (azimuth: number, polar: number) => void;
  focus: (pick: PartPick | null) => void;
}

export interface InspectViewProps {
  selected: PartPick | null;
  onSelect: (pick: PartPick | null) => void;
  xray: boolean;
  exploded: boolean;
  autoRotate: boolean;
  /** Dipanggil saat pengguna memegang kamera, untuk mematikan putar otomatis. */
  onUserCamera?: () => void;
  /** Motor per lengan; null bila tidak ada telemetri motor atau posisinya belum terverifikasi. */
  armMotors: (ArmMotor | null)[] | null;
  apiRef: MutableRefObject<InspectApi | null>;
  /** Piksel kanvas yang tertutup kontrol DOM (toolbar, panel); reset dan fokus memusatkan model di sisa area. */
  getInsets?: () => { top: number; right: number; bottom: number };
}

/** Bagian di dalam cangkang: dipilih berarti cangkang otomatis tembus agar bagian itu terlihat. */
const INTERNAL: PartKey[] = ["rotaryChamber", "seedBalls"];
const DISTANCE = 12;
const TWEEN_SECONDS = 0.5;

interface Tween {
  t: number;
  fromTarget: Vector3;
  toTarget: Vector3;
  fromDir: Vector3;
  toDir: Vector3;
  fromZoom: number;
  toZoom: number;
}

/** Orbit, pan, dan zoom bebas 360 derajat, plus reset dan fokus komponen dengan transisi singkat. */
function InspectRig({ inspect, reduced }: { inspect: InspectViewProps; reduced: boolean }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((state) => state.camera) as OrthoCam;
  const size = useThree((state) => state.size);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  const tween = useRef<Tween | null>(null);
  const fit = fitZoom("full", size.width, size.height);
  const home = useMemo(() => new Vector3(...VIEWS.full.target), []);
  const insets = () => inspect.getInsets?.() ?? { top: 0, right: 0, bottom: 0 };
  /** Zoom agar kotak dunia (lebar, tinggi) muat di area kanvas yang tidak tertutup. */
  const fitFree = (width: number, height: number) => {
    const gap = insets();
    return Math.min((size.width - gap.right) / width, (size.height - gap.top - gap.bottom) / height);
  };

  /** Geser target agar objek tampil di tengah area bebas, bukan tengah kanvas. */
  const go = (center: Vector3, toDir: Vector3, rawZoom: number) => {
    const target = controls.current?.target ?? home;
    const dir = toDir.clone().normalize();
    const zoom = Math.min(fit * 8, Math.max(fit * 0.5, rawZoom));
    const gap = insets();
    const right = new Vector3(0, 1, 0).cross(dir).normalize();
    const up = dir.clone().cross(right).normalize();
    const toTarget = center
      .clone()
      .addScaledVector(right, gap.right / 2 / zoom)
      .addScaledVector(up, -(gap.bottom - gap.top) / 2 / zoom);
    tween.current = {
      t: reduced ? 1 : 0,
      fromTarget: target.clone(),
      toTarget,
      fromDir: camera.position.clone().sub(target).normalize(),
      toDir: dir,
      fromZoom: camera.zoom,
      toZoom: zoom,
    };
    invalidate();
  };
  /** Pusat yang sedang dilihat, tanpa geseran inset, untuk zoom dan putar di tempat. */
  const viewCenter = () => controls.current?.target.clone() ?? home.clone();

  useLayoutEffect(() => {
    controls.current?.target.copy(home);
    controls.current?.update();
  }, [home]);

  inspect.apiRef.current = {
    reset: () => go(home.clone(), new Vector3(...VIEWS.full.direction), fitFree(...VIEWS.full.frame)),
    zoom: (factor) => turn(0, 0, factor),
    rotate: (azimuth, polar) => turn(azimuth, polar, 1),
    focus: (pick) => {
      if (!pick) return;
      const box = new Box3();
      scene.traverse((object) => {
        const data = object.userData as { part?: PartKey; arm?: number };
        const isBalls = pick.part === "seedBalls" && object.name === "seedBalls";
        if (isBalls || (data.part === pick.part && (pick.arm === undefined || data.arm === pick.arm))) box.expandByObject(object);
      });
      if (box.isEmpty()) return;
      // Bola pembatas: ukuran tampak sama dari arah mana pun, jadi fokus tidak terlalu rapat saat diputar.
      const diameter = box.getSize(new Vector3()).length() * 1.35;
      const target = controls.current?.target ?? home;
      go(box.getCenter(new Vector3()), camera.position.clone().sub(target), Math.min(fitFree(diameter, diameter), fit * 2.2));
    },
  };

  // Putar dan zoom di tempat: tanpa geseran inset (target sudah tergeser oleh reset/fokus sebelumnya).
  function turn(azimuth: number, polar: number, factor: number) {
    const target = viewCenter();
    const spherical = new Spherical().setFromVector3(camera.position.clone().sub(target));
    spherical.theta += azimuth;
    spherical.phi = Math.min(Math.PI - 0.05, Math.max(0.05, spherical.phi + polar));
    tween.current = {
      t: reduced ? 1 : 0,
      fromTarget: target.clone(),
      toTarget: target,
      fromDir: camera.position.clone().sub(target).normalize(),
      toDir: new Vector3().setFromSpherical(spherical).normalize(),
      fromZoom: camera.zoom,
      toZoom: Math.min(fit * 8, Math.max(fit * 0.5, camera.zoom * factor)),
    };
    invalidate();
  }

  useFrame((_, delta) => {
    const active = tween.current;
    if (!active || !controls.current) return;
    active.t = Math.min(1, active.t + delta / TWEEN_SECONDS);
    const k = active.t * active.t * (3 - 2 * active.t);
    const target = controls.current.target.lerpVectors(active.fromTarget, active.toTarget, k);
    const dir = active.fromDir.clone().lerp(active.toDir, k);
    // Arah yang berlawanan persis membuat lerp melewati nol; pakai arah tujuan.
    if (dir.lengthSq() < 1e-6) dir.copy(active.toDir);
    camera.position.copy(dir.normalize().multiplyScalar(DISTANCE).add(target));
    camera.zoom = active.fromZoom + (active.toZoom - active.fromZoom) * k;
    camera.updateProjectionMatrix();
    controls.current.update();
    if (active.t >= 1) tween.current = null;
    invalidate();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping={!reduced}
      enablePan
      screenSpacePanning
      minZoom={fit * 0.5}
      maxZoom={fit * 8}
      minPolarAngle={0.05}
      maxPolarAngle={Math.PI - 0.05}
      autoRotate={inspect.autoRotate && !reduced}
      autoRotateSpeed={1.2}
      onStart={() => {
        tween.current = null;
        inspect.onUserCamera?.();
      }}
    />
  );
}

export interface DroneViewerProps extends Omit<SeederDroneProps, "highlight" | "transparentSeeder"> {
  mode?: DroneViewMode;
  /** Bagian yang disorot pada mode "highlight". */
  highlight?: PartKey;
  /** Bagian yang tetap utuh di mode lain; sisanya diredam. Untuk halaman yang berfokus pada satu mekanisme. */
  focusParts?: PartKey[];
  /** Kontrol orbit penuh untuk evaluasi. */
  interactive?: boolean;
  /**
   * Putar bebas dengan seret mouse atau jari, tanpa zoom dan geser supaya tata letak kartu tetap.
   * Menyertakan tombol putar dan setel ulang yang bisa dipakai dengan keyboard.
   */
  rotatable?: boolean;
  /** Titik komponen yang bisa diklik. Dirender sebagai tombol DOM, jadi tujuan dikerjakan lewat `onHotspot`. */
  hotspots?: readonly DroneHotspot[];
  onHotspot?: (hotspot: DroneHotspot) => void;
  className?: string;
  /** Konten pengganti bila WebGL tidak tersedia. */
  fallback?: ReactNode;
  /** Objek tambahan di dalam scene. */
  children?: ReactNode;
  /** Label DOM yang menempel di ujung lengan (indeks ARM_LAYOUT), sedikit di luar dudukan motor. */
  armLabels?: { arm: number; content: ReactNode }[];
  /** Mode Inspect Overview: kamera bebas, pilih komponen, X-ray, urai, gauge motor. Tanpa prop ini viewer tidak berubah. */
  inspect?: InspectViewProps;
}

export function DroneViewer({ mode = "full", highlight = "frame", focusParts, interactive = false, className, fallback, children, armLabels, inspect, ...drone }: DroneViewerProps) {
  const [webgl, setWebgl] = useState(detectWebGL);
  const [resetKey, setResetKey] = useState(0);
  const controlsRef = useRef<ElementRef<typeof OrbitControls>>(null);
  const view = VIEWS[mode];
  const reduced = prefersReducedMotion();
  const wrapper = useRef<HTMLDivElement>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const [hovered, setHovered] = useState<PartPick | null>(null);
  const inspecting = Boolean(inspect);
  useEffect(() => {
    if (!inspecting) setHovered(null);
  }, [inspecting]);

  const selected = inspect?.selected ?? null;
  const accent = useThemeAccent(wrapper, inspecting);
  const look: InspectLook | null = inspect
    ? { pickable: true, hovered, selected, onHover: setHovered, onPick: inspect.onSelect, exploded: inspect.exploded, reduced, armMotors: inspect.armMotors, accent }
    : null;
  const seeThrough = Boolean(inspect && (inspect.xray || (selected && INTERNAL.includes(selected.part))));
  const inspectHighlight: PartKey[] | null = selected && seeThrough ? (selected.part === "seedMagazine" || selected.part === "rotaryChamber" ? [selected.part, "seedBalls"] : [selected.part]) : null;
  const fallbackNode = fallback ?? (
    <p className="av-empty av-drone-viewer__fallback" role="status">
      Tampilan 3D tidak tersedia di perangkat ini (WebGL tidak aktif atau model gagal dimuat).
    </p>
  );

  /** Putar kamera mengelilingi sumbu tegak lewat target. Dipakai tombol agar bisa tanpa mouse. */
  const rotateBy = (degrees: number) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const offset = controls.object.position.clone().sub(controls.target);
    offset.applyAxisAngle(new Vector3(0, 1, 0), (degrees * Math.PI) / 180);
    controls.object.position.copy(controls.target).add(offset);
    // update() memicu event change bila posisi bergeser, dan drei menjadwalkan render dari event itu.
    controls.update();
  };

  return (
    <div
      ref={wrapper}
      className={`av-drone-viewer${className ? ` ${className}` : ""}`}
      // Saat Inspect isinya interaktif, jadi bukan gambar; namanya dipegang oleh grup di DroneStage.
      role={inspect ? undefined : "img"}
      aria-label={inspect ? undefined : `Model 3D drone seeder ASTRA VERSA, ${view.label}`}
      data-hover={hovered ? "part" : undefined}
      onPointerDown={(event) => (down.current = { x: event.clientX, y: event.clientY })}
    >
      {webgl ? (
        <CanvasErrorBoundary fallback={fallbackNode} onError={() => setWebgl(false)}>
          <Canvas
            frameloop="demand"
            dpr={[1, 2]}
            shadows={false}
            gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
            onCreated={({ gl }) => {
              gl.toneMapping = NeutralToneMapping;
              gl.setClearAlpha(0);
            }}
            onPointerMissed={(event) => {
              // Klik kosong melepas pilihan; seretan orbit yang berakhir di ruang kosong tidak.
              const start = down.current;
              if (inspect && start && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5) inspect.onSelect(null);
            }}
          >
            <OrthographicCamera makeDefault near={0.1} far={40} />
            <ViewRig mode={inspect ? "full" : mode} interactive={Boolean(inspect) || interactive} />
            {inspect ? <InspectRig inspect={inspect} reduced={reduced} /> : interactive ? <OrbitControls makeDefault target={view.target} enableDamping={!reduced} enablePan={false} /> : null}

            <hemisphereLight args={["#ffffff", "#c9d4c5", 0.9]} />
            <directionalLight position={[3.5, 6, 4.5]} intensity={1.7} />
            <directionalLight position={[-4, 3, -3]} intensity={0.55} />
            <Environment resolution={128} frames={1}>
              <Lightformer form="rect" intensity={1.4} position={[0, 5, 2]} scale={[8, 3, 1]} />
              <Lightformer form="rect" intensity={0.6} position={[-5, 2, 0]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
              <Lightformer form="rect" intensity={0.4} position={[5, 1, -2]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
            </Environment>

            <Suspense
              fallback={
                <Html center>
                  <p className="av-empty">Memuat model 3D</p>
                </Html>
              }
            >
              <InspectContext.Provider value={look}>
                <SeederDrone
                  {...drone}
                  highlight={inspect ? inspectHighlight : mode === "highlight" ? highlight : focusParts ?? null}
                  armFocus={inspect ? (inspectHighlight && selected?.arm !== undefined ? [selected.arm] : null) : drone.armFocus}
                  xray={seeThrough}
                  transparentSeeder={mode === "seed-transparent" || mode === "chamber-transparent"}
                />
              </InspectContext.Provider>
            </Suspense>
            {children}
            {armLabels?.map(({ arm, content }) => {
              const [x, y, z] = armTip(arm);
              return (
                <Html key={arm} position={[x * 1.24, y, z * 1.24]} center zIndexRange={[20, 0]}>
                  {content}
                </Html>
              );
            })}
            {hotspots?.map((spot) => (
              <Html key={spot.key} position={spot.position} center zIndexRange={[20, 0]}>
                <button
                  type="button"
                  className="av-hotspot"
                  data-estimated={spot.estimated || undefined}
                  aria-label={`Buka penjelasan ${spot.label}${spot.estimated ? ", posisi di model perkiraan" : ""}`}
                  onClick={() => onHotspot?.(spot)}
                >
                  <span className="av-hotspot__dot" aria-hidden />
                  <span className="av-hotspot__label">
                    {spot.label}
                    {spot.estimated ? " (perkiraan)" : ""}
                  </span>
                </button>
              </Html>
            ))}
            {/* Dari atas, bayangan skid tampak tembus sebagai pita kabur: tidak digambar di tampak atas. */}
            {mode === "top" || mode === "motors" ? null : <GroundShadow />}
          </Canvas>
        </CanvasErrorBoundary>
      ) : (
        fallbackNode
      )}
      {rotatable && webgl ? (
        <div className="av-drone-viewer__controls" role="group" aria-label="Putar model drone">
          <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={() => rotateBy(-ROTATE_STEP_DEG)} aria-label={`Putar ke kiri ${ROTATE_STEP_DEG} derajat`}>
            Putar kiri
          </button>
          <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={() => rotateBy(ROTATE_STEP_DEG)} aria-label={`Putar ke kanan ${ROTATE_STEP_DEG} derajat`}>
            Putar kanan
          </button>
          <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={() => setResetKey((key) => key + 1)}>
            Pandangan awal
          </button>
        </div>
      ) : null}
    </div>
  );
}
