import type { LandingThemePreset } from "../theme";
import { terrainSurfaceHeight } from "./terrainMath";

export type LampPlacement = { x: number; z: number; rotation: number; y?: number };

const OVERVIEW_LAMPS: LampPlacement[] = [
  { x: -7.2, z: -3.1, rotation: -0.4 },
  { x: -12.1, z: 6.7, rotation: 0.8 },
  { x: 0.8, z: 8.8, rotation: -1.1 },
  { x: 15.9, z: -6.6, rotation: 2.2 },
  { x: 10.4, z: 3.6, rotation: -2.6 },
  { x: -3.8, z: -9.2, rotation: 0.2 },
];

function Lamp({
  x,
  z,
  rotation,
  y,
  preset,
}: LampPlacement & { preset: LandingThemePreset }) {
  const bulbColor = preset.lightsOn ? "#ffe2a8" : "#dfe7df";
  const baseY = y ?? terrainSurfaceHeight(x, z) + 0.06;
  return (
    <group position={[x, baseY, z]} rotation={[0, rotation, 0]}>
      <mesh castShadow position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 0.16, 8]} />
        <meshStandardMaterial color="#8a6a45" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.25, 0]}>
        <cylinderGeometry args={[0.045, 0.06, 2.42, 6]} />
        <meshStandardMaterial color="#4c5c56" flatShading />
      </mesh>
      <mesh castShadow position={[0, 2.42, 0.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.68, 6]} />
        <meshStandardMaterial color="#4c5c56" flatShading />
      </mesh>
      <mesh castShadow position={[0, 2.4, 0.66]}>
        <coneGeometry args={[0.24, 0.24, 8]} />
        <meshStandardMaterial color="#2f3e46" flatShading />
      </mesh>
      <mesh position={[0, 2.27, 0.66]}>
        <sphereGeometry args={[0.13, 8, 6]} />
        <meshBasicMaterial color={bulbColor} toneMapped={false} />
      </mesh>
      {preset.lightsOn && (
        <>
          <pointLight position={[0, 2.18, 0.66]} intensity={preset.lampIntensity} distance={8.5} decay={2} color="#ffd39a" />
          <mesh position={[0, 0.04, 0.66]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.1, 16]} />
            <meshBasicMaterial color="#ffe2a8" transparent opacity={0.12} depthWrite={false} toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  );
}

export function LightFixtures({
  preset,
  lamps = OVERVIEW_LAMPS,
}: {
  preset: LandingThemePreset;
  lamps?: LampPlacement[];
}) {
  return (
    <group>
      {lamps.map((lamp) => (
        <Lamp key={`${lamp.x}-${lamp.z}`} {...lamp} preset={preset} />
      ))}
    </group>
  );
}
