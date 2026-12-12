import { Html } from "@react-three/drei";
import { ARM_LAYOUT, DIM } from "../geometry";
import type { ArmMotor } from "../inspect";

/** Tinggi label di atas dudukan motor (mm). Motor dan baling-baling tidak digambar: tidak ada di STEP. */
const LIFT = 40;

/**
 * Label output motor di ujung lengan (mode Inspect): teks data, bukan geometri, supaya tidak terbaca
 * sebagai baling-baling. Dirender di DOM sehingga warnanya mengikuti token tema secara langsung, dan ikut
 * bergerak bersama lengan saat urai dan saat attitude berubah. Tembus pointer agar orbit tidak terhalang.
 */
export function ArmMotorTag({ arm, motor }: { arm: number; motor: ArmMotor }) {
  const { angle } = ARM_LAYOUT[arm];
  const percent = Math.max(0, Math.min(100, motor.percent));
  return (
    <Html position={[Math.cos(angle) * DIM.armReach, LIFT, -Math.sin(angle) * DIM.armReach]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <span className="ov-armtag" aria-hidden>
        <span className="ov-armtag__id">M{motor.id}</span>
        <span className="av-num">{Math.round(percent)}%</span>
        <span className="ov-armtag__bar">
          <span style={{ width: `${percent}%` }} />
        </span>
      </span>
    </Html>
  );
}
