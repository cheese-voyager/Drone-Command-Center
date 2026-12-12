import { Vector3 } from "three";

/*
 * Dimensi dalam milimeter, diukur dari "drone Astraversa.STEP" (SolidWorks 2026) yang
 * dikonversi ke public/models/astra-versa.glb oleh scripts/step-to-glb.mjs.
 * Origin: pusat pelat atas, y = 0 di permukaan atas lengan, +z = depan (muka rotary
 * chamber), +x = kanan penonton dari depan (sisi lengan merah).
 * Angka hanya untuk penempatan bola benih, label, dan bayangan: bentuk drone sepenuhnya dari GLB.
 */
export const DIM = {
  armReach: 229.4, // pusat dudukan motor dari sumbu (STEP)
  groundOffset: 220.6, // permukaan atas lengan ke dasar karet kaki (STEP)
  gearFootX: 120, // sumbu pipa skid "carbon pipe 280"
  skidLength: 280,
  boxFloorY: -101, // lantai dalam magazine
  boxCenterX: -2, // magazine dalam x -62..58, z -19..19
  drumX: -3, // pusat drum "chamber small 2.0"
  drumY: -164.5,
  drumRadius: 35.5,
  // shortcut: diameter seed bomb tidak ada di STEP, 22 mm dipertahankan dari estimasi lama; ganti bila ukuran benih diketahui.
  ballRadius: 11,
} as const;

export const GROUND_OFFSET = DIM.groundOffset;

/*
 * Empat lengan konfigurasi X. Indeks dipakai untuk sorotan per lengan dan label motor.
 * Warna mengikuti render CAD tampak depan (merah kanan, biru kiri); STEP tidak membawa warna.
 */
export const ARM_LAYOUT = [
  { angle: -Math.PI / 4, color: "armRed" },
  { angle: Math.PI / 4, color: "armRed" },
  { angle: (3 * Math.PI) / 4, color: "armBlue" },
  { angle: (-3 * Math.PI) / 4, color: "armBlue" },
] as const;

/** Posisi dunia (satuan 100 mm) dudukan motor di ujung lengan ke-`index`. */
export function armTip(index: number): [number, number, number] {
  const { angle } = ARM_LAYOUT[index];
  const r = DIM.armReach / 100;
  return [Math.cos(angle) * r, GROUND_OFFSET / 100 + 0.04, -Math.sin(angle) * r];
}

/** Posisi kantong bola di rotor, relatif pusat drum. */
export const ROTOR_POCKETS: [number, number][] = [
  [-16, 9],
  [15, -11],
];

/** Pusat bola di dalam dua pipa Y, bawah dulu (dekat drum), lalu atas. */
const CHUTE_SLOTS: [number, number][] = [
  [24, -126],
  [34, -108],
];

/** Slot bola berurutan dari bawah ke atas: 2 kantong rotor, 2 per pipa, lalu 2 baris x 5 di magazine. */
export function seedSlots(): Vector3[] {
  const { drumX, drumY, ballRadius, boxFloorY, boxCenterX } = DIM;
  const slots: Vector3[] = ROTOR_POCKETS.map(([x, y]) => new Vector3(drumX + x, drumY + y, 0));
  for (const [x, y] of CHUTE_SLOTS) {
    for (const side of [-1, 1]) slots.push(new Vector3(boxCenterX + side * x, y, 0));
  }
  for (const row of [0, 1]) {
    for (const x of [-48, -24, 0, 24, 48]) slots.push(new Vector3(boxCenterX + x, boxFloorY + ballRadius + 1 + row * ballRadius * 2, 0));
  }
  return slots;
}

/** Jumlah bola yang ditampilkan untuk rasio isi 0..1. null = data tidak ada, tidak ada bola. */
export function visibleSeedCount(fill: number | null | undefined, capacity: number): number {
  if (fill === null || fill === undefined || !Number.isFinite(fill)) return 0;
  return Math.round(Math.min(1, Math.max(0, fill)) * capacity);
}
