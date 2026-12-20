import { useMemo } from "react";
import { Instance, Instances } from "@react-three/drei";
import * as THREE from "three";
import {
  LAKE_CENTER,
  LAKE_RADIUS_X,
  LAKE_RADIUS_Z,
  LAKE_SURFACE_Y,
  TERRAIN_DEPTH,
  TERRAIN_SEGMENTS_X,
  TERRAIN_SEGMENTS_Z,
  TERRAIN_WIDTH,
  isInLake,
  terrainHeight,
  terrainSurfaceHeight,
} from "../../shared/terrainMath";

function Flag({ x, z, color }: { x: number; z: number; color: string }) {
  const y = terrainSurfaceHeight(x, z);
  return (
    <group position={[x, y, z]}>
      <mesh castShadow receiveShadow position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.22, 0.26, 0.08, 8]} />
        <meshStandardMaterial color="#cddfd0" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.035, 0.045, 1.2, 6]} />
        <meshStandardMaterial color="#f7faf7" roughness={0.7} />
      </mesh>
      <mesh castShadow position={[0.34, 1.02, 0]}>
        <boxGeometry args={[0.62, 0.34, 0.03]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0.34, 1.02, 0.02]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.16, 0.16, 0.02]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

const MOUNTAINS: { x: number; z: number; radius: number; height: number; color: string; shade: string }[] = [
  { x: -14, z: -11.8, radius: 2.4, height: 3.1, color: "#9bb9a6", shade: "#7f9e8b" },
  { x: -7, z: -12.1, radius: 2.8, height: 4.0, color: "#8dab98", shade: "#6f8f7d" },
  { x: 0, z: -11.7, radius: 2.6, height: 3.5, color: "#9bb9a6", shade: "#7f9e8b" },
  { x: 8, z: -12.1, radius: 3.0, height: 4.4, color: "#87a894", shade: "#6a8b79" },
  { x: 16, z: -11.8, radius: 2.4, height: 3.3, color: "#9bb9a6", shade: "#7f9e8b" },
];

function Mountain({ x, z, radius, height, color, shade }: (typeof MOUNTAINS)[number]) {
  const base = terrainSurfaceHeight(x, z) - 0.35;
  return (
    <group position={[x, base, z]}>
      <mesh castShadow receiveShadow position={[0, height / 2, 0]}>
        <coneGeometry args={[radius, height, 5]} />
        <meshStandardMaterial color={color} flatShading roughness={1} />
      </mesh>
      <mesh castShadow position={[radius * 0.16, height / 2 - 0.1, radius * 0.1]} scale={[0.62, 0.96, 0.62]}>
        <coneGeometry args={[radius, height, 5]} />
        <meshStandardMaterial color={shade} flatShading roughness={1} />
      </mesh>
      <mesh castShadow position={[-radius * 0.62, height * 0.18, radius * 0.28]} rotation={[0, 0.4, 0]}>
        <coneGeometry args={[radius * 0.46, height * 0.44, 5]} />
        <meshStandardMaterial color={shade} flatShading roughness={1} />
      </mesh>
      <mesh castShadow position={[radius * 0.58, height * 0.16, -radius * 0.3]} rotation={[0, -0.3, 0]}>
        <coneGeometry args={[radius * 0.4, height * 0.38, 5]} />
        <meshStandardMaterial color={color} flatShading roughness={1} />
      </mesh>
      <mesh castShadow position={[0, height - 0.32, 0]}>
        <coneGeometry args={[radius * 0.32, 0.72, 5]} />
        <meshStandardMaterial color="#f7faf7" flatShading roughness={0.9} />
      </mesh>
      {Array.from({ length: 5 }, (_, index) => {
        const angle = (index / 5) * Math.PI * 2 + 0.4;
        const distance = radius * (0.5 + (index % 3) * 0.12);
        const slopeY = Math.max(0.2, height * (1 - distance / radius) * 0.85);
        return (
          <group key={`pine-${index}`} position={[Math.cos(angle) * distance, slopeY, Math.sin(angle) * distance]}>
            <mesh castShadow position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 0.24, 5]} />
              <meshStandardMaterial color="#6f5a3c" flatShading />
            </mesh>
            <mesh castShadow position={[0, 0.38, 0]}>
              <coneGeometry args={[0.18, 0.5, 5]} />
              <meshStandardMaterial color={index % 2 === 0 ? "#2f9e5e" : "#4f8f6a"} flatShading />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Water() {
  const [x, , z] = [LAKE_CENTER.x, 0, LAKE_CENTER.z] as const;
  return (
    <group position={[x, LAKE_SURFACE_Y, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[LAKE_RADIUS_X, LAKE_RADIUS_Z, 1]} receiveShadow>
        <circleGeometry args={[1, 48]} />
        <meshStandardMaterial color="#3fa9c4" transparent opacity={0.9} roughness={0.16} metalness={0.14} emissive="#1b6f84" emissiveIntensity={0.14} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} scale={[LAKE_RADIUS_X + 0.2, LAKE_RADIUS_Z + 0.2, 1]}>
        <ringGeometry args={[0.9, 1, 48]} />
        <meshBasicMaterial color="#d9f7f4" transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.7, 0.02, 0.6]} scale={[1.15, 0.36, 1]}>
        <ringGeometry args={[0.72, 0.78, 32]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      {Array.from({ length: 10 }, (_, index) => {
        const angle = (index / 10) * Math.PI * 2;
        const rx = Math.cos(angle) * (LAKE_RADIUS_X + 0.25);
        const rz = Math.sin(angle) * (LAKE_RADIUS_Z + 0.25);
        const worldX = x + rx;
        const worldZ = z + rz;
        if (isInLake(worldX, worldZ, -0.15)) return null;
        const y = terrainSurfaceHeight(worldX, worldZ);
        return (
          <group key={index} position={[rx, y - LAKE_SURFACE_Y, rz]} rotation={[0, angle, 0]}>
            <mesh castShadow position={[0, 0.18, 0]} rotation={[0.12, 0, 0]}>
              <coneGeometry args={[0.06, 0.38, 5]} />
              <meshStandardMaterial color={index % 3 === 0 ? "#e6a817" : "#6fae7e"} flatShading />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

const RICE_PLOTS = [
  { x: -15.5, z: 7.2, w: 4.6, d: 2.3 },
  { x: -10.2, z: 8.6, w: 4.2, d: 2.1 },
  { x: -15, z: 10.7, w: 5.2, d: 1.9 },
  { x: -9.2, z: 11.0, w: 4.2, d: 2.0 },
  { x: -14.8, z: 12.6, w: 4.8, d: 1.8 },
];

const RICE_ROWS = [-0.75, -0.25, 0.25, 0.75];
const RICE_COLS = [-1.5, -0.75, 0, 0.75, 1.5];

function RiceTerraces() {
  const plants = useMemo(
    () =>
      RICE_PLOTS.flatMap((plot, plotIndex) => {
        const y = terrainSurfaceHeight(plot.x, plot.z) + 0.045;
        return RICE_ROWS.flatMap((row, rowIndex) =>
          RICE_COLS.map((col, colIndex) => ({
            key: `${plotIndex}-${rowIndex}-${colIndex}`,
            position: [plot.x + col, y + 0.16, plot.z + row * (plot.d * 0.22)] as [number, number, number],
            scale: 0.75 + ((rowIndex + colIndex) % 3) * 0.12,
          })),
        );
      }),
    [],
  );

  return (
    <group>
      {RICE_PLOTS.map((plot, plotIndex) => {
        const y = terrainSurfaceHeight(plot.x, plot.z) + 0.045;
        return (
          <mesh key={`rice-${plotIndex}`} receiveShadow position={[plot.x, y, plot.z]} scale={[plot.w / 2, 1, plot.d / 2]}>
            <cylinderGeometry args={[1, 1, 0.07, 32]} />
            <meshStandardMaterial color={plotIndex % 2 === 0 ? "#77aa54" : "#8db75c"} roughness={0.92} />
          </mesh>
        );
      })}
      <Instances limit={plants.length} castShadow receiveShadow>
        <coneGeometry args={[0.07, 0.34, 5]} />
        <meshStandardMaterial color="#69a956" flatShading />
        {plants.map((plant) => (
          <Instance key={plant.key} position={plant.position} scale={plant.scale} />
        ))}
      </Instances>
    </group>
  );
}

function CornerDetails() {
  const corners: { x: number; z: number; color: string }[] = [
    { x: -18.8, z: -12.0, color: "#2f9e5e" },
    { x: 18.8, z: -12.0, color: "#5f8f6f" },
    { x: -18.8, z: 12.0, color: "#e6a817" },
    { x: 18.8, z: 12.0, color: "#4c86b8" },
  ];
  return (
    <group>
      {corners.filter((c) => !isInLake(c.x, c.z, 0.2)).map((corner, index) => {
        const y = terrainSurfaceHeight(corner.x, corner.z);
        return (
          <group key={`corner-${index}`} position={[corner.x, y, corner.z]} rotation={[0, index * 0.7, 0]}>
            <mesh castShadow receiveShadow position={[0, 0.12, 0]}>
              <boxGeometry args={[0.5, 0.24, 0.4]} />
              <meshStandardMaterial color={corner.color} flatShading roughness={0.92} />
            </mesh>
            <mesh castShadow position={[0.38, 0.2, 0.08]}>
              <coneGeometry args={[0.14, 0.4, 5]} />
              <meshStandardMaterial color="#6fae7e" flatShading />
            </mesh>
            <mesh castShadow position={[-0.34, 0.16, -0.1]}>
              <dodecahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial color="#b3c2b4" flatShading roughness={1} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function Terrain() {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(TERRAIN_WIDTH, TERRAIN_DEPTH, TERRAIN_SEGMENTS_X, TERRAIN_SEGMENTS_Z);
    geo.rotateX(-Math.PI / 2);
    const position = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < position.count; i += 1) {
      position.setY(i, terrainHeight(position.getX(i), position.getZ(i)));
    }
    position.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color="#dbe9dc" flatShading roughness={0.98} />
      </mesh>
      <mesh position={[0, -1.08, 0]} receiveShadow>
        <boxGeometry args={[TERRAIN_WIDTH, 0.42, TERRAIN_DEPTH]} />
        <meshStandardMaterial color="#c6d7c8" roughness={1} />
      </mesh>
      <mesh position={[0, -1.3, 0]} receiveShadow>
        <boxGeometry args={[TERRAIN_WIDTH + 6, 0.2, TERRAIN_DEPTH + 6]} />
        <meshStandardMaterial color="#8a9890" roughness={0.96} />
      </mesh>
      {[
        { x: -16, z: 2, radius: 1.6, color: "#b9d7bd" },
        { x: -2, z: 6, radius: 2.1, color: "#c3dcc5" },
        { x: 4, z: 9, radius: 1.5, color: "#b2d0b5" },
        { x: 14, z: -8, radius: 1.8, color: "#c3dcc5" },
        { x: -18, z: -6, radius: 1.4, color: "#b2d0b5" },
        { x: 7, z: 4, radius: 1.7, color: "#b9d7bd" },
        { x: -19, z: -10, radius: 1.9, color: "#b7d3bb" },
        { x: 18, z: -9.5, radius: 1.7, color: "#bdd8c0" },
        { x: 17.5, z: 8.5, radius: 1.5, color: "#b2d0b5" },
        { x: -18.5, z: 11.5, radius: 1.3, color: "#bfd8c1" },
        { x: 18.5, z: 11.5, radius: 1.3, color: "#bfd8c1" },
        { x: 0, z: -10.5, radius: 2.0, color: "#b7d4bb" },
      ].filter((patch) => !isInLake(patch.x, patch.z, 0.3)).map((patch) => (
        <mesh key={`${patch.x}-${patch.z}`} rotation={[-Math.PI / 2, 0, 0]} position={[patch.x, terrainSurfaceHeight(patch.x, patch.z) + 0.035, patch.z]} scale={[patch.radius, patch.radius * 0.72, 1]}>
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial color={patch.color} transparent opacity={0.28} depthWrite={false} />
        </mesh>
      ))}
      {MOUNTAINS.map((mountain) => <Mountain key={`${mountain.x}-${mountain.z}`} {...mountain} />)}
      {[{ x: -19.5, z: -12.2, radius: 1.1, height: 1.7, color: "#9bb9a6", shade: "#7f9e8b" }, { x: 19.5, z: -12.3, radius: 1.2, height: 1.9, color: "#8dab98", shade: "#6f8f7d" }].map((mountain) => <Mountain key={`bg-${mountain.x}-${mountain.z}`} {...mountain} />)}
      <RiceTerraces />
      <Water />
      <CornerDetails />
      <Flag x={-12} z={-8} color="#2f9e5e" />
      <Flag x={12} z={-8} color="#f26a1b" />
      <Flag x={12} z={8} color="#2f9e5e" />
      <Flag x={-12} z={8} color="#f26a1b" />
    </group>
  );
}











