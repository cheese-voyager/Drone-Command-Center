import { useMemo } from "react";
import { BoxGeometry, TubeGeometry } from "three";
import { BOX_BOTTOM, DIM, buildMagazineFloorGeometry, buildMountFlangeGeometry, chuteCurve } from "../geometry";
import { usePartMaterials } from "../materials";

/** Magazine terbuka di atas, flens pemasangan, dan dua pipa melengkung ke rotary chamber. */
export function SeedMagazine() {
  const m = usePartMaterials("seedMagazine");
  const geo = useMemo(() => {
    const { boxW, boxD, boxHeight, wall, chuteRadius } = DIM;
    const midY = BOX_BOTTOM + boxHeight / 2;
    const front = new BoxGeometry(boxW, boxHeight, wall).translate(0, midY, boxD / 2 - wall / 2);
    const back = front.clone().translate(0, 0, -boxD + wall);
    const left = new BoxGeometry(wall, boxHeight, boxD - wall * 2).translate(-boxW / 2 + wall / 2, midY, 0);
    const right = left.clone().translate(boxW - wall, 0, 0);
    return {
      walls: [front, back, left, right],
      floor: buildMagazineFloorGeometry(),
      flange: buildMountFlangeGeometry(),
      chutes: ([-1, 1] as const).map((side) => new TubeGeometry(chuteCurve(side), 24, chuteRadius, 20, false)),
    };
  }, []);

  const housing = m.housing();

  return (
    <group name="seedMagazine">
      <mesh geometry={geo.flange} material={m.get("mount")} castShadow receiveShadow />
      <mesh geometry={geo.floor} material={housing} castShadow receiveShadow />
      {geo.walls.map((wall, i) => (
        <mesh key={i} geometry={wall} material={housing} castShadow receiveShadow />
      ))}
      {geo.chutes.map((chute, i) => (
        <mesh key={i} geometry={chute} material={housing} castShadow />
      ))}
    </group>
  );
}
