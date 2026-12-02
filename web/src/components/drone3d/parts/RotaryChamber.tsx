import { useMemo } from "react";
import { CylinderGeometry } from "three";
import { DIM, buildDiscGeometry, buildRingGeometry, buildRotorGeometry } from "../geometry";
import { usePartMaterials } from "../materials";

/** Rotary chamber: dinding lingkaran, muka depan dan belakang, bibir depan, shroud atas, poros, rotor dua kantong. */
export function RotaryChamber() {
  const m = usePartMaterials("rotaryChamber");
  const geo = useMemo(() => {
    const { drumRadius, drumDepth, shaftRadius } = DIM;
    const face = buildDiscGeometry(drumRadius, shaftRadius, 2);
    return {
      wall: buildRingGeometry(drumRadius, drumRadius - 2, drumDepth),
      front: face.clone().translate(0, 0, drumDepth / 2 - 1),
      back: face.translate(0, 0, -drumDepth / 2 + 1),
      lip: buildRingGeometry(drumRadius + 1.5, drumRadius - 2.5, 4).translate(0, 0, drumDepth / 2 - 2),
      // Shroud sebagian lingkaran di atas chamber, tempat kedua pipa bertemu.
      shroud: buildRingGeometry(drumRadius + 5, drumRadius + 2, drumDepth + 4, (-6 * Math.PI) / 180, (186 * Math.PI) / 180),
      shaft: new CylinderGeometry(shaftRadius - 0.6, shaftRadius - 0.6, drumDepth + 10, 20).rotateX(Math.PI / 2),
      rotor: buildRotorGeometry(),
    };
  }, []);

  const housing = m.housing();

  return (
    <group name="rotaryChamber" position-y={DIM.drumY}>
      <mesh geometry={geo.wall} material={housing} castShadow receiveShadow />
      <mesh geometry={geo.back} material={housing} receiveShadow />
      <mesh geometry={geo.front} material={housing} receiveShadow />
      <mesh geometry={geo.lip} material={housing} castShadow />
      <mesh geometry={geo.shroud} material={housing} castShadow />
      <mesh geometry={geo.rotor} material={m.get("rotor")} />
      <mesh geometry={geo.shaft} material={m.get("shaft")} />
    </group>
  );
}
