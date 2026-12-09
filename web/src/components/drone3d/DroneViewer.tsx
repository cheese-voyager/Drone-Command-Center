import { useLayoutEffect, useRef, useState, type ElementRef, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Html, Lightformer, OrbitControls, OrthographicCamera } from "@react-three/drei";
import { NeutralToneMapping, Vector3 } from "three";
import type { DroneHotspot } from "./hotspots";
import { GroundShadow } from "./GroundShadow";
import { armTip } from "./geometry";
import { CanvasErrorBoundary } from "../../pages/landing/scene/core/CanvasErrorBoundary";
import { SeederDrone, type SeederDroneProps } from "./SeederDrone";
import type { PartKey } from "./materials";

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
  full: { direction: [1, 0.62, 1.25], up: [0, 1, 0], target: [0, 0.98, 0], frame: [5, 3.7], label: "tampak three-quarter" },
  top: { direction: [0, 1, 0], up: [0, 0, -1], target: [0, 1, 0], frame: [3.7, 3.7], label: "tampak atas" },
  // Tampak atas dengan sisi lengan merah (+x) menghadap ke atas layar, untuk tata letak motor.
  motors: { direction: [0, 1, 0], up: [1, 0, 0], target: [0, 1, 0], frame: [5.4, 5.4], label: "tampak atas tata letak motor" },
  front: { direction: [0, 0, 1], up: [0, 1, 0], target: [0, 0.95, 0], frame: [3.6, 2.2], label: "tampak depan" },
  // Agak frontal supaya chamber terlihat lewat bukaan lengkung landing gear.
  seed: { direction: [0.45, 0.22, 1], up: [0, 1, 0], target: [0, 0.82, 0], frame: [2, 1.75], label: "fokus mekanisme seed" },
  "seed-transparent": { direction: [0.45, 0.22, 1], up: [0, 1, 0], target: [0, 0.82, 0], frame: [2, 1.75], label: "mekanisme seed transparan" },
  // Close-up rotary chamber: hampir frontal agar sekat S dan kantong rotor terbaca.
  chamber: { direction: [0.32, 0.14, 1], up: [0, 1, 0], target: [0, 0.72, 0], frame: [1.55, 1.45], label: "close-up rotary chamber" },
  "chamber-transparent": { direction: [0.32, 0.14, 1], up: [0, 1, 0], target: [0, 0.72, 0], frame: [1.55, 1.45], label: "rotary chamber transparan" },
  highlight: { direction: [1, 0.62, 1.25], up: [0, 1, 0], target: [0, 0.98, 0], frame: [5, 3.7], label: "sorotan komponen" },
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

/** Kamera ortografis tetap per mode, tanpa animasi perpindahan (MOTION 1, aman untuk reduced motion). */
function ViewRig({ mode, resetKey }: { mode: DroneViewMode; resetKey: number }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const controls = useThree((state) => state.controls) as { update?: () => void } | null;

  useLayoutEffect(() => {
    const view = VIEWS[mode];
    const target = new Vector3(...view.target);
    camera.up.set(...view.up);
    camera.position.copy(new Vector3(...view.direction).normalize().multiplyScalar(12).add(target));
    camera.lookAt(target);
    camera.zoom = Math.min(size.width / view.frame[0], size.height / view.frame[1]);
    camera.updateProjectionMatrix();
    // Kontrol orbit menyimpan sudut sendiri: sinkronkan agar "Pandangan awal" benar-benar kembali.
    controls?.update?.();
    invalidate();
  }, [camera, controls, size.width, size.height, mode, resetKey, invalidate]);

  return null;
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
}

const ROTATE_STEP_DEG = 30;

export function DroneViewer({ mode = "full", highlight = "frame", focusParts, interactive = false, rotatable = false, hotspots, onHotspot, className, fallback, children, armLabels, ...drone }: DroneViewerProps) {
  const [webgl, setWebgl] = useState(detectWebGL);
  const [resetKey, setResetKey] = useState(0);
  const controlsRef = useRef<ElementRef<typeof OrbitControls>>(null);
  const view = VIEWS[mode];
  const reduced = prefersReducedMotion();
  const fallbackNode = fallback ?? (
    <p className="av-empty av-drone-viewer__fallback" role="status">
      Tampilan 3D tidak tersedia di perangkat ini (WebGL tidak aktif).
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
    <div className={`av-drone-viewer${className ? ` ${className}` : ""}`} role="img" aria-label={`Model 3D drone seeder ASTRA VERSA, ${view.label}`}>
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
          >
            <OrthographicCamera makeDefault near={0.1} far={40} />
            <ViewRig mode={mode} resetKey={resetKey} />
            {interactive ? <OrbitControls makeDefault target={view.target} enableDamping={!reduced} enablePan={false} /> : null}
            {/* Mode putar tanpa damping: viewer hanya merender saat ada perubahan, jadi inersia akan berhenti di tengah jalan. */}
            {rotatable && !interactive ? (
              <OrbitControls ref={controlsRef} makeDefault target={view.target} enableDamping={false} enablePan={false} enableZoom={false} minPolarAngle={0.2} maxPolarAngle={Math.PI / 2 - 0.04} />
            ) : null}

            <hemisphereLight args={["#ffffff", "#c9d4c5", 0.9]} />
            <directionalLight position={[3.5, 6, 4.5]} intensity={1.7} />
            <directionalLight position={[-4, 3, -3]} intensity={0.55} />
            <Environment resolution={128} frames={1}>
              <Lightformer form="rect" intensity={1.4} position={[0, 5, 2]} scale={[8, 3, 1]} />
              <Lightformer form="rect" intensity={0.6} position={[-5, 2, 0]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
              <Lightformer form="rect" intensity={0.4} position={[5, 1, -2]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
            </Environment>

            <SeederDrone
              {...drone}
              highlight={mode === "highlight" ? highlight : focusParts ?? null}
              transparentSeeder={mode === "seed-transparent" || mode === "chamber-transparent"}
            />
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
