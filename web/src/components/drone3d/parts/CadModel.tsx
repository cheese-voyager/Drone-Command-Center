import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Edges, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Box3, LineBasicMaterial, Vector3, type Group, type Mesh } from "three";
import { usePartMaterials, type MaterialName, type PartKey } from "../materials";
import { edgesFor, explodeOffset, matchesPick, pickHandlers, useInspect } from "../inspect";
import { ArmMotorTag } from "./ArmMotorTag";

/** GLB hasil konversi STEP (scripts/step-to-glb.mjs). Mesh dibagikan antar-viewer, material dari DroneLookProvider. */
export const MODEL_URL = `${import.meta.env.BASE_URL}models/astra-versa.glb`;

type CadPart = Exclude<PartKey, "seedBalls" | "motors">;
const CAD_PARTS: CadPart[] = ["frame", "arms", "landingGear", "seedMagazine", "rotaryChamber"];
/** Lama transisi urai, detik. 0 saat reduced motion. */
const EXPLODE_SECONDS = 0.45;
/** Bagian di dalam cangkang: garis sorotannya digambar tembus agar terlihat dari luar. Bagian luar tidak, supaya tidak ramai. */
const INSIDE: PartKey[] = ["rotaryChamber"];

interface CadMesh {
  mesh: Mesh;
  material: MaterialName;
  arm?: number;
  /** Arah urai mm; dihitung dari pusat bounding box mesh CAD. */
  explode: Vector3;
}

function CadPartGroup({ part, items, slots }: { part: CadPart; items: CadMesh[]; slots: Map<string, { group: Group; explode: Vector3 }> }) {
  const m = usePartMaterials(part);
  const inspect = useInspect();
  const lines = useMemo(() => new LineBasicMaterial({ transparent: true, depthTest: !INSIDE.includes(part) }), [part]);
  useEffect(() => () => lines.dispose(), [lines]);
  // Warna garis diubah langsung di material; frameloop "demand" perlu diminta menggambar ulang saat tema berganti.
  const invalidate = useThree((state) => state.invalidate);
  const accent = inspect?.accent;
  useEffect(() => invalidate(), [accent, invalidate]);

  return (
    <group name={part}>
      {items.map(({ mesh, material, arm, explode }) => {
        const selected = matchesPick(inspect?.selected ?? null, part, arm);
        const hovered = !selected && matchesPick(inspect?.hovered ?? null, part, arm);
        if (selected || hovered) {
          lines.color.set(inspect!.accent);
          lines.opacity = selected ? 0.85 : 0.45;
        }
        const motor = part === "arms" && arm !== undefined ? inspect?.armMotors?.[arm] : null;
        return (
          <group
            key={mesh.uuid}
            ref={(group) => {
              if (group) slots.set(mesh.uuid, { group, explode });
              else slots.delete(mesh.uuid);
            }}
          >
            <mesh
              name={mesh.name}
              userData={{ part, arm }}
              geometry={mesh.geometry}
              material={material === "housing" ? m.housing() : material === "rotor" ? m.rotor() : arm === undefined ? m.get(material) : m.arm(arm, material)}
              position={mesh.position}
              quaternion={mesh.quaternion}
              scale={mesh.scale}
              {...pickHandlers(inspect, part, arm)}
            >
              {/* Tepi kuning pelat tengah seperti render CAD (PCB putih bertepi emas). */}
              {part === "frame" && !m.ghosted ? <Edges threshold={30} color="#d1ad2c" /> : null}
              {selected || hovered ? <lineSegments geometry={edgesFor(mesh.geometry)} material={lines} renderOrder={10} raycast={() => null} /> : null}
            </mesh>
            {motor && arm !== undefined ? <ArmMotorTag arm={arm} motor={motor} /> : null}
          </group>
        );
      })}
    </group>
  );
}

/** Arah urai modul benih untuk objek non-CAD (bola benih), sama dengan magazine dan chamber. */
const SEED_MODULE_EXPLODE = explodeOffset("seedBalls", new Vector3());

/**
 * Rangka, lengan, landing gear, magazine, dan rotary chamber dari CAD asli. Menangguhkan render sampai GLB termuat.
 * `children` (bola benih) ikut bergerak bersama modul benih saat urai. Rotor tidak dianimasikan: posisi rotor
 * tidak dilaporkan perangkat (docs/rotary-chamber-integration-gap.md).
 */
export function CadModel({ children }: { children?: ReactNode }) {
  const { scene } = useGLTF(MODEL_URL);
  const inspect = useInspect();
  const invalidate = useThree((state) => state.invalidate);
  const parts = useMemo(() => {
    const grouped = Object.fromEntries(CAD_PARTS.map((part) => [part, [] as CadMesh[]])) as Record<CadPart, CadMesh[]>;
    scene.updateMatrixWorld(true);
    scene.traverse((object) => {
      const { part, material, arm } = object.userData as { part?: CadPart; material?: MaterialName; arm?: number };
      if ((object as Mesh).isMesh && part && material && grouped[part]) {
        const center = new Box3().setFromObject(object).getCenter(new Vector3());
        grouped[part].push({ mesh: object as Mesh, material, arm, explode: explodeOffset(part, center, arm) });
      }
    });
    return grouped;
  }, [scene]);

  // Garis tepi sorotan dihitung satu mesh per jeda idle setelah masuk Inspect, bukan saat hover pertama.
  const pickable = Boolean(inspect?.pickable);
  useEffect(() => {
    if (!pickable) return;
    const queue = CAD_PARTS.flatMap((part) => parts[part].map((item) => item.mesh.geometry));
    let timer = 0;
    const next = () => {
      const geometry = queue.shift();
      if (!geometry) return;
      edgesFor(geometry);
      timer = window.setTimeout(next, 16);
    };
    timer = window.setTimeout(next, 120);
    return () => window.clearTimeout(timer);
  }, [pickable, parts]);

  // Urai: satu nilai kemajuan 0..1 untuk semua mesh, dianimasikan hanya saat berubah (frameloop demand).
  const slots = useRef(new Map<string, { group: Group; explode: Vector3 }>()).current;
  const progress = useRef(0);
  const target = inspect?.exploded ? 1 : 0;
  useEffect(() => invalidate(), [target, invalidate]);
  useFrame((_, delta) => {
    if (progress.current === target) return;
    const step = inspect?.reduced ? 1 : delta / EXPLODE_SECONDS;
    progress.current = target > progress.current ? Math.min(target, progress.current + step) : Math.max(target, progress.current - step);
    const eased = progress.current * progress.current * (3 - 2 * progress.current);
    slots.forEach(({ group, explode }) => group.position.copy(explode).multiplyScalar(eased));
    invalidate();
  });

  return (
    <>
      {CAD_PARTS.map((part) => (
        <CadPartGroup key={part} part={part} items={parts[part]} slots={slots} />
      ))}
      <group
        ref={(group) => {
          if (group) slots.set("seed-module", { group, explode: SEED_MODULE_EXPLODE });
          else slots.delete("seed-module");
        }}
      >
        {children}
      </group>
    </>
  );
}

useGLTF.preload(MODEL_URL);
