import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { Color, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, type Material, type MeshPhysicalMaterialParameters } from "three";

export type PartKey = "frame" | "arms" | "landingGear" | "seedMagazine" | "rotaryChamber" | "seedBalls" | "motors";

export const PART_LABELS: Record<PartKey, string> = {
  frame: "Rangka tengah",
  arms: "Lengan",
  landingGear: "Landing gear",
  seedMagazine: "Magazine benih",
  rotaryChamber: "Rotary chamber",
  seedBalls: "Seed bomb",
  motors: "Motor (asumsi visual)",
};

/*
 * Warna lengan, landing gear, ujung batang, pelat, dan housing mengikuti render CAD.
 * Seed bomb berwarna tanah (render CAD memakai abu-abu default). Nada merah dan
 * biru diredam sedikit agar tidak tampak seperti mainan.
 */
function createMaterials() {
  const physical = (color: string, roughness: number, extra: MeshPhysicalMaterialParameters = {}) =>
    new MeshPhysicalMaterial({ color: new Color(color), roughness, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.5, ...extra });

  return {
    armRed: physical("#c0213f", 0.48),
    armBlue: physical("#6a70d8", 0.48),
    plate: physical("#eef0ea", 0.6, { clearcoat: 0.1 }),
    plateEdge: new MeshStandardMaterial({ color: "#d1ad2c", roughness: 0.5 }),
    gear: physical("#1e2421", 0.55, { clearcoat: 0.3 }),
    carbon: new MeshStandardMaterial({ color: "#3a3f3c", roughness: 0.35, metalness: 0.35 }),
    cap: new MeshStandardMaterial({ color: "#ecc79b", roughness: 0.85 }),
    mount: new MeshStandardMaterial({ color: "#8d938e", roughness: 0.45, metalness: 0.15 }),
    housing: physical("#cdd1cb", 0.38, { clearcoat: 0.35, side: DoubleSide }),
    housingClear: new MeshPhysicalMaterial({
      color: "#dfe6e1",
      roughness: 0.12,
      metalness: 0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: DoubleSide,
    }),
    rotor: physical("#e2c39b", 0.5),
    shaft: new MeshStandardMaterial({ color: "#a9aea9", roughness: 0.28, metalness: 0.85 }),
    seed: new MeshStandardMaterial({ color: "#7c6449", roughness: 0.92 }),
    motor: new MeshStandardMaterial({ color: "#59605c", roughness: 0.4, metalness: 0.6, transparent: true, opacity: 0.55 }),
    // Tanpa pencahayaan: bagian yang diredam tidak boleh ikut menyala dan membentuk bidang terang di close-up.
    ghost: new MeshBasicMaterial({ color: "#8a9a92", transparent: true, opacity: 0.09, depthWrite: false }),
  };
}

export type DroneMaterials = ReturnType<typeof createMaterials>;
export type MaterialName = Exclude<keyof DroneMaterials, "ghost" | "housingClear">;

interface DroneLook {
  materials: DroneMaterials;
  highlight: PartKey[] | null;
  transparentSeeder: boolean;
  /** Indeks lengan yang disorot; lengan lain diredam. null = semua normal. */
  armFocus: number[] | null;
}

const LookContext = createContext<DroneLook | null>(null);

export function DroneLookProvider({
  highlight,
  transparentSeeder,
  armFocus = null,
  children,
}: {
  highlight: PartKey[] | null;
  transparentSeeder: boolean;
  armFocus?: number[] | null;
  children: ReactNode;
}) {
  const materials = useMemo(createMaterials, []);
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials]);
  const value = useMemo(() => ({ materials, highlight, transparentSeeder, armFocus }), [materials, highlight, transparentSeeder, armFocus]);
  return <LookContext.Provider value={value}>{children}</LookContext.Provider>;
}

/** Material untuk satu bagian: menjadi bayangan tipis saat bagian lain sedang disorot. */
export function usePartMaterials(part: PartKey) {
  const look = useContext(LookContext);
  if (!look) throw new Error("Komponen drone harus berada di dalam DroneLookProvider");
  const { materials, highlight, transparentSeeder, armFocus } = look;
  const ghosted = highlight !== null && !highlight.includes(part);

  return {
    ghosted,
    get(name: MaterialName): Material {
      return ghosted ? materials.ghost : materials[name];
    },
    /** Material satu lengan: diredam bila ada sorotan lengan dan lengan ini tidak termasuk. */
    arm(index: number, name: MaterialName): Material {
      if (ghosted || (armFocus !== null && !armFocus.includes(index))) return materials.ghost;
      return materials[name];
    },
    /** Housing seed mechanism: bening bila mode transparan aktif. */
    housing(): Material {
      if (ghosted) return materials.ghost;
      return transparentSeeder ? materials.housingClear : materials.housing;
    },
  };
}
