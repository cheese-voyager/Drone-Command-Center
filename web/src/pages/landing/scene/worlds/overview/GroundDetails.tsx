import { useMemo } from "react";
import { Instance, Instances } from "@react-three/drei";
import { OBSTACLES } from "../../shared/obstacles";
import { isInWater, terrainSurfaceHeight } from "../../shared/terrainMath";

type Spot = [number, number, number];

const random = (index: number, seed: number) => {
  const value = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const blocked = (x: number, z: number) =>
  OBSTACLES.some((obstacle) => Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius + 0.2) || isInWater(x, z, 0.35);

function makeSpots(count: number, seed: number, minX: number, maxX: number, minZ: number, maxZ: number) {
  const result: Spot[] = [];
  let attempts = 0;
  while (result.length < count && attempts < count * 8) {
    const index = attempts + seed;
    const x = minX + random(index, seed) * (maxX - minX);
    const z = minZ + random(index, seed + 5) * (maxZ - minZ);
    attempts += 1;
    if (blocked(x, z)) continue;
    result.push([x, terrainSurfaceHeight(x, z), z]);
  }
  return result;
}

export function GroundDetails() {
  const grass = useMemo(
    () => [
      ...makeSpots(80, 1, -18, 18, -12, 12),
      ...makeSpots(30, 11, 8, 18, -2, 11),
      ...makeSpots(24, 21, -20, -12, -12, -6),
      ...makeSpots(24, 22, 14, 20, -11, -2),
      ...makeSpots(28, 31, -10, 14, 10, 13.5),
      ...makeSpots(18, 32, -20, -14, 8, 13),
      ...makeSpots(16, 33, 16, 20, 0, 7),
      ...makeSpots(28, 41, -20, -16, -12, 12),
      ...makeSpots(28, 42, 16, 20, -12, 12),
      ...makeSpots(22, 43, -20, 20, 11, 13.5),
      ...makeSpots(20, 44, -20, 20, -13.5, -11),
    ],
    [],
  );
  const pebbles = useMemo(
    () => [
      ...makeSpots(40, 2, -16, 18, -10, 12),
      ...makeSpots(18, 12, -18, -8, -10, -3),
      ...makeSpots(14, 23, 16, 20, -6, 2),
      ...makeSpots(16, 34, -20, -14, -10, -5),
      ...makeSpots(16, 35, 14, 20, -10, -6),
      ...makeSpots(12, 36, -6, 8, 10, 13),
      ...makeSpots(18, 45, -20, -15, 9, 13),
      ...makeSpots(18, 46, 15, 20, 9, 13),
      ...makeSpots(14, 47, -20, -15, -13, -9),
      ...makeSpots(14, 48, 15, 20, -13, -9),
    ],
    [],
  );
  const flowers = useMemo(
    () => [
      ...makeSpots(48, 3, -15, 17, -10, 11),
      ...makeSpots(20, 13, 12, 18, 1, 9),
      ...makeSpots(16, 24, -19, -14, 7, 12),
      ...makeSpots(18, 37, -8, 6, 9, 12),
      ...makeSpots(12, 38, 15, 20, -2, 5),
      ...makeSpots(14, 49, -20, -16, -12, -8),
      ...makeSpots(14, 50, 16, 20, 8, 13),
    ],
    [],
  );
  const seedlings = useMemo(() => makeSpots(28, 4, -15, 15, -8, 9), []);
  const pollinatorPatch = useMemo(() => {
    const spots: [number, number][] = [
      [-17.2, 2.1],
      [-16.1, 3.1],
      [-15.3, 2.2],
      [-16.7, 4.1],
      [14.8, 8.6],
      [15.8, 9.4],
      [14.2, 9.8],
      [-18.5, -11.2],
      [18.2, 11.2],
    ];
    return spots.filter(([x, z]) => !blocked(x, z)).map(([x, z]) => [x, terrainSurfaceHeight(x, z), z] as Spot);
  }, []);
  const fieldPatches = useMemo(
    () =>
      [
        { x: 14.2, z: 8.5, w: 2.8, d: 1.8, r: 0.18, color: "#96bf6e" },
        { x: 16.8, z: 6.8, w: 2.2, d: 1.5, r: -0.22, color: "#88b560" },
        { x: -16.2, z: -4.6, w: 2.4, d: 1.6, r: 0.3, color: "#a4c878" },
        { x: -3.5, z: 7.8, w: 2.6, d: 1.5, r: -0.12, color: "#9bc072" },
        { x: 7.2, z: -9.2, w: 2.2, d: 1.4, r: 0.2, color: "#8fb868" },
        { x: -18.2, z: 10.8, w: 2.0, d: 1.2, r: 0.4, color: "#93b86a" },
        { x: 18.2, z: 10.6, w: 1.8, d: 1.2, r: -0.3, color: "#8db561" },
        { x: -18.0, z: -11.2, w: 2.2, d: 1.2, r: -0.15, color: "#9bc072" },
        { x: -6.8, z: 7.6, w: 2.0, d: 1.3, r: 0.18, color: "#8fbe63" },
        { x: 4.2, z: 7.2, w: 1.8, d: 1.2, r: -0.22, color: "#9ac46e" },
      ].filter((patch) => !blocked(patch.x, patch.z)),
    [],
  );
  const flowerColors = ["#f26a1b", "#ffd66b", "#ffffff", "#7ec8e3"];

  return (
    <group>
      <Instances limit={grass.length} castShadow>
        <coneGeometry args={[0.08, 0.3, 5]} />
        <meshStandardMaterial color="#5fae72" flatShading roughness={0.95} />
        {grass.map(([x, y, z], index) => (
          <Instance key={`grass-${index}`} position={[x, y + 0.15, z]} scale={0.75 + (index % 4) * 0.12} />
        ))}
      </Instances>
      <Instances limit={pebbles.length} castShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#b9cbbd" flatShading roughness={1} />
        {pebbles.map(([x, y, z], index) => (
          <Instance key={`pebble-${index}`} position={[x, y + 0.05, z]} scale={[0.08 + (index % 3) * 0.03, 0.05, 0.1 + (index % 2) * 0.03]} />
        ))}
      </Instances>
      <Instances limit={seedlings.length} castShadow>
        <cylinderGeometry args={[0.018, 0.025, 0.28, 5]} />
        <meshStandardMaterial color="#7aab69" flatShading roughness={0.95} />
        {seedlings.map(([x, y, z], index) => (
          <Instance key={`seedling-stem-${index}`} position={[x, y + 0.14, z]} rotation={[0, index * 0.55, (index % 2 === 0 ? 1 : -1) * 0.08]} />
        ))}
      </Instances>
      <Instances limit={seedlings.length} castShadow>
        <sphereGeometry args={[0.09, 6, 5]} />
        <meshStandardMaterial color="#45a568" flatShading roughness={0.9} />
        {seedlings.map(([x, y, z], index) => (
          <Instance key={`seedling-leaf-${index}`} position={[x + (index % 2 === 0 ? 0.06 : -0.06), y + 0.29, z]} scale={[1.25, 0.42, 0.7]} rotation={[0, index * 0.55, 0]} />
        ))}
      </Instances>
      {flowerColors.map((color, colorIndex) => {
        const spots = flowers.filter((_, index) => index % flowerColors.length === colorIndex);
        return (
          <group key={color}>
            <Instances limit={spots.length} castShadow>
              <cylinderGeometry args={[0.012, 0.018, 0.2, 5]} />
              <meshStandardMaterial color="#2f9e5e" flatShading />
              {spots.map(([x, y, z], index) => (
                <Instance key={`stem-${colorIndex}-${index}`} position={[x, y + 0.1, z]} />
              ))}
            </Instances>
            <Instances limit={spots.length} castShadow>
              <sphereGeometry args={[0.075, 6, 5]} />
              <meshStandardMaterial color={color} flatShading roughness={0.85} />
              {spots.map(([x, y, z], index) => (
                <Instance key={`bloom-${colorIndex}-${index}`} position={[x, y + 0.22, z]} scale={0.9 + (index % 3) * 0.1} />
              ))}
            </Instances>
          </group>
        );
      })}
      {fieldPatches.map((patch, index) => (
        <group key={`field-patch-${index}`} position={[patch.x, terrainSurfaceHeight(patch.x, patch.z) + 0.03, patch.z]} rotation={[0, patch.r, 0]}>
          <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[patch.w, patch.d]} />
            <meshStandardMaterial color={patch.color} roughness={1} />
          </mesh>
          {[-0.35, 0, 0.35].map((row) => (
            <mesh key={row} position={[0, 0.01, row * patch.d * 0.28]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[patch.w * 0.82, 0.08]} />
              <meshBasicMaterial color="#7ca157" transparent opacity={0.45} />
            </mesh>
          ))}
        </group>
      ))}
      {pollinatorPatch.map(([x, y, z], index) => (
        <group key={`pollinator-${index}`} position={[x, y, z]} rotation={[0, index * 0.6, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <circleGeometry args={[0.42, 8]} />
            <meshBasicMaterial color="#dcebbd" transparent opacity={0.5} depthWrite={false} />
          </mesh>
          <mesh castShadow position={[0, 0.16, 0.05]} rotation={[0, 0.3, Math.PI / 2]}>
            <cylinderGeometry args={[0.08, 0.1, 0.72, 6]} />
            <meshStandardMaterial color="#8a6a45" flatShading roughness={1} />
          </mesh>
          {[-0.22, 0, 0.22].map((offset, tuftIndex) => (
            <mesh key={offset} castShadow position={[offset, 0.22 + tuftIndex * 0.03, -0.12]} rotation={[0, 0, offset]}>
              <coneGeometry args={[0.09, 0.34 + (tuftIndex % 2) * 0.08, 5]} />
              <meshStandardMaterial color={tuftIndex === 1 ? "#e6a817" : "#5fae72"} flatShading />
            </mesh>
          ))}
        </group>
      ))}
      {[
        { pos: [-6.8, -5.1] as [number, number], rot: 0.35, color: "#2f9e5e" },
        { pos: [-7.5, -4.6] as [number, number], rot: -0.2, color: "#e6a817" },
        { pos: [3.6, -5.8] as [number, number], rot: 0.15, color: "#4c86b8" },
        { pos: [-18.5, -11.8] as [number, number], rot: 0.5, color: "#5f8f6f" },
        { pos: [18.4, -11.6] as [number, number], rot: -0.4, color: "#c79f2c" },
        { pos: [18.3, 11.4] as [number, number], rot: 0.2, color: "#2f9e5e" },
      ].filter(({ pos }) => !blocked(pos[0], pos[1])).map(({ pos, rot, color }, index) => {
        const y = terrainSurfaceHeight(pos[0], pos[1]);
        return (
          <group key={`supply-${index}`} position={[pos[0], y, pos[1]]} rotation={[0, rot, 0]}>
            <mesh castShadow receiveShadow position={[0, 0.18, 0]}>
              <boxGeometry args={[0.55, 0.36, 0.45]} />
              <meshStandardMaterial color={color} flatShading roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.26, 0.23]}>
              <boxGeometry args={[0.24, 0.06, 0.02]} />
              <meshBasicMaterial color="#f7faf7" />
            </mesh>
          </group>
        );
      })}
      {[
        [-13.5, -1.5],
        [-11.8, 5.2],
        [6.8, 7.2],
        [15.5, -1.8],
        [-18.8, 11.5],
        [18.6, 11.0],
        [-18.8, -11.5],
        [18.6, -11.8],
      ].filter(([x, z]) => !blocked(x, z)).map(([x, z], index) => {
        const y = terrainSurfaceHeight(x, z);
        return (
          <group key={`rock-cluster-${index}`} position={[x, y, z]} rotation={[0, index * 0.9, 0]}>
            {[
              [0, 0.08, 0, 0.18],
              [0.22, 0.06, 0.12, 0.12],
              [-0.16, 0.05, 0.16, 0.1],
            ].map(([rx, ry, rz, s], rockIndex) => (
              <mesh key={rockIndex} castShadow position={[rx, ry, rz]} rotation={[0.2, rockIndex, 0.1]} scale={[s, s * 0.72, s * 0.9]}>
                <dodecahedronGeometry args={[1, 0]} />
                <meshStandardMaterial color={rockIndex === 0 ? "#b3c2b4" : "#c2cfc4"} flatShading roughness={1} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}


