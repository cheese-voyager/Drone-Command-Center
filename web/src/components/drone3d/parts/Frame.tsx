import { useMemo } from "react";
import { Edges } from "@react-three/drei";
import { buildLowerPlateGeometry, buildTopPlateGeometry } from "../geometry";
import { usePartMaterials } from "../materials";

/** Pelat tengah atas (PCB putih bertepi kuning di render CAD) dan pelat mounting bawah. */
export function Frame() {
  const top = useMemo(buildTopPlateGeometry, []);
  const lower = useMemo(buildLowerPlateGeometry, []);
  const m = usePartMaterials("frame");

  return (
    <group name="frame">
      <mesh geometry={top} material={m.get("plate")} castShadow receiveShadow>
        {m.ghosted ? null : <Edges threshold={20} color="#d1ad2c" />}
      </mesh>
      <mesh geometry={lower} material={m.get("plate")} castShadow receiveShadow>
        {m.ghosted ? null : <Edges threshold={20} color="#d1ad2c" />}
      </mesh>
    </group>
  );
}
