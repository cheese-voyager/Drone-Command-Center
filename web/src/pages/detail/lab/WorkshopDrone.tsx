import { useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const ROTORS: [number, number][] = [
  [1.05, 1.05],
  [-1.05, 1.05],
  [1.05, -1.05],
  [-1.05, -1.05],
];

function DroneBody({
  rotors,
  led,
}: {
  rotors: MutableRefObject<THREE.Group[]>;
  led: MutableRefObject<THREE.MeshBasicMaterial | null>;
}) {
  return (
    <group>
      <mesh castShadow rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[2.6, 0.1, 0.13]} />
        <meshStandardMaterial color="#f26a1b" flatShading />
      </mesh>
      <mesh castShadow rotation={[0, -Math.PI / 4, 0]}>
        <boxGeometry args={[2.6, 0.1, 0.13]} />
        <meshStandardMaterial color="#f26a1b" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.08, 0]}>
        <boxGeometry args={[0.64, 0.28, 0.5]} />
        <meshStandardMaterial color="#f7f8f2" flatShading />
      </mesh>
      <mesh position={[0, 0.09, 0.26]}>
        <boxGeometry args={[0.3, 0.08, 0.02]} />
        <meshBasicMaterial color="#2a7f97" />
      </mesh>
      <mesh castShadow position={[0, 0.24, -0.18]}>
        <boxGeometry args={[0.36, 0.12, 0.24]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      <mesh position={[0.34, 0.13, 0]}>
        <boxGeometry args={[0.12, 0.03, 0.34]} />
        <meshBasicMaterial color="#e8b44b" />
      </mesh>
      <mesh castShadow position={[0, -0.09, 0]}>
        <boxGeometry args={[0.42, 0.1, 0.28]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      <mesh position={[0, -0.15, 0.15]}>
        <boxGeometry args={[0.12, 0.02, 0.08]} />
        <meshBasicMaterial color="#e46b24" />
      </mesh>
      {[
        [-0.22, 0.18],
        [0.22, 0.18],
        [-0.22, -0.18],
        [0.22, -0.18],
      ].map(([x, z], index) => (
        <group key={`gear-${index}`} position={[x, -0.2, z]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.22, 6]} />
            <meshStandardMaterial color="#8f9f96" flatShading />
          </mesh>
          <mesh castShadow position={[0, -0.11, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.02, 0.24, 6]} />
            <meshStandardMaterial color="#16211c" flatShading />
          </mesh>
        </group>
      ))}
      <mesh castShadow position={[0.16, 0.32, -0.18]}>
        <cylinderGeometry args={[0.012, 0.012, 0.22, 6]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
      <mesh position={[0.16, 0.44, -0.18]}>
        <sphereGeometry args={[0.035, 8, 6]} />
        <meshBasicMaterial color="#2a7f97" />
      </mesh>
      <group position={[0, -0.02, 0.34]}>
        <mesh castShadow>
          <boxGeometry args={[0.16, 0.12, 0.14]} />
          <meshStandardMaterial color="#566a61" flatShading />
        </mesh>
        <mesh position={[0, -0.02, 0.075]}>
          <cylinderGeometry args={[0.045, 0.045, 0.03, 10]} />
          <meshBasicMaterial color="#16211c" />
        </mesh>
        <mesh position={[0, -0.02, 0.09]}>
          <circleGeometry args={[0.022, 10]} />
          <meshBasicMaterial color="#8fd7c4" />
        </mesh>
      </group>
      <mesh position={[0.26, 0.1, 0.26]}>
        <circleGeometry args={[0.018, 8]} />
        <meshBasicMaterial
          ref={led}
          color="#2f9e5e"
          transparent
          opacity={0.85}
        />
      </mesh>
      <mesh position={[-0.26, 0.1, 0.26]}>
        <circleGeometry args={[0.014, 8]} />
        <meshBasicMaterial color="#e46b24" transparent opacity={0.7} />
      </mesh>
      {ROTORS.map(([x, z], index) => (
        <group key={index} position={[x, 0.16, z]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.12, 8]} />
            <meshStandardMaterial color="#16211c" flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.02, 8]} />
            <meshStandardMaterial color="#d9d2b6" flatShading />
          </mesh>
          <group
            ref={(node) => {
              if (node) rotors.current[index] = node;
            }}
            position={[0, 0.08, 0]}
          >
            <mesh rotation={[0, index % 2 === 0 ? 0.3 : -0.3, 0]}>
              <boxGeometry args={[0.62, 0.03, 0.08]} />
              <meshStandardMaterial color="#e46b24" transparent opacity={0.88} flatShading />
            </mesh>
            <mesh rotation={[0, index % 2 === 0 ? Math.PI / 2 + 0.3 : Math.PI / 2 - 0.3, 0]}>
              <boxGeometry args={[0.62, 0.03, 0.08]} />
              <meshStandardMaterial color="#e46b24" transparent opacity={0.88} flatShading />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

export function WorkshopDrone({
  variant,
  paused,
  reducedMotion,
  position = [0, 0, 0],
}: {
  variant: "assembly" | "test";
  paused: boolean;
  reducedMotion: boolean;
  position?: [number, number, number];
}) {
  const body = useRef<THREE.Group>(null);
  const rotors = useRef<THREE.Group[]>([]);
  const led = useRef<THREE.MeshBasicMaterial | null>(null);
  const intro = useRef(variant === "assembly" ? 0 : 1);
  const anchor = useMemo(() => new THREE.Vector3(...position), [position]);

  useFrame((state, delta) => {
    if (!body.current) return;

    if (variant === "assembly") {
      if (paused || reducedMotion) {
        body.current.position.copy(anchor);
        body.current.rotation.y = 0;
        intro.current = 1;
      } else {
        intro.current = Math.min(1, intro.current + delta / 1.9);
        const progress = THREE.MathUtils.smoothstep(intro.current, 0, 1);
        const time = state.clock.elapsedTime;
        body.current.position.set(
          anchor.x + THREE.MathUtils.lerp(-2.8, 0, progress),
          anchor.y + THREE.MathUtils.lerp(4.4, 0, progress) + Math.sin(time * 0.8) * 0.02 * progress,
          anchor.z + THREE.MathUtils.lerp(2.2, 0, progress),
        );
        body.current.rotation.y =
          THREE.MathUtils.lerp(-0.7, 0, progress) + Math.sin(time * 0.45) * 0.04 * progress;
      }
    } else {
      body.current.position.copy(anchor);
      body.current.rotation.y = 0;
    }

    if (!paused && !reducedMotion) {
      const speed = variant === "assembly" ? 1.2 : 7;
      rotors.current.forEach((rotor, index) => {
        if (rotor) rotor.rotation.y += delta * (index % 2 === 0 ? speed : -speed);
      });
    }
    if (led.current) {
      if (paused || reducedMotion) {
        led.current.opacity = 0.82;
      } else {
        const pulse = (Math.sin(state.clock.elapsedTime * (variant === "test" ? 5.2 : 2.1)) + 1) / 2;
        led.current.opacity = 0.35 + pulse * 0.65;
      }
    }
  });

  return (
    <group ref={body} position={position}>
      <DroneBody rotors={rotors} led={led} />
    </group>
  );
}
