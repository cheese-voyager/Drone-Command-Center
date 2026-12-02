import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";

export function TwinGrid({ paused }: { paused: boolean }) {
  const pulse = useRef<THREE.Mesh[]>([]);
  const clock = useRef(0);

  useFrame((_, delta) => {
    if (!paused) clock.current += delta;
    pulse.current.forEach((ring, index) => {
      if (!ring) return;
      const phase = (clock.current * 0.35 + index * 0.2) % 1;
      ring.scale.setScalar(0.72 + phase * 0.38);
      const material = ring.material as THREE.MeshBasicMaterial;
      material.opacity = 0.38 * (1 - phase);
    });
  });

  return (
    <group>
      {[
        [-12, -8, "#2f9e5e"],
        [12, -8, "#e46b24"],
        [12, 8, "#2f9e5e"],
        [-12, 8, "#e46b24"],
      ].map(([x, z, color], index) => (
        <group key={`${x}-${z}`} position={[Number(x), 0.08, Number(z)]}>
          <mesh
            ref={(node) => {
              if (node) pulse.current[index] = node;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.64, 0.69, 32]} />
            <meshBasicMaterial color={String(color)} transparent opacity={0.38} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <circleGeometry args={[0.12, 20]} />
            <meshBasicMaterial color={String(color)} transparent opacity={0.82} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
