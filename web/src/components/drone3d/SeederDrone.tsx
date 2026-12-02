import { DroneLookProvider, type PartKey } from "./materials";
import { GROUND_OFFSET } from "./geometry";
import { Arms } from "./parts/Arms";
import { Frame } from "./parts/Frame";
import { LandingGear } from "./parts/LandingGear";
import { MotorAssumption } from "./parts/MotorAssumption";
import { RotaryChamber } from "./parts/RotaryChamber";
import { SeedBalls } from "./parts/SeedBalls";
import { SeedMagazine } from "./parts/SeedMagazine";

export interface DroneAttitude {
  /** Derajat, positif = hidung naik (sesuai `pitch` dari backend, math.degrees). */
  pitch?: number | null;
  /** Derajat, positif = sayap kanan turun. */
  roll?: number | null;
}

export interface SeederDroneProps {
  /** Satu atau beberapa bagian yang disorot; bagian lain menjadi bayangan tipis. */
  highlight?: PartKey | PartKey[] | null;
  transparentSeeder?: boolean;
  /** Rasio isi seed 0..1 dari telemetri. null/undefined = tidak ada data, magazine digambar kosong. */
  seedFill?: number | null;
  attitude?: DroneAttitude | null;
  /** Motor tidak ada di referensi CAD. Default mati. */
  showMotorAssumption?: boolean;
  /** Indeks lengan (ARM_LAYOUT) yang disorot; lengan lain diredam. */
  armFocus?: number[] | null;
}

const MAX_TILT = 45;
const toRad = (deg: number | null | undefined) =>
  deg === null || deg === undefined || !Number.isFinite(deg) ? 0 : (Math.max(-MAX_TILT, Math.min(MAX_TILT, deg)) * Math.PI) / 180;

/**
 * Drone seeder ASTRA VERSA (F450 + seed dispenser), satuan dunia 1 = 100 mm,
 * skid menyentuh y = 0. Tanpa Canvas: bisa dipakai di scene mana pun.
 */
export function SeederDrone({ highlight = null, transparentSeeder = false, seedFill, attitude, showMotorAssumption = false, armFocus = null }: SeederDroneProps) {
  return (
    <DroneLookProvider highlight={highlight === null ? null : Array.isArray(highlight) ? highlight : [highlight]} transparentSeeder={transparentSeeder} armFocus={armFocus}>
      <group scale={0.01}>
        <group position-y={GROUND_OFFSET} rotation={[-toRad(attitude?.pitch), 0, toRad(attitude?.roll)]}>
          <Frame />
          <Arms />
          <LandingGear />
          <SeedMagazine />
          <RotaryChamber />
          <SeedBalls fill={seedFill} />
          {showMotorAssumption ? <MotorAssumption /> : null}
        </group>
      </group>
    </DroneLookProvider>
  );
}
