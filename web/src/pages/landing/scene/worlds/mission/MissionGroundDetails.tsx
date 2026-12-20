import { useMemo } from "react";
import { Instance, Instances } from "@react-three/drei";

type Spot = [number, number, number];

const GROUND_Y = -0.225;

const random = (index: number, seed: number) => {
  const value = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const inRect = (x: number, z: number, cx: number, cz: number, hw: number, hd: number, padding = 0) =>
  Math.abs(x - cx) <= hw + padding && Math.abs(z - cz) <= hd + padding;

const blocked = (x: number, z: number) => {
  if (inRect(x, z, 0, -1.8, 4.5, 3.2, 0.35)) return true; // greenhouse
  if (inRect(x, z, 7, 6.9, 1.5, 1.1, 0.4)) return true; // control station
  if (inRect(x, z, 5.1, 1.4, 1.4, 1, 0.35)) return true; // supply
  if (inRect(x, z, 3.8, -3.9, 1.2, 0.8, 0.25)) return true; // board
  if (inRect(x, z, -4.6, 1.75, 1.2, 0.8, 0.2)) return true; // arrival pad
  if (inRect(x, z, -2.5, 1.1, 3.2, 0.8, 0.2)) return true; // path stones
  if (inRect(x, z, 14.8, 0, 0.5, 0.5, 0.2)) return true; // junction box
  for (const [bx, bz] of [[-10.5, -8], [-10.5, -3], [-10.5, 3], [-10.5, 9], [10.5, -8], [10.5, -3], [10.5, 3], [10.5, 9]] as const) {
    if (inRect(x, z, bx, bz, 2.25, 2.05, 0.3)) return true;
  }
  for (const [tx, tz] of [[-2.2, -1.6], [0, -1.6], [2.2, -1.6]] as const) {
    if (inRect(x, z, tx, tz, 1.05, 0.75, 0.25)) return true;
  }
  if (Math.abs(x + 15.5) < 0.95 || Math.abs(x - 15.5) < 0.95) return true; // canals
  if (Math.abs(x) > 17.8 && Math.abs(z % 6) < 1.2) return true; // perimeter trees
  return false;
};

function makeSpots(count: number, seed: number, minX: number, maxX: number, minZ: number, maxZ: number) {
  const result: Spot[] = [];
  let attempts = 0;
  while (result.length < count && attempts < count * 10) {
    const index = attempts + seed;
    const x = minX + random(index, seed) * (maxX - minX);
    const z = minZ + random(index, seed + 5) * (maxZ - minZ);
    attempts += 1;
    if (blocked(x, z)) continue;
    result.push([x, GROUND_Y, z]);
  }
  return result;
}

export function MissionGroundDetails() {
  const grass = useMemo(
    () => [
      ...makeSpots(70, 1, -18, 18, -14, 14),
      ...makeSpots(30, 11, -14, -6, -12, 12),
      ...makeSpots(30, 12, 6, 14, -12, 12),
      ...makeSpots(24, 13, -6, 6, 6, 13),
      ...makeSpots(20, 14, -18, -14, -12, 12),
      ...makeSpots(20, 15, 14, 18, -12, 12),
    ],
    [],
  );
  const pebbles = useMemo(
    () => [
      ...makeSpots(22, 21, -14, -2, -12, 12),
      ...makeSpots(22, 22, 2, 14, -12, 12),
      ...makeSpots(14, 23, -16, 16, 10, 14),
      ...makeSpots(10, 24, -18, -14, -12, -6),
      ...makeSpots(10, 25, 14, 18, -12, -6),
    ],
    [],
  );
  const flowers = useMemo(
    () => [
      ...makeSpots(24, 31, -17, -12, -12, 12),
      ...makeSpots(24, 32, 12, 17, -12, 12),
      ...makeSpots(16, 33, -6, 6, 8, 13),
      ...makeSpots(12, 34, -17, -10, 8, 13),
      ...makeSpots(12, 35, 10, 17, 8, 13),
    ],
    [],
  );
  const seedlings = useMemo(
    () => [
      ...makeSpots(14, 41, -8, -4, -11, 11),
      ...makeSpots(14, 42, 4, 8, -11, 11),
      ...makeSpots(8, 43, -2, 3, 0.5, 3.5),
      ...makeSpots(8, 44, -14, -12, -10, 10),
      ...makeSpots(8, 45, 12, 14, -10, 10),
    ],
    [],
  );
  const pollinatorPatch = useMemo(() => {
    const spots: [number, number][] = [
      [-16.2, 5.2],
      [-15.2, 6.1],
      [-14.5, 5.0],
      [15.4, -7.2],
      [16.2, -6.1],
      [14.8, -6.4],
      [-6.5, 11.5],
      [6.8, 11.2],
      [-12.2, -11.2],
      [12.5, -11.4],
    ];
    return spots.filter(([x, z]) => !blocked(x, z)).map(([x, z]) => [x, GROUND_Y, z] as Spot);
  }, []);

  const rockClusters = useMemo(
    () =>
      [
        [-16.8, -10.4],
        [16.6, -10.2],
        [-16.4, 10.8],
        [16.8, 10.6],
        [-7.2, 11.4],
        [7.6, -11.2],
      ].filter(([x, z]) => !blocked(x, z)),
    [],
  );

  const flowerColors = ["#f26a1b", "#ffd66b", "#ffffff", "#7ec8e3"];

  return (
    <group>
      <Instances limit={grass.length} castShadow>
        <coneGeometry args={[0.075, 0.28, 5]} />
        <meshStandardMaterial color="#5fae72" flatShading roughness={0.95} />
        {grass.map(([x, y, z], index) => (
          <Instance key={`grass-${index}`} position={[x, y + 0.14, z]} scale={0.72 + (index % 4) * 0.1} rotation={[0, index * 0.7, 0]} />
        ))}
      </Instances>

      <Instances limit={pebbles.length} castShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#aeb9ad" flatShading roughness={1} />
        {pebbles.map(([x, y, z], index) => (
          <Instance key={`pebble-${index}`} position={[x, y + 0.045, z]} scale={[0.07 + (index % 3) * 0.025, 0.045, 0.09 + (index % 2) * 0.03]} rotation={[0, index, 0]} />
        ))}
      </Instances>

      <Instances limit={seedlings.length} castShadow>
        <cylinderGeometry args={[0.016, 0.022, 0.24, 5]} />
        <meshStandardMaterial color="#6f9858" flatShading roughness={0.95} />
        {seedlings.map(([x, y, z], index) => (
          <Instance key={`seedling-stem-${index}`} position={[x, y + 0.12, z]} rotation={[0, index * 0.55, (index % 2 === 0 ? 1 : -1) * 0.06]} />
        ))}
      </Instances>
      <Instances limit={seedlings.length} castShadow>
        <sphereGeometry args={[0.08, 6, 5]} />
        <meshStandardMaterial color="#45a568" flatShading roughness={0.9} />
        {seedlings.map(([x, y, z], index) => (
          <Instance key={`seedling-leaf-${index}`} position={[x + (index % 2 === 0 ? 0.05 : -0.05), y + 0.25, z]} scale={[1.2, 0.42, 0.7]} rotation={[0, index * 0.55, 0]} />
        ))}
      </Instances>

      {flowerColors.map((color, colorIndex) => {
        const spots = flowers.filter((_, index) => index % flowerColors.length === colorIndex);
        return (
          <group key={color}>
            <Instances limit={spots.length} castShadow>
              <cylinderGeometry args={[0.01, 0.015, 0.18, 5]} />
              <meshStandardMaterial color="#2f9e5e" flatShading />
              {spots.map(([x, y, z], index) => (
                <Instance key={`stem-${colorIndex}-${index}`} position={[x, y + 0.09, z]} />
              ))}
            </Instances>
            <Instances limit={spots.length} castShadow>
              <sphereGeometry args={[0.065, 6, 5]} />
              <meshStandardMaterial color={color} flatShading roughness={0.85} />
              {spots.map(([x, y, z], index) => (
                <Instance key={`bloom-${colorIndex}-${index}`} position={[x, y + 0.2, z]} scale={0.9 + (index % 3) * 0.08} />
              ))}
            </Instances>
          </group>
        );
      })}

      {pollinatorPatch.map(([x, y, z], index) => (
        <group key={`pollinator-${index}`} position={[x, y, z]} rotation={[0, index * 0.6, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <circleGeometry args={[0.42, 8]} />
            <meshBasicMaterial color="#dcebbd" transparent opacity={0.45} depthWrite={false} />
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

      {rockClusters.map(([x, z], index) => (
        <group key={`rock-cluster-${index}`} position={[x, GROUND_Y, z]} rotation={[0, index * 0.9, 0]}>
          {[
            [0, 0.07, 0, 0.16],
            [0.2, 0.05, 0.11, 0.11],
            [-0.15, 0.045, 0.14, 0.09],
          ].map(([rx, ry, rz, s], rockIndex) => (
            <mesh key={rockIndex} castShadow position={[rx, ry, rz]} rotation={[0.2, rockIndex, 0.1]} scale={[s, s * 0.72, s * 0.9]}>
              <dodecahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color={rockIndex === 0 ? "#a9b6aa" : "#bcc7be"} flatShading roughness={1} />
            </mesh>
          ))}
        </group>
      ))}

      {[
        { pos: [-6.8, 5.4] as [number, number], rot: 0.35, color: "#7a5a3a" },
        { pos: [6.9, -7.2] as [number, number], rot: -0.2, color: "#8a6a45" },
        { pos: [-13.6, -11.2] as [number, number], rot: 0.5, color: "#6f8f4d" },
        { pos: [13.8, 11.0] as [number, number], rot: -0.4, color: "#5f8f6f" },
      ].filter(({ pos }) => !blocked(pos[0], pos[1])).map(({ pos, rot, color }, index) => (
        <group key={`supply-detail-${index}`} position={[pos[0], GROUND_Y, pos[1]]} rotation={[0, rot, 0]}>
          <mesh castShadow receiveShadow position={[0, 0.16, 0]}>
            <boxGeometry args={[0.46, 0.32, 0.38]} />
            <meshStandardMaterial color={color} flatShading roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.24, 0.2]}>
            <boxGeometry args={[0.22, 0.05, 0.02]} />
            <meshBasicMaterial color="#e8efe5" />
          </mesh>
        </group>
      ))}

      {[
        [-3.8, 11.2, 0.2],
        [4.2, -11.4, -0.35],
        [-12.8, 6.8, 0.5],
        [12.6, -6.6, -0.25],
      ].map(([x, z, rot], index) => (
        <group key={`tool-marker-${index}`} position={[x, GROUND_Y, z]} rotation={[0, rot, 0]}>
          <mesh castShadow position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.03, 0.035, 0.36, 6]} />
            <meshStandardMaterial color="#8a6a45" flatShading />
          </mesh>
          <mesh castShadow position={[0.12, 0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.08, 0.22, 0.02]} />
            <meshStandardMaterial color={index % 2 === 0 ? "#f26a1b" : "#2f9e5e"} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}
