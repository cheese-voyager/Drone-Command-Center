import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { LandingThemePreset } from "../theme";

type Cloud = { x: number; y: number; z: number; scale: number; speed: number; phase: number; opacity: number };

function CloudCluster({
  cloud,
  paused,
  reducedMotion,
  tint,
  opacityScale,
}: {
  cloud: Cloud;
  paused: boolean;
  reducedMotion: boolean;
  tint: string;
  opacityScale: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const clock = useRef(cloud.phase);
  useFrame((_, delta) => {
    if (!ref.current) return;
    if (!paused && !reducedMotion) clock.current += delta * cloud.speed;
    ref.current.position.x = cloud.x + Math.sin(clock.current) * 0.8;
  });
  const puffs = useMemo(
    () =>
      [
        [0, 0, 0, 2.4, 1.0, 1.5],
        [1.6, 0.12, 0.2, 1.7, 0.82, 1.2],
        [-1.5, 0.06, -0.1, 1.6, 0.78, 1.1],
        [0.6, 0.45, 0.05, 1.3, 0.72, 1.0],
        [-0.6, 0.36, 0.15, 1.2, 0.68, 0.95],
        [2.4, -0.05, -0.15, 1.1, 0.6, 0.9],
      ] as const,
    [],
  );
  return (
    <group ref={ref} position={[cloud.x, cloud.y, cloud.z]} scale={cloud.scale}>
      {puffs.map(([px, py, pz, sx, sy, sz], index) => (
        <mesh key={index} position={[px, py, pz]} scale={[sx, sy, sz]} frustumCulled={false} renderOrder={-10}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color={tint} transparent opacity={cloud.opacity * opacityScale} depthWrite={false} depthTest={false} fog={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export function SkyBackdrop({
  paused,
  reducedMotion,
  preset,
}: {
  paused: boolean;
  reducedMotion: boolean;
  preset: LandingThemePreset;
}) {
  const { camera } = useThree();
  const group = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!group.current) return;
    group.current.position.copy(camera.position);
    group.current.quaternion.copy(camera.quaternion);
  });

  const clouds = useMemo<Cloud[]>(
    () => [
      { x: 28, y: 16.5, z: -60, scale: 1.1, speed: 0.04, phase: 0.2, opacity: 0.92 },
      { x: 36, y: 18.5, z: -65, scale: 0.9, speed: 0.032, phase: 1.4, opacity: 0.78 },
      { x: 21, y: 15, z: -58, scale: 0.85, speed: 0.028, phase: 2.6, opacity: 0.72 },
      { x: -17, y: 15.5, z: -62, scale: 0.8, speed: 0.025, phase: 0.9, opacity: 0.34 },
      { x: 42, y: 20, z: -70, scale: 0.8, speed: 0.022, phase: 3.2, opacity: 0.5 },
    ],
    [],
  );

  return (
    <group ref={group} raycast={() => null}>
      {clouds.map((cloud, index) => (
        <CloudCluster
          key={`cloud-${index}`}
          cloud={cloud}
          paused={paused}
          reducedMotion={reducedMotion}
          tint={preset.skyCloudTint}
          opacityScale={preset.skyCloudOpacity}
        />
      ))}
    </group>
  );
}
