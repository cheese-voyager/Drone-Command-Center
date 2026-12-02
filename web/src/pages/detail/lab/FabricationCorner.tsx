import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Laptop } from "./Workbench";

function Printer({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const head = useRef<THREE.Group>(null);
  const part = useRef<THREE.Mesh>(null);
  const spool = useRef<THREE.Mesh>(null);
  const led = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state, delta) => {
    if (paused || reducedMotion) return;
    const time = state.clock.elapsedTime;
    if (head.current) {
      head.current.position.x = Math.sin(time * 1.7) * 0.22;
      head.current.position.z = Math.cos(time * 1.15) * 0.16;
    }
    if (part.current) {
      const height = 0.08 + ((Math.sin(time * 0.55) + 1) / 2) * 0.28;
      part.current.scale.y = height;
      part.current.position.y = 0.73 + height / 2;
    }
    if (spool.current) spool.current.rotation.x += delta * 0.7;
    if (led.current) {
      led.current.opacity = 0.35 + ((Math.sin(time * 2.2) + 1) / 2) * 0.6;
    }
  });

  return (
    <group position={[-1.9, 0, 0.1]}>
      <mesh castShadow receiveShadow position={[0, 0.08, 0]}>
        <boxGeometry args={[1.1, 0.16, 1.02]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.76, 0]}>
        <boxGeometry args={[0.86, 0.05, 0.76]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      <mesh position={[0, 0.735, 0]}>
        <boxGeometry args={[0.72, 0.02, 0.62]} />
        <meshStandardMaterial color="#203b36" flatShading />
      </mesh>
      {[
        [-0.46, -0.42],
        [0.46, -0.42],
        [-0.46, 0.42],
        [0.46, 0.42],
      ].map(([x, z], index) => (
        <mesh key={index} castShadow position={[x, 0.83, z]}>
          <boxGeometry args={[0.055, 1.44, 0.055]} />
          <meshStandardMaterial color="#566a61" flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[0, 1.57, 0]}>
        <boxGeometry args={[1.02, 0.08, 0.94]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      <mesh position={[0, 0.84, 0.425]}>
        <boxGeometry args={[0.86, 1.28, 0.02]} />
        <meshStandardMaterial color="#cfe2e8" transparent opacity={0.22} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.84, -0.425]}>
        <boxGeometry args={[0.86, 1.28, 0.02]} />
        <meshStandardMaterial color="#cfe2e8" transparent opacity={0.18} roughness={0.2} />
      </mesh>
      <mesh castShadow position={[0, 1.23, 0]}>
        <boxGeometry args={[0.8, 0.045, 0.05]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
      <group ref={head} position={[0, 1.18, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.16, 0.16, 0.16]} />
          <meshStandardMaterial color="#e46b24" flatShading />
        </mesh>
        <mesh position={[0, -0.11, 0]}>
          <coneGeometry args={[0.045, 0.14, 6]} />
          <meshStandardMaterial color="#d9d2b6" flatShading />
        </mesh>
      </group>
      <mesh ref={part} position={[0, 0.77, 0]} scale={[1, 0.08, 1]}>
        <boxGeometry args={[0.18, 1, 0.14]} />
        <meshStandardMaterial color="#e46b24" flatShading />
      </mesh>
      <group position={[0.7, 1.25, -0.12]} rotation={[0, 0, Math.PI / 2]}>
        <mesh ref={spool} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 0.12, 12]} />
          <meshStandardMaterial color="#2a7f97" flatShading />
        </mesh>
        <mesh castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.14, 8]} />
          <meshStandardMaterial color="#d9d2b6" flatShading />
        </mesh>
      </group>
      <mesh castShadow position={[0.7, 0.95, -0.12]}>
        <boxGeometry args={[0.05, 0.62, 0.05]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      <mesh position={[0.4, 1.0, 0.45]}>
        <sphereGeometry args={[0.045, 8, 6]} />
        <meshBasicMaterial ref={led} color="#2f9e5e" transparent opacity={0.8} />
      </mesh>
      <pointLight position={[0.2, 1.05, 0.55]} intensity={0.22} distance={1.6} color="#8fd7c4" />
    </group>
  );
}

export function FabricationCorner({
  paused,
  reducedMotion,
}: {
  paused: boolean;
  reducedMotion: boolean;
}) {
  return (
    <group position={[-6.9, 0, 1.6]}>
      <mesh castShadow receiveShadow position={[0, 0.9, 0]}>
        <boxGeometry args={[2.7, 0.15, 1.1]} />
        <meshStandardMaterial color="#b08a5a" flatShading />
      </mesh>
      <mesh position={[0, 0.82, 0.555]}>
        <boxGeometry args={[2.7, 0.16, 0.03]} />
        <meshStandardMaterial color="#7d8b84" flatShading />
      </mesh>
      {[
        [-1.18, -0.42],
        [1.18, -0.42],
        [-1.18, 0.42],
        [1.18, 0.42],
      ].map(([x, z], index) => (
        <mesh key={index} castShadow receiveShadow position={[x, 0.43, z]}>
          <boxGeometry args={[0.1, 0.86, 0.1]} />
          <meshStandardMaterial color="#9ca9a2" flatShading />
        </mesh>
      ))}
      <group position={[0.42, 0, 0.02]} rotation={[0, Math.PI, 0]}>
        <Laptop />
      </group>
      <mesh castShadow position={[0.42, 1.02, -0.2]} rotation={[0, Math.PI, 0.08]}>
        <boxGeometry args={[0.32, 0.01, 0.22]} />
        <meshBasicMaterial color="#e8b44b" />
      </mesh>
      <mesh castShadow position={[0.12, 1.01, 0.42]}>
        <boxGeometry args={[0.18, 0.02, 0.24]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      {[
        [0.95, 0.15, "#2a7f97"],
        [0.95, -0.05, "#6f7d45"],
        [1.08, 0.05, "#e46b24"],
      ].map(([x, z, color], index) => (
        <mesh key={index} castShadow position={[Number(x), 1.01, Number(z)]}>
          <boxGeometry args={[0.18, 0.12, 0.16]} />
          <meshStandardMaterial color={String(color)} flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[0.72, 1.0, -0.2]}>
        <boxGeometry args={[0.26, 0.03, 0.18]} />
        <meshStandardMaterial color="#8aa39a" flatShading />
      </mesh>
      <mesh castShadow position={[0.72, 1.04, -0.2]} rotation={[0, -0.2, 0]}>
        <boxGeometry args={[0.22, 0.025, 0.045]} />
        <meshStandardMaterial color="#d9d2b6" flatShading />
      </mesh>
      <mesh castShadow position={[-0.55, 1.01, 0.32]}>
        <boxGeometry args={[0.34, 0.05, 0.2]} />
        <meshStandardMaterial color="#8aa39a" flatShading />
      </mesh>
      <mesh castShadow position={[-0.55, 1.08, 0.3]} rotation={[0, 0.18, 0]}>
        <boxGeometry args={[0.2, 0.035, 0.03]} />
        <meshStandardMaterial color="#f7f8f2" flatShading />
      </mesh>
      <mesh castShadow position={[1.12, 1.0, 0.38]}>
        <cylinderGeometry args={[0.06, 0.05, 0.14, 8]} />
        <meshStandardMaterial color="#f7f8f2" flatShading />
      </mesh>
      <mesh position={[1.12, 1.11, 0.38]}>
        <cylinderGeometry args={[0.055, 0.055, 0.015, 8]} />
        <meshStandardMaterial color="#e46b24" flatShading />
      </mesh>
      <mesh castShadow position={[-0.2, 0.52, 0.22]}>
        <boxGeometry args={[0.9, 0.24, 0.5]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
      <group position={[-0.2, 0.64, 0.22]}>
        <mesh castShadow position={[0, 0.09, 0]}>
          <boxGeometry args={[0.44, 0.18, 0.32]} />
          <meshStandardMaterial color="#d9d2b6" flatShading />
        </mesh>
        <mesh position={[0, 0.185, 0]}>
          <boxGeometry args={[0.4, 0.02, 0.28]} />
          <meshBasicMaterial color="#2a7f97" />
        </mesh>
      </group>
      <mesh castShadow position={[-0.95, 1.01, 0.42]} rotation={[0, 0.22, 0]}>
        <boxGeometry args={[0.28, 0.04, 0.14]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      <mesh castShadow position={[-0.95, 1.04, 0.42]} rotation={[0, 0.22, 0]}>
        <boxGeometry args={[0.24, 0.015, 0.03]} />
        <meshStandardMaterial color="#e8b44b" flatShading />
      </mesh>
      <Printer paused={paused} reducedMotion={reducedMotion} />
    </group>
  );
}
