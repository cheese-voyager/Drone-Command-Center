import { useMemo } from "react";
import { ARM_LAYOUT, buildArmGeometry } from "../geometry";
import { usePartMaterials } from "../materials";

export function Arms() {
  const geometry = useMemo(buildArmGeometry, []);
  const m = usePartMaterials("arms");

  return (
    <group name="arms">
      {ARM_LAYOUT.map((arm, index) => (
        <mesh key={arm.angle} geometry={geometry} material={m.arm(index, arm.color)} rotation-y={arm.angle} castShadow receiveShadow />
      ))}
    </group>
  );
}
