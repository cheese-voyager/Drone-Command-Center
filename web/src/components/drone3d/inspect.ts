import { createContext, useContext } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { EdgesGeometry, Vector3, type BufferGeometry } from "three";
import { ARM_LAYOUT } from "./geometry";
import type { PartKey } from "./materials";

/** Komponen yang ditunjuk di mode Inspect. Lengan dibedakan per indeks ARM_LAYOUT. */
export interface PartPick {
  part: PartKey;
  arm?: number;
}

/** Output satu motor yang posisinya pada lengan sudah terverifikasi. */
export interface ArmMotor {
  id: number;
  percent: number;
}

export interface InspectLook {
  pickable: boolean;
  hovered: PartPick | null;
  selected: PartPick | null;
  onHover: (pick: PartPick | null) => void;
  onPick: (pick: PartPick) => void;
  exploded: boolean;
  reduced: boolean;
  /**
   * Motor per indeks lengan untuk label di ujung lengan. null = tidak digambar: tidak ada telemetri motor,
   * atau posisi motor pada lengan belum terverifikasi.
   */
  armMotors: (ArmMotor | null)[] | null;
  /** Warna aksen tema aktif (token CSS --av-primary), untuk garis sorotan. */
  accent: string;
}

export const InspectContext = createContext<InspectLook | null>(null);
export const useInspect = () => useContext(InspectContext);

/** Mesh {part, arm} termasuk pilihan bila komponennya sama dan, untuk lengan, indeksnya sama. */
export function matchesPick(pick: PartPick | null, part: PartKey, arm?: number): boolean {
  if (!pick || pick.part !== part) return false;
  return pick.arm === undefined || arm === undefined || pick.arm === arm;
}

const edgeCache = new WeakMap<BufferGeometry, EdgesGeometry>();
/** Garis tepi dihitung sekali per geometri CAD, bukan setiap hover. */
export function edgesFor(geometry: BufferGeometry): EdgesGeometry {
  let edges = edgeCache.get(geometry);
  if (!edges) {
    edges = new EdgesGeometry(geometry, 30);
    edgeCache.set(geometry, edges);
  }
  return edges;
}

/**
 * Arah urai (mm, ruang model) untuk satu mesh. Modul benih (magazine, chamber, bola) bergerak bersama
 * supaya bola tetap di dalam pipa dan kantong rotor.
 */
export function explodeOffset(part: PartKey, center: Vector3, arm?: number): Vector3 {
  switch (part) {
    case "frame":
      return new Vector3(0, center.y > -10 ? 90 : 55, 0);
    case "arms": {
      const angle = arm === undefined ? Math.atan2(-center.z, center.x) : ARM_LAYOUT[arm].angle;
      return new Vector3(Math.cos(angle) * 80, 20, -Math.sin(angle) * 80);
    }
    case "landingGear":
      return new Vector3(Math.sign(center.x) * 70, -70, 0);
    case "seedMagazine":
    case "rotaryChamber":
    case "seedBalls":
      return new Vector3(0, -40, 60);
    default:
      return new Vector3();
  }
}

/** Penunjuk, hover, dan klik hanya aktif di mode Inspect. Klik setelah orbit (pointer bergeser) diabaikan. */
export function pickHandlers(inspect: InspectLook | null, part: PartKey, arm?: number) {
  if (!inspect?.pickable) return {};
  return {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      inspect.onHover({ part, arm });
    },
    onPointerOut: () => inspect.onHover(null),
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      if (event.delta > 4) return;
      inspect.onPick({ part, arm });
    },
  };
}

