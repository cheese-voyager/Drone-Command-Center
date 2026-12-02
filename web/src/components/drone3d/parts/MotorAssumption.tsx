import { useMemo } from "react";
import { CylinderGeometry } from "three";
import { DIM } from "../geometry";
import { usePartMaterials } from "../materials";

/*
 * ASUMSI VISUAL: motor tidak ada di render CAD. Hanya silinder generik di atas dudukan
 * motor, semi-transparan supaya tidak terbaca sebagai komponen terverifikasi.
 * Baling-baling, baterai, flight controller, dan elektronik lain sengaja tidak dimodelkan.
 */
export function MotorAssumption() {
  const geometry = useMemo(() => new CylinderGeometry(14, 14, 18, 24).translate(0, 9 + 0.5, 0), []);
  const m = usePartMaterials("motors");

  return (
    <group name="motors">
      {[45, 135, 225, 315].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return <mesh key={deg} geometry={geometry} material={m.get("motor")} position={[Math.cos(a) * DIM.armReach, 0, Math.sin(a) * DIM.armReach]} />;
      })}
    </group>
  );
}
