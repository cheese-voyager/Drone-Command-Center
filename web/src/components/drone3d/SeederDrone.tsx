import { DroneLookProvider, type PartKey } from "./materials";
import { GROUND_OFFSET } from "./geometry";
import { CadModel } from "./parts/CadModel";
import { MotorAssumption } from "./parts/MotorAssumption";
import { SeedBalls } from "./parts/SeedBalls";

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
  /** Motor tidak ada di file STEP. Default mati. */
  showMotorAssumption?: boolean;
  /** Indeks lengan (ARM_LAYOUT) yang disorot; lengan lain diredam. */
  armFocus?: number[] | null;
  /** Cangkang tembus pandang agar mekanisme benih terlihat (mode Inspect). */
  xray?: boolean;
}

const MAX_TILT = 45;
const toRad = (deg: number | null | undefined) =>
  deg === null || deg === undefined || !Number.isFinite(deg) ? 0 : (Math.max(-MAX_TILT, Math.min(MAX_TILT, deg)) * Math.PI) / 180;

/**
 * Drone seeder ASTRA VERSA dari CAD asli (GLB), satuan dunia 1 = 100 mm, kaki menyentuh y = 0.
 * Tanpa Canvas: bisa dipakai di scene mana pun, di dalam <Suspense> karena GLB dimuat async.
 */
export function SeederDrone({ highlight = null, transparentSeeder = false, seedFill, attitude, showMotorAssumption = false, armFocus = null, xray = false }: SeederDroneProps) {
  return (
    <DroneLookProvider highlight={highlight === null ? null : Array.isArray(highlight) ? highlight : [highlight]} transparentSeeder={transparentSeeder} armFocus={armFocus} xray={xray}>
      <group scale={0.01}>
        <group position-y={GROUND_OFFSET} rotation={[-toRad(attitude?.pitch), 0, toRad(attitude?.roll)]}>
          <CadModel>
            <SeedBalls fill={seedFill} />
          </CadModel>
          {showMotorAssumption ? <MotorAssumption /> : null}
        </group>
      </group>
    </DroneLookProvider>
  );
}
