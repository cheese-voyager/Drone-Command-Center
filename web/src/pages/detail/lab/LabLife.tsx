import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function WallClock({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const minute = useRef<THREE.Group>(null);
  const hour = useRef<THREE.Group>(null);
  const second = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (paused || reducedMotion) return;
    const seconds = state.clock.elapsedTime % 60;
    if (second.current) second.current.rotation.z = -(seconds / 60) * Math.PI * 2;
    if (minute.current) minute.current.rotation.z = -(seconds / 3600) * Math.PI * 2;
    if (hour.current) hour.current.rotation.z = -(seconds / 43200) * Math.PI * 2;
  });

  return (
    <group position={[3.6, 4.16, -6.86]}>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.06, 24]} />
        <meshStandardMaterial color="#f7f8f2" flatShading />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <torusGeometry args={[0.36, 0.022, 6, 24]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      {Array.from({ length: 12 }, (_, index) => {
        const angle = (index / 12) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[Math.sin(angle) * 0.3, Math.cos(angle) * 0.3, 0.045]}
            rotation={[0, 0, -angle]}
          >
            <boxGeometry args={[0.016, index % 3 === 0 ? 0.07 : 0.045, 0.012]} />
            <meshBasicMaterial color="#566a61" />
          </mesh>
        );
      })}
      <group ref={hour} position={[0, 0, 0.06]}>
        <mesh position={[0, 0.09, 0]}>
          <boxGeometry args={[0.026, 0.2, 0.012]} />
          <meshBasicMaterial color="#16211c" />
        </mesh>
      </group>
      <group ref={minute} position={[0, 0, 0.07]}>
        <mesh position={[0, 0.13, 0]}>
          <boxGeometry args={[0.016, 0.28, 0.012]} />
          <meshBasicMaterial color="#16211c" />
        </mesh>
      </group>
      <group ref={second} position={[0, 0, 0.08]}>
        <mesh position={[0, 0.14, 0]}>
          <boxGeometry args={[0.009, 0.3, 0.01]} />
          <meshBasicMaterial color="#e46b24" />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.095]}>
        <circleGeometry args={[0.025, 10]} />
        <meshBasicMaterial color="#e46b24" />
      </mesh>
    </group>
  );
}

function WallFan({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const blades = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (paused || reducedMotion || !blades.current) return;
    blades.current.rotation.z += delta * 2.4;
  });

  return (
    <group position={[-8.72, 3.12, -6.84]}>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.12, 0.16, 10]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      <group ref={blades} position={[0, 0, 0.1]}>
        {[0, 2.09, 4.18].map((angle) => (
          <group key={angle} rotation={[0, 0, angle]}>
            <mesh position={[0, 0.18, 0]} rotation={[0, 0, 0.18]}>
              <boxGeometry args={[0.12, 0.34, 0.025]} />
              <meshStandardMaterial color="#8f9f96" flatShading />
            </mesh>
          </group>
        ))}
      </group>
      <mesh position={[0, 0, 0.13]}>
        <torusGeometry args={[0.37, 0.018, 5, 24]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position={[x, 0, 0.13]}>
          <boxGeometry args={[0.015, 0.7, 0.015]} />
          <meshStandardMaterial color="#566a61" flatShading />
        </mesh>
      ))}
      {[-0.3, 0.3].map((y) => (
        <mesh key={y} position={[0, y, 0.13]}>
          <boxGeometry args={[0.7, 0.015, 0.015]} />
          <meshStandardMaterial color="#566a61" flatShading />
        </mesh>
      ))}
    </group>
  );
}

function BatteryRack({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const leds = useRef<THREE.MeshBasicMaterial[]>([]);

  useFrame((state) => {
    if (paused || reducedMotion) return;
    const time = state.clock.elapsedTime;
    leds.current.forEach((material, index) => {
      if (material) material.opacity = 0.3 + ((Math.sin(time * 2.6 + index * 1.2) + 1) / 2) * 0.65;
    });
  });

  return (
    <group position={[-8.55, 0, -3.65]} rotation={[0, Math.PI / 2, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.72, 0]}>
        <boxGeometry args={[1.2, 1.44, 0.42]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      {[1.18, 0.82, 0.46].map((y, row) => (
        <group key={y} position={[0, y, 0.23]}>
          <mesh castShadow>
            <boxGeometry args={[1.02, 0.24, 0.08]} />
            <meshStandardMaterial color="#566a61" flatShading />
          </mesh>
          {[-0.36, -0.12, 0.12, 0.36].map((x, index) => (
            <mesh key={x} castShadow position={[x, 0, 0.07]}>
              <boxGeometry args={[0.16, 0.14, 0.1]} />
              <meshStandardMaterial color={index % 2 === 0 ? "#2a7f97" : "#6f7d45"} flatShading />
            </mesh>
          ))}
          {[0.46, 0.5].map((x, index) => (
            <mesh key={x} position={[x, 0.05, 0.08]}>
              <circleGeometry args={[0.016, 7]} />
              <meshBasicMaterial
                ref={(material) => {
                  if (material) leds.current[row * 2 + index] = material;
                }}
                color={index === 0 ? "#2f9e5e" : "#e8b44b"}
                transparent
                opacity={0.7}
              />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 1.51, 0]}>
        <boxGeometry args={[1.26, 0.05, 0.46]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
      <pointLight position={[0, 0.95, 0.4]} intensity={0.14} distance={1.5} color="#2f9e5e" />
    </group>
  );
}

export function LabLife({
  paused,
  reducedMotion,
}: {
  paused: boolean;
  reducedMotion: boolean;
}) {
  return (
    <group>
      <WallClock paused={paused} reducedMotion={reducedMotion} />
      <WallFan paused={paused} reducedMotion={reducedMotion} />
      <BatteryRack paused={paused} reducedMotion={reducedMotion} />
    </group>
  );
}
