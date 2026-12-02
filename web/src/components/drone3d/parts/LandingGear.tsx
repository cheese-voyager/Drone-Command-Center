import { useMemo } from "react";
import { CylinderGeometry, SphereGeometry } from "three";
import { DIM, buildGearArchGeometry } from "../geometry";
import { usePartMaterials } from "../materials";

/** Batang sepanjang sumbu z dengan tutup krem di kedua ujung. */
function Rod({ x, y, length, radius, capRadius, capLength }: { x: number; y: number; length: number; radius: number; capRadius: number; capLength: number }) {
  const m = usePartMaterials("landingGear");
  const rod = useMemo(() => new CylinderGeometry(radius, radius, length, 16).rotateX(Math.PI / 2), [radius, length]);
  const cap = useMemo(() => new CylinderGeometry(capRadius, capRadius, capLength, 20).rotateX(Math.PI / 2), [capRadius, capLength]);
  const dome = useMemo(() => new SphereGeometry(capRadius, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), [capRadius]);

  return (
    <group position={[x, y, 0]}>
      <mesh geometry={rod} material={m.get("carbon")} castShadow />
      {[1, -1].map((side) => (
        <group key={side} position-z={side * (length / 2 - capLength / 2 + 2)} rotation-y={side > 0 ? 0 : Math.PI}>
          <mesh geometry={cap} material={m.get("cap")} castShadow />
          <mesh geometry={dome} material={m.get("cap")} position-z={capLength / 2} castShadow />
        </group>
      ))}
    </group>
  );
}

/** High landing skid: dua lengkung hitam (depan dan belakang), dua skid bawah, dua batang atas. */
export function LandingGear() {
  const arch = useMemo(buildGearArchGeometry, []);
  const m = usePartMaterials("landingGear");

  return (
    <group name="landingGear">
      {[DIM.gearArchZ, -DIM.gearArchZ].map((z) => (
        <mesh key={z} geometry={arch} material={m.get("gear")} position-z={z} castShadow receiveShadow />
      ))}
      {[DIM.gearFootX, -DIM.gearFootX].map((x) => (
        <Rod key={`skid${x}`} x={x} y={DIM.gearFootY} length={DIM.skidLength} radius={DIM.skidRadius} capRadius={DIM.capRadius} capLength={DIM.capLength} />
      ))}
      {[DIM.rodX, -DIM.rodX].map((x) => (
        <Rod key={`rod${x}`} x={x} y={DIM.rodY} length={DIM.rodLength} radius={DIM.rodRadius} capRadius={4.5} capLength={12} />
      ))}
    </group>
  );
}
