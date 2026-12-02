import { useMemo } from "react";
import { Instance, Instances } from "@react-three/drei";
import { isInWater, terrainSurfaceHeight } from "../../shared/terrainMath";

type Spot = [number, number, number];

export function Trees() {
  const spots = useMemo<Spot[]>(() => {
    const result: Spot[] = [];
    const push = (x: number, z: number) => {
      if (isInWater(x, z, 0.55)) return;
      if (z < -13.2) return;
      result.push([x, terrainSurfaceHeight(x, z), z]);
    };

    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 10; col += 1) {
        const x = -5.5 + col * 1.35 + Math.sin(row * 1.7) * 0.16;
        const z = 1.2 + row * 1.2;
        if ((row + col) % 5 === 0) continue;
        push(x, z);
      }
    }
    for (let index = 0; index < 14; index += 1) {
      const angle = (index / 14) * Math.PI * 2;
      const x = 10.5 + Math.cos(angle) * 4.8;
      const z = 3.5 + Math.sin(angle) * 3.8;
      if (z > 9 || z < -1) continue;
      push(x, z);
    }
    for (let index = 0; index < 12; index += 1) {
      const x = -15 + index * 2.7;
      const z = -9.2 + Math.sin(index * 1.3) * 0.5;
      push(x, z);
    }
    for (let index = 0; index < 8; index += 1) {
      const x = 12.5 + index * 1.2;
      const z = 9.2 + Math.sin(index * 0.9) * 0.45;
      push(x, z);
    }
    return result;
  }, []);

  return (
    <group>
      <Instances limit={spots.length} castShadow>
        <cylinderGeometry args={[0.045, 0.065, 0.32, 5]} />
        <meshStandardMaterial color="#8a6a45" flatShading />
        {spots.map(([x, y, z], index) => (
          <Instance key={`trunk-${index}`} position={[x, y + 0.16, z]} scale={0.9 + (index % 3) * 0.08} />
        ))}
      </Instances>
      <Instances limit={spots.length} castShadow>
        <coneGeometry args={[0.3, 0.72, 6]} />
        <meshStandardMaterial color="#2f9e5e" flatShading />
        {spots.map(([x, y, z], index) =>
          index % 3 === 0 ? null : (
            <Instance key={`leaf-${index}`} position={[x, y + 0.58, z]} scale={0.86 + (index % 2) * 0.12} />
          ),
        )}
      </Instances>
      <Instances limit={spots.length} castShadow>
        <coneGeometry args={[0.28, 0.68, 6]} />
        <meshStandardMaterial color="#5fbf7d" flatShading />
        {spots.map(([x, y, z], index) =>
          index % 3 === 0 ? (
            <Instance key={`leaf-light-${index}`} position={[x, y + 0.58, z]} scale={1.08} />
          ) : null,
        )}
      </Instances>
      <Instances limit={spots.length} castShadow>
        <coneGeometry args={[0.2, 0.46, 6]} />
        <meshStandardMaterial color="#3f9e68" flatShading />
        {spots.map(([x, y, z], index) => (
          <Instance key={`leaf-top-${index}`} position={[x, y + 0.92, z]} scale={0.8 + (index % 3) * 0.08} />
        ))}
      </Instances>
    </group>
  );
}


