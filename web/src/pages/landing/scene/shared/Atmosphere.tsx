import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { LandingThemePreset } from "../theme";

const COUNT = 44;

export function Atmosphere({ paused, preset }: { paused: boolean; preset: LandingThemePreset }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const clock = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const motes = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, index) => {
        const angle = index * 2.399963;
        const radius = 2.5 + (((index * 17) % 100) / 100) * 10.5;
        const height = (((index * 7) % 100) / 100) * 3.4 + 0.45;
        return {
          x: Math.cos(angle) * radius,
          z: Math.sin(angle) * radius * 0.68,
          y: height,
          speed: 0.12 + (((index * 13) % 100) / 100) * 0.16,
          phase: index * 0.41,
          size: 0.03 + (((index * 11) % 100) / 100) * 0.045,
        };
      }),
    [],
  );

  useFrame((_, delta) => {
    if (!mesh.current) return;
    if (!paused) clock.current += delta;
    const time = clock.current;
    motes.forEach((mote, index) => {
      dummy.position.set(
        mote.x + Math.sin(time * mote.speed + mote.phase) * 0.55,
        mote.y + Math.sin(time * mote.speed * 0.7 + mote.phase) * 0.24,
        mote.z + Math.cos(time * mote.speed * 0.8 + mote.phase) * 0.45,
      );
      dummy.scale.setScalar(mote.size * (0.82 + Math.sin(time * 1.1 + mote.phase) * 0.18));
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      <sphereGeometry args={[1, 5, 4]} />
      <meshBasicMaterial
        color={preset.atmosphereColor}
        transparent
        opacity={preset.atmosphereOpacity}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
