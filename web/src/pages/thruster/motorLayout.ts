import type { TestTarget } from "../../types";

/*
 * Pemetaan nomor motor ke lengan model 3D.
 *
 * TERVERIFIKASI dari kode: Motor N = output Pixhawk N, baik untuk monitoring
 * (SERVO_OUTPUT_RAW servoN_raw) maupun tes (DO_MOTOR_TEST, MOTOR_TEST_ORDER_BOARD).
 *
 * BELUM TERVERIFIKASI: posisi fisik output N pada lengan. Parameter Pixhawk dan diagram
 * wiring di repository kosong. Pemetaan di bawah memakai dua asumsi:
 *   1. urutan default ArduCopter QUAD X (M1 depan-kanan, M2 belakang-kiri,
 *      M3 depan-kiri, M4 belakang-kanan),
 *   2. depan drone = sisi lengan merah (konvensi warna rangka F450).
 * shortcut: ubah tabel ini setelah wiring dan SERVOn_FUNCTION dicek di Mission Planner.
 */
export const MOTOR_LAYOUT_VERIFIED = false;

/** nomor motor -> indeks ARM_LAYOUT (0: +x+z, 1: +x-z, 2: -x-z, 3: -x+z) */
export const MOTOR_ARM: Record<number, number> = { 1: 0, 2: 2, 3: 1, 4: 3 };

export const MOTOR_POSITION_LABEL: Record<number, string> = {
  1: "depan-kanan",
  2: "belakang-kiri",
  3: "depan-kiri",
  4: "belakang-kanan",
};

/** Lengan yang disorot untuk target tes. null = tidak menyorot lengan (seeder). */
export function armsForTarget(target: TestTarget): number[] | null {
  if (target === "seeder") return null;
  if (target === "all_motors") return [0, 1, 2, 3];
  const id = Number(target.replace("motor_", ""));
  return MOTOR_ARM[id] === undefined ? null : [MOTOR_ARM[id]];
}
