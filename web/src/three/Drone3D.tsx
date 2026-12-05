import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { DroneStatus } from "../api/droneMqtt";
import { gpsFixLabel, num } from "../lib/format";

export type PartId = "battery" | "motor" | "flight" | "gps" | "seed" | "camera";

export interface Hotspot {
  id: PartId;
  label: string;
  value: string;
  tone?: "ok" | "warn" | "bad" | "idle";
  /** halaman tujuan */
  to: string;
}

export const PART_COLOR: Record<PartId, string> = {
  battery: "#e39a1b",
  motor: "#2d5bd8",
  flight: "#7b4bc9",
  gps: "#0e9384",
  seed: "#4c9a2a",
  camera: "#d6456b",
};

const CARBON = "#39433f";
const SHELL = "#eef1ea";
const DEG = Math.PI / 180;

// posisi tiap motor (X-frame), dilihat dari atas: depan = -z
const MOTORS: { id: number; pos: [number, number, number]; dir: 1 | -1 }[] = [
  { id: 1, pos: [1.25, 0.12, -1.25], dir: -1 },
  { id: 2, pos: [-1.25, 0.12, 1.25], dir: -1 },
  { id: 3, pos: [-1.25, 0.12, -1.25], dir: 1 },
  { id: 4, pos: [1.25, 0.12, 1.25], dir: 1 },
];

interface PartProps {
  active: PartId | null;
  hover: PartId | null;
  setHover: (p: PartId | null) => void;
  onPick: (p: PartId) => void;
  interactive: boolean;
}

/** Bungkus bagian drone: kursor, hover, dan klik */
function Part({
  id,
  children,
  position,
  ...p
}: PartProps & { id: PartId; children: React.ReactNode; position?: [number, number, number] }) {
  return (
    <group
      position={position}
      onPointerOver={(e) => {
        if (!p.interactive) return;
        e.stopPropagation();
        p.setHover(id);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        if (!p.interactive) return;
        p.setHover(null);
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        if (!p.interactive) return;
        e.stopPropagation();
        p.onPick(id);
      }}
    >
      {children}
    </group>
  );
}

function glow(id: PartId, p: { active: PartId | null; hover: PartId | null }) {
  return p.hover === id || p.active === id ? 0.55 : 0;
}

function Propeller({ speed, dir }: { speed: number; dir: 1 | -1 }) {
  const g = useRef<THREE.Group>(null);
  const disc = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (!g.current) return;
    g.current.rotation.y += dir * speed * dt;
    if (disc.current) {
      const m = disc.current.material as THREE.MeshBasicMaterial;
      m.opacity = THREE.MathUtils.damp(m.opacity, Math.min(0.13, speed / 160), 6, dt);
    }
  });
  return (
    <group position={[0, 0.2, 0]}>
      <group ref={g}>
        <mesh>
          <boxGeometry args={[1.5, 0.025, 0.14]} />
          <meshStandardMaterial color="#d9ded6" roughness={0.5} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[1.5, 0.025, 0.14]} />
          <meshStandardMaterial color="#d9ded6" roughness={0.5} />
        </mesh>
      </group>
      <mesh ref={disc} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.78, 40]} />
        <meshBasicMaterial color="#2d5bd8" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

type AnchorMap = React.MutableRefObject<Partial<Record<PartId, THREE.Object3D | null>>>;

const ANCHOR_POS: Record<PartId, [number, number, number]> = {
  battery: [0.45, 0.72, 0.1],
  motor: [1.25, 0.55, -1.25],
  flight: [-0.5, 0.3, 0.2],
  gps: [0.1, 1.32, 0.55],
  seed: [0.45, -0.35, 0.1],
  camera: [0.2, 0.05, -0.95],
};

/** Posisi label relatif ke titik di drone (px), supaya tidak saling menumpuk */
const CALLOUT: Record<PartId, { dx: number; dy: number; side: "l" | "r" }> = {
  battery: { dx: 70, dy: -90, side: "r" },
  motor: { dx: 56, dy: -60, side: "r" },
  flight: { dx: -90, dy: -70, side: "l" },
  gps: { dx: -60, dy: -62, side: "l" },
  seed: { dx: 86, dy: 70, side: "r" },
  camera: { dx: -96, dy: 56, side: "l" },
};

function DroneBody({
  status,
  attitude,
  anchors,
  ...p
}: PartProps & { status: DroneStatus | null; attitude: boolean; anchors: AnchorMap }) {
  const root = useRef<THREE.Group>(null);
  const seeds = useRef<THREE.Group>(null);

  const battPct = status ? status.battery.remaining_percent : null;
  const battColor = battPct == null ? "#9aa69f" : status!.battery.low ? "#d8452f" : battPct < 50 ? "#e39a1b" : "#3aa05a";
  const seedFill = status && status.seed.loaded > 0 ? status.seed.remaining / status.seed.loaded : 0;

  useFrame((s, dt) => {
    const r = root.current;
    if (!r) return;
    const t = s.clock.elapsedTime;
    // Mengikuti IMU. Kalau belum ada data, melayang pelan saja.
    const pitch = status?.pitch ?? 0;
    const roll = status?.roll ?? 0;
    const yaw = attitude ? (status?.yaw ?? 0) : 0;
    r.rotation.x = THREE.MathUtils.damp(r.rotation.x, pitch * DEG, 5, dt);
    r.rotation.z = THREE.MathUtils.damp(r.rotation.z, -roll * DEG, 5, dt);
    r.rotation.y = THREE.MathUtils.damp(r.rotation.y, -yaw * DEG, 4, dt);
    r.position.y = 0.05 * Math.sin(t * 1.4);
    if (seeds.current) {
      seeds.current.scale.y = THREE.MathUtils.damp(seeds.current.scale.y, Math.max(0.001, seedFill), 4, dt);
      seeds.current.position.y = -0.62 - (1 - seeds.current.scale.y) * 0.0;
    }
  });

  const motorPct = (id: number) => status?.motors?.find((m) => m.id === id)?.percent ?? 0;

  return (
    <group ref={root}>
      {(Object.keys(ANCHOR_POS) as PartId[]).map((id) => (
        <object3D key={id} ref={(o) => void (anchors.current[id] = o)} position={ANCHOR_POS[id]} />
      ))}
      {/* lengan X */}
      {[Math.PI / 4, -Math.PI / 4].map((a) => (
        <mesh key={a} rotation={[0, a, 0]} position={[0, 0.1, 0]}>
          <boxGeometry args={[3.7, 0.11, 0.2]} />
          <meshStandardMaterial color={CARBON} roughness={0.45} metalness={0.2} />
        </mesh>
      ))}

      {/* motor + propeler */}
      {MOTORS.map((m) => (
        <Part key={m.id} id="motor" {...p} position={m.pos}>
          <mesh>
            <cylinderGeometry args={[0.2, 0.22, 0.26, 24]} />
            <meshStandardMaterial
              color="#3a4644"
              roughness={0.35}
              metalness={0.5}
              emissive={PART_COLOR.motor}
              emissiveIntensity={glow("motor", p)}
            />
          </mesh>
          <mesh position={[0, -0.14, 0]}>
            <torusGeometry args={[0.2, 0.025, 8, 24]} />
            <meshStandardMaterial color={PART_COLOR.motor} />
          </mesh>
          <Propeller speed={motorPct(m.id) * 1.6} dir={m.dir} />
        </Part>
      ))}

      {/* kaki pendarat */}
      {[-0.55, 0.55].map((x) => (
        <group key={x}>
          <mesh position={[x, -0.55, 0]}>
            <boxGeometry args={[0.07, 0.07, 2.0]} />
            <meshStandardMaterial color={CARBON} roughness={0.5} />
          </mesh>
          {[-0.75, 0.75].map((z) => (
            <mesh key={z} position={[x, -0.3, z]} rotation={[0, 0, x > 0 ? -0.18 : 0.18]}>
              <boxGeometry args={[0.06, 0.55, 0.06]} />
              <meshStandardMaterial color={CARBON} roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* badan utama + flight controller (IMU) */}
      <Part id="flight" {...p}>
        <RoundedBox args={[0.95, 0.3, 1.25]} radius={0.09} smoothness={4} position={[0, 0.12, 0]}>
          <meshStandardMaterial
            color={SHELL}
            roughness={0.4}
            emissive={PART_COLOR.flight}
            emissiveIntensity={glow("flight", p) * 0.8}
          />
        </RoundedBox>
        <mesh position={[0, 0.285, 0.05]}>
          <boxGeometry args={[0.5, 0.03, 0.5]} />
          <meshStandardMaterial color={PART_COLOR.flight} roughness={0.5} />
        </mesh>
      </Part>

      {/* baterai (kuning) di atas, warna indikator mengikuti level */}
      <Part id="battery" {...p} position={[0, 0.5, 0.1]}>
        <RoundedBox args={[0.8, 0.32, 1.1]} radius={0.05} smoothness={3}>
          <meshStandardMaterial
            color="#3a4543"
            roughness={0.5}
            emissive={PART_COLOR.battery}
            emissiveIntensity={glow("battery", p) * 0.7}
          />
        </RoundedBox>
        <mesh position={[0, 0.17, 0]}>
          <boxGeometry args={[0.82, 0.03, 0.9 * Math.max(0.05, (battPct ?? 0) / 100)]} />
          <meshStandardMaterial color={battColor} emissive={battColor} emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 0.02, -0.56]}>
          <boxGeometry args={[0.82, 0.3, 0.03]} />
          <meshStandardMaterial color={PART_COLOR.battery} roughness={0.6} />
        </mesh>
      </Part>

      {/* GPS di tiang */}
      <Part id="gps" {...p} position={[0, 0.95, 0.55]}>
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.42, 8]} />
          <meshStandardMaterial color={CARBON} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.07, 32]} />
          <meshStandardMaterial
            color="#f4f6f1"
            roughness={0.35}
            emissive={PART_COLOR.gps}
            emissiveIntensity={glow("gps", p)}
          />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.02, 24]} />
          <meshStandardMaterial color={PART_COLOR.gps} />
        </mesh>
      </Part>

      {/* kamera di depan (-z) */}
      <Part id="camera" {...p} position={[0, 0.02, -0.78]}>
        <mesh>
          <sphereGeometry args={[0.22, 24, 24]} />
          <meshStandardMaterial
            color="#1f2726"
            roughness={0.25}
            metalness={0.4}
            emissive={PART_COLOR.camera}
            emissiveIntensity={glow("camera", p) * 0.8}
          />
        </mesh>
        <mesh position={[0, 0, -0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.08, 20]} />
          <meshStandardMaterial color={PART_COLOR.camera} roughness={0.2} />
        </mesh>
      </Part>

      {/* hopper benih di bawah, level isi mengikuti sisa benih */}
      <Part id="seed" {...p} position={[0, -0.34, 0.1]}>
        <mesh>
          <cylinderGeometry args={[0.42, 0.28, 0.56, 28, 1, true]} />
          <meshStandardMaterial
            color="#dfe9d8"
            transparent
            opacity={0.32}
            roughness={0.1}
            side={THREE.DoubleSide}
            emissive={PART_COLOR.seed}
            emissiveIntensity={glow("seed", p) * 0.6}
          />
        </mesh>
        <group ref={seeds} position={[0, -0.0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.4, 0.29, 0.54, 28]} />
            <meshStandardMaterial color={PART_COLOR.seed} roughness={0.7} />
          </mesh>
        </group>
        <mesh position={[0, -0.34, 0]}>
          <cylinderGeometry args={[0.28, 0.1, 0.14, 20]} />
          <meshStandardMaterial color={CARBON} roughness={0.5} />
        </mesh>
      </Part>
    </group>
  );
}

/** Kamera meluncur ke bagian yang dipilih sebelum pindah halaman */
const HOME_POS = new THREE.Vector3(5.4, 3.1, 6.4);
const FOCUS: Record<PartId, { pos: [number, number, number]; look: [number, number, number] }> = {
  battery: { pos: [1.2, 1.5, 2.2], look: [0, 0.5, 0.1] },
  motor: { pos: [3.1, 1.6, -0.4], look: [1.25, 0.15, -1.25] },
  flight: { pos: [1.4, 1.2, 1.8], look: [0, 0.15, 0] },
  gps: { pos: [1.0, 1.6, 2.2], look: [0, 0.95, 0.55] },
  seed: { pos: [1.5, -0.2, 2.4], look: [0, -0.35, 0.1] },
  camera: { pos: [0.9, 0.5, -2.6], look: [0, 0.02, -0.78] },
};

function CameraRig({ target, controls }: { target: PartId | null; controls: React.RefObject<any> }) {
  const { camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const zoom = size.width < 700 ? 0.55 : 1;
  if (cam.zoom !== zoom) {
    cam.zoom = zoom;
    cam.updateProjectionMatrix();
  }
  const look = useRef(new THREE.Vector3(0, 0.2, 0));
  useFrame((_, dt) => {
    const c = controls.current;
    if (target) {
      const f = FOCUS[target];
      camera.position.x = THREE.MathUtils.damp(camera.position.x, f.pos[0], 4.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, f.pos[1], 4.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, f.pos[2], 4.5, dt);
      look.current.x = THREE.MathUtils.damp(look.current.x, f.look[0], 4.5, dt);
      look.current.y = THREE.MathUtils.damp(look.current.y, f.look[1], 4.5, dt);
      look.current.z = THREE.MathUtils.damp(look.current.z, f.look[2], 4.5, dt);
      if (c) c.target.copy(look.current);
      camera.lookAt(look.current);
    }
  });
  return null;
}

/** Menghitung posisi layar tiap label dari titik anchor 3D, lalu menggerakkan elemen DOM-nya */
function Projector({
  anchors,
  chips,
  visible,
}: {
  anchors: AnchorMap;
  chips: React.MutableRefObject<Partial<Record<PartId, HTMLDivElement | null>>>;
  visible: boolean;
}) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    (Object.keys(ANCHOR_POS) as PartId[]).forEach((id) => {
      const a = anchors.current[id];
      const el = chips.current[id];
      if (!a || !el) return;
      a.getWorldPosition(v);
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.opacity = visible && v.z < 1 ? "1" : "0";
    });
  });
  return null;
}

export function buildHotspots(s: DroneStatus | null): Hotspot[] {
  const pct = s?.battery.remaining_percent;
  const motors = s?.motors;
  const avgMotor = motors && motors.length ? motors.reduce((a, m) => a + m.percent, 0) / motors.length : null;
  return [
    {
      id: "battery",
      label: "Baterai",
      value: pct == null ? "—" : `${Math.round(pct)}%`,
      tone: !s ? "idle" : s.battery.low ? "bad" : pct! < 50 ? "warn" : "ok",
      to: "/baterai",
    },
    { id: "motor", label: "Motor", value: avgMotor == null ? "—" : `${Math.round(avgMotor)}%`, tone: avgMotor ? "ok" : "idle", to: "/motor" },
    {
      id: "flight",
      label: "Penerbangan",
      value: s ? `${num(s.alt, 0, "m")}` : "—",
      tone: s?.armed ? "ok" : "idle",
      to: "/penerbangan",
    },
    {
      id: "gps",
      label: "GPS",
      value: s ? `${gpsFixLabel(s.gps_fix)}${s.satellites != null ? ` · ${s.satellites}` : ""}` : "—",
      tone: !s || s.gps_fix == null ? "idle" : s.gps_fix >= 3 ? "ok" : "warn",
      to: "/peta",
    },
    {
      id: "seed",
      label: "Benih",
      value: s ? `${s.seed.remaining}/${s.seed.loaded}` : "—",
      tone: !s ? "idle" : s.seed.loaded > 0 && s.seed.remaining === 0 ? "bad" : "ok",
      to: "/benih",
    },
    { id: "camera", label: "Kamera", value: "Live", tone: "idle", to: "/kamera" },
  ];
}

interface Props {
  status: DroneStatus | null;
  /** dashboard: bisa diklik dan pindah halaman. false: hanya tampilan (halaman Penerbangan) */
  interactive?: boolean;
  onNavigate?: (to: string) => void;
  /** putar badan sesuai yaw (halaman Penerbangan) */
  attitude?: boolean;
  /** tampilkan label nilai langsung di atas drone */
  labels?: boolean;
  className?: string;
}

export default function Drone3D({
  status,
  interactive = false,
  onNavigate,
  attitude = false,
  labels = false,
  className,
}: Props) {
  const [hover, setHover] = useState<PartId | null>(null);
  const [active, setActive] = useState<PartId | null>(null);
  // berhenti berputar sendiri begitu pengguna menggeser model
  const [touched, setTouched] = useState(false);
  const controls = useRef<any>(null);
  const anchors: AnchorMap = useRef({});
  const chips = useRef<Partial<Record<PartId, HTMLDivElement | null>>>({});
  const hotspots = useMemo(() => buildHotspots(status), [status]);
  const narrow = typeof window !== "undefined" && window.innerWidth < 700;
  const k = narrow ? 0.55 : 1;

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  function pick(p: PartId) {
    if (active) return;
    setActive(p);
    document.body.style.cursor = "";
    const to = hotspots.find((h) => h.id === p)!.to;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => onNavigate?.(to), reduce ? 0 : 620);
  }

  const partProps = { active, hover, setHover, onPick: pick, interactive };

  return (
    <div className={className} style={{ position: "relative", width: "100%", height: "100%" }}>
      <Canvas
        shadows={false}
        dpr={[1, 2]}
        camera={{ position: HOME_POS.toArray(), fov: 36, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true }}
        aria-label="Model 3D drone"
      >
        <Suspense fallback={null}>
          <hemisphereLight args={["#ffffff", "#aab8a4", 1.15]} />
          <directionalLight position={[4, 7, 3]} intensity={2.1} />
          <directionalLight position={[-5, 3, -4]} intensity={0.7} color="#cfe0ff" />
          <group position={[0, 0.3, 0]}>
            <DroneBody status={status} attitude={attitude} anchors={anchors} {...partProps} />
          </group>
          <Projector anchors={anchors} chips={chips} visible={labels && !active} />
          <ContactShadows position={[0, -1.25, 0]} opacity={0.38} scale={9} blur={2.6} far={3} color="#2b3a2e" />
          <OrbitControls
            ref={controls}
            onStart={() => setTouched(true)}
            enabled={!active}
            enablePan={false}
            enableDamping
            minDistance={3.2}
            maxDistance={10}
            minPolarAngle={0.25}
            maxPolarAngle={Math.PI / 2 + 0.25}
            autoRotate={!hover && !active && !attitude && !touched}
            autoRotateSpeed={0.55}
            target={[0, 0.2, 0]}
          />
          <CameraRig target={active} controls={controls} />
        </Suspense>
      </Canvas>
      {labels && (
        <div className="chip-layer" aria-hidden={false}>
          {hotspots.map((h) => (
            <div key={h.id} className="chip-pos" ref={(el) => void (chips.current[h.id] = el)} style={{ opacity: 0 }}>
              <svg className="chip-line" width="1" height="1" aria-hidden="true">
                <line x1="0" y1="0" x2={CALLOUT[h.id].dx * k} y2={CALLOUT[h.id].dy * k} stroke={PART_COLOR[h.id]} strokeWidth="1.6" />
                <circle r="4.5" fill="#fff" stroke={PART_COLOR[h.id]} strokeWidth="2.2" />
              </svg>
              <div
                className="chip-box"
                style={{
                  transform: `translate(${CALLOUT[h.id].dx * k}px, ${CALLOUT[h.id].dy * k}px) translate(${CALLOUT[h.id].side === "l" ? "-100%" : "0"}, -50%)`,
                }}
              >
              <button
                type="button"
                className={`chip${hover === h.id ? " is-hover" : ""} tone-${h.tone ?? "idle"}`}
                style={{ ["--hue" as string]: PART_COLOR[h.id] }}
                onPointerEnter={() => setHover(h.id)}
                onPointerLeave={() => setHover(null)}
                onClick={() => pick(h.id)}
                aria-label={`Buka halaman ${h.label}`}
              >
                <span className="chip-dot" />
                <span className="chip-label">{h.label}</span>
                <span className="chip-value">{h.value}</span>
              </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
