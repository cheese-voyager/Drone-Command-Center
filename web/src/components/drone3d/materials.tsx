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
 * File STEP tidak membawa warna (semua abu-biru default SolidWorks): warna lengan,
 * landing gear, ujung batang, pelat, dan housing mengikuti render CAD di "Foto Drone.zip".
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
    // Rotor tembus pandang (mode transparan) agar bola di kantong terlihat, seperti render CAD seeder.
    rotorClear: new MeshPhysicalMaterial({ color: "#e2c39b", roughness: 0.4, transparent: true, opacity: 0.45, depthWrite: false, side: DoubleSide }),
    shaft: new MeshStandardMaterial({ color: "#a9aea9", roughness: 0.28, metalness: 0.85 }),
    seed: new MeshStandardMaterial({ color: "#7c6449", roughness: 0.92 }),
    motor: new MeshStandardMaterial({ color: "#59605c", roughness: 0.4, metalness: 0.6, transparent: true, opacity: 0.55 }),
    // Tanpa pencahayaan: bagian yang diredam tidak boleh ikut menyala dan membentuk bidang terang di close-up.
    ghost: new MeshBasicMaterial({ color: "#8a9a92", transparent: true, opacity: 0.09, depthWrite: false }),
    // X-ray mode Inspect: cangkang tetap terbaca sebagai bentuk (masih kena cahaya), isinya terlihat.
    xray: new MeshStandardMaterial({ color: "#a9b8b0", roughness: 0.6, transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide }),
  };
}

export type DroneMaterials = ReturnType<typeof createMaterials>;
export type MaterialName = Exclude<keyof DroneMaterials, "ghost" | "housingClear" | "rotorClear" | "xray">;

/** Bagian yang menjadi cangkang tembus saat X-ray; mekanisme benih tetap padat agar terlihat dari luar. */
const XRAY_SHELL: PartKey[] = ["frame", "arms", "landingGear", "seedMagazine", "motors"];

interface DroneLook {
  materials: DroneMaterials;
  highlight: PartKey[] | null;
  transparentSeeder: boolean;
  /** Indeks lengan yang disorot; lengan lain diredam. null = semua normal. */
  armFocus: number[] | null;
  xray: boolean;
}

const LookContext = createContext<DroneLook | null>(null);

export function DroneLookProvider({
  highlight,
  transparentSeeder,
  armFocus = null,
  xray = false,
  children,
}: {
  highlight: PartKey[] | null;
  transparentSeeder: boolean;
  armFocus?: number[] | null;
  xray?: boolean;
  children: ReactNode;
}) {
  const materials = useMemo(createMaterials, []);
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials]);
  const value = useMemo(() => ({ materials, highlight, transparentSeeder, armFocus, xray }), [materials, highlight, transparentSeeder, armFocus, xray]);
  return <LookContext.Provider value={value}>{children}</LookContext.Provider>;
}

/**
 * Material untuk satu bagian. Sorotan (highlight/armFocus) meredam bagian lain menjadi bayangan tipis.
 * X-ray: cangkang tembus, dan bila ada sorotan, bagian di luar sorotan memakai X-ray, bukan bayangan,
 * supaya konteks bentuk drone tetap terbaca di mode Inspect.
 */
export function usePartMaterials(part: PartKey) {
  const look = useContext(LookContext);
  if (!look) throw new Error("Komponen drone harus berada di dalam DroneLookProvider");
  const { materials, highlight, transparentSeeder, armFocus, xray } = look;
  const outside = highlight !== null && !highlight.includes(part);
  const ghosted = outside && !xray;
  const dim = xray ? materials.xray : materials.ghost;
  const dimmed = outside || (highlight === null && xray && XRAY_SHELL.includes(part));

  return {
    ghosted,
    get(name: MaterialName): Material {
      return dimmed ? dim : materials[name];
    },
    /** Material satu lengan: diredam bila ada sorotan lengan dan lengan ini tidak termasuk. */
    arm(index: number, name: MaterialName): Material {
      if (dimmed || (armFocus !== null && !armFocus.includes(index))) return dim;
      return materials[name];
    },
    /** Housing seed mechanism: bening bila mode transparan aktif. */
    housing(): Material {
      if (dimmed) return dim;
      return transparentSeeder ? materials.housingClear : materials.housing;
    },
    rotor(): Material {
      if (dimmed) return dim;
      return transparentSeeder ? materials.rotorClear : materials.rotor;
    },
  };
}
