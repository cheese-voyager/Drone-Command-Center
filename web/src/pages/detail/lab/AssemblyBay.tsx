import { useRef } from "react";
import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { WorkshopDrone } from "./WorkshopDrone";

function BenchTools({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const meter = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    if (!meter.current) return;
    if (paused || reducedMotion) {
      meter.current.opacity = 0.85;
      return;
    }
    meter.current.opacity = 0.45 + ((Math.sin(state.clock.elapsedTime * 2.4) + 1) / 2) * 0.5;
  });

  return (
    <group>
      <mesh position={[0, 0.985, -0.04]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.2, 0.95]} />
        <meshStandardMaterial color="#7f968d" roughness={0.95} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.986, -0.04]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.02, 0.78]} />
        <meshBasicMaterial color="#9eb7ad" transparent opacity={0.35} />
      </mesh>
      <mesh castShadow position={[-0.72, 1.02, 0.26]} rotation={[0, 0.18, 0]}>
        <boxGeometry args={[0.62, 0.06, 0.2]} />
        <meshStandardMaterial color="#8aa39a" flatShading />
      </mesh>
      {[-0.94, -0.82, -0.7, -0.58, -0.46].map((x, index) => (
        <mesh key={x} position={[x, 1.08, 0.26]} rotation={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.12, 5]} />
          <meshStandardMaterial color={index % 2 === 0 ? "#566a61" : "#e46b24"} flatShading />
        </mesh>
      ))}
      <group position={[-0.18, 0.99, 0.3]} rotation={[0, -0.12, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.34, 0.06, 0.24]} />
          <meshStandardMaterial color="#394b43" flatShading />
        </mesh>
        <mesh position={[0, 0.035, 0]}>
          <boxGeometry args={[0.28, 0.012, 0.18]} />
          <meshBasicMaterial ref={meter} color="#8fd7c4" transparent opacity={0.8} />
        </mesh>
        <mesh castShadow position={[0.11, 0.02, -0.14]} rotation={[0.4, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.22, 5]} />
          <meshStandardMaterial color="#16211c" flatShading />
        </mesh>
        <mesh castShadow position={[-0.11, 0.02, -0.14]} rotation={[0.4, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.22, 5]} />
          <meshStandardMaterial color="#c7352d" flatShading />
        </mesh>
      </group>
      <mesh castShadow position={[0.22, 1.01, 0.31]}>
        <boxGeometry args={[0.24, 0.12, 0.34]} />
        <meshStandardMaterial color="#2a7f97" flatShading />
      </mesh>
      {[-0.04, 0.02, 0.08].map((x, index) => (
        <mesh key={`screw-${x}`} castShadow position={[0.22 + x, 1.085, 0.31]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.03, 6]} />
          <meshStandardMaterial color={index === 1 ? "#e8b44b" : "#d9d2b6"} flatShading />
        </mesh>
      ))}
      <mesh position={[0.7, 1.02, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.16, 0.024, 6, 18]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <mesh castShadow position={[0.98, 1.02, 0.26]} rotation={[0, 0.12, 0]}>
        <boxGeometry args={[0.18, 0.05, 0.24]} />
        <meshStandardMaterial color="#e6a817" flatShading />
      </mesh>
      <mesh castShadow position={[1.18, 1.07, 0.16]} rotation={[0, -0.2, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.16, 10]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
      <mesh castShadow position={[1.18, 1.17, 0.16]}>
        <cylinderGeometry args={[0.055, 0.055, 0.05, 10]} />
        <meshStandardMaterial color="#2a7f97" flatShading />
      </mesh>
    </group>
  );
}

function SideTray() {
  return (
    <group position={[1.78, 0, -0.52]} rotation={[0, -0.18, 0]}>
      {[1.02, 0.62, 0.24].map((y, shelf) => (
        <group key={y}>
          <mesh castShadow receiveShadow position={[0, y, 0]}>
            <boxGeometry args={[0.72, 0.07, 0.62]} />
            <meshStandardMaterial color="#8f9f96" flatShading />
          </mesh>
          {[-0.2, 0.16].map((x, index) => (
            <mesh key={x} castShadow position={[x, y + 0.12, index === 0 ? 0.1 : -0.08]}>
              <boxGeometry args={[0.18, 0.16, 0.2]} />
              <meshStandardMaterial color={["#2a7f97", "#e46b24"][(index + shelf) % 2]} flatShading />
            </mesh>
          ))}
          <mesh position={[0.16, y + 0.2, 0.03]}>
            <boxGeometry args={[0.12, 0.05, 0.005]} />
            <meshBasicMaterial color="#f7f8f2" />
          </mesh>
        </group>
      ))}
      {[
        [-0.27, 0.29],
        [0.27, 0.29],
        [-0.27, -0.24],
        [0.27, -0.24],
      ].map(([x, z], index) => (
        <mesh key={index} castShadow position={[x, 0.09, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.06, 8]} />
          <meshStandardMaterial color="#16211c" flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[-0.18, 1.2, -0.14]}>
        <boxGeometry args={[0.22, 0.08, 0.14]} />
        <meshStandardMaterial color="#d9d2b6" flatShading />
      </mesh>
    </group>
  );
}

function Pegboard() {
  const tools = [
    [-1.18, 0.12, 0.34, "#566a61"],
    [-0.82, 0.18, 0.46, "#e46b24"],
    [-0.44, 0.08, 0.3, "#566a61"],
    [-0.04, 0.16, 0.42, "#2a7f97"],
    [0.38, 0.1, 0.32, "#566a61"],
    [0.86, 0.2, 0.5, "#e46b24"],
  ] as const;

  return (
    <group position={[0, 1.72, -0.73]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.82, 0.06]} />
        <meshStandardMaterial color="#d7ddd3" flatShading />
      </mesh>
      {tools.map(([x, y, length, color], index) => (
        <mesh key={index} castShadow position={[x, y, 0.055]} rotation={[0, 0, index % 2 === 0 ? 0.1 : -0.14]}>
          <boxGeometry args={[0.055, length, 0.04]} />
          <meshStandardMaterial color={color} flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[1.24, -0.2, 0.06]}>
        <torusGeometry args={[0.1, 0.02, 6, 12]} />
        <meshStandardMaterial color="#2a7f97" flatShading />
      </mesh>
    </group>
  );
}

function AssemblyRig({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const rigging = useRef<THREE.Group>(null);
  const beacon = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    if (rigging.current) {
      rigging.current.visible = paused || reducedMotion || state.clock.elapsedTime > 1.9;
    }
    if (!beacon.current) return;
    if (paused || reducedMotion) {
      beacon.current.opacity = 0.72;
      return;
    }
    const pulse = (Math.sin(state.clock.elapsedTime * 2.7) + 1) / 2;
    beacon.current.opacity = 0.3 + pulse * 0.62;
  });

  return (
    <group>
      {[-1.55, 1.55].map((x) => (
        <mesh key={x} castShadow receiveShadow position={[x, 1.55, -0.58]}>
          <boxGeometry args={[0.11, 3.1, 0.11]} />
          <meshStandardMaterial color="#566a61" flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[0, 3.08, -0.58]}>
        <boxGeometry args={[3.35, 0.12, 0.14]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      <mesh castShadow position={[0, 2.96, -0.28]}>
        <boxGeometry args={[0.1, 0.1, 0.72]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      <mesh castShadow position={[0, 2.88, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.2, 8]} />
        <meshStandardMaterial color="#e46b24" flatShading />
      </mesh>
      <group ref={rigging}>
        {[
          [-0.92, -0.52],
          [0.92, -0.52],
          [-0.92, 0.52],
          [0.92, 0.52],
        ].map(([x, z], index) => (
          <mesh key={index} position={[x, 2.58, z]}>
            <cylinderGeometry args={[0.012, 0.012, 0.48, 4]} />
            <meshStandardMaterial color="#394b43" flatShading />
          </mesh>
        ))}
      </group>
      <group position={[1.38, 3.2, -0.58]}>
        <mesh castShadow position={[0, -0.08, 0]}>
          <cylinderGeometry args={[0.07, 0.1, 0.2, 8]} />
          <meshStandardMaterial color="#394b43" flatShading />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <sphereGeometry args={[0.09, 8, 6]} />
          <meshBasicMaterial ref={beacon} color="#e6a817" transparent opacity={0.7} />
        </mesh>
      </group>
      <pointLight position={[0, 2.25, 0.1]} intensity={0.42} distance={3.4} color="#ffd691" />
    </group>
  );
}

export function AssemblyBay({
  paused,
  reducedMotion,
}: {
  paused: boolean;
  reducedMotion: boolean;
}) {
  return (
    <group position={[-5.2, 0, -2.2]}>
      <mesh castShadow receiveShadow position={[0, 0.9, 0]}>
        <boxGeometry args={[3.4, 0.16, 1.5]} />
        <meshStandardMaterial color="#b08a5a" flatShading />
      </mesh>
      <mesh position={[0, 0.82, 0.755]}>
        <boxGeometry args={[3.4, 0.17, 0.03]} />
        <meshStandardMaterial color="#7d8b84" flatShading />
      </mesh>
      {[
        [-1.48, -0.56],
        [1.48, -0.56],
        [-1.48, 0.56],
        [1.48, 0.56],
      ].map(([x, z], index) => (
        <mesh key={index} castShadow receiveShadow position={[x, 0.43, z]}>
          <boxGeometry args={[0.11, 0.86, 0.11]} />
          <meshStandardMaterial color="#9ca9a2" flatShading />
        </mesh>
      ))}
      <mesh castShadow receiveShadow position={[0, 0.34, 0]}>
        <boxGeometry args={[3, 0.08, 1.16]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.52, 0.26]}>
        <boxGeometry args={[0.72, 0.24, 0.36]} />
        <meshStandardMaterial color="#e46b24" flatShading />
      </mesh>
      <mesh position={[0, 0.78, 0.765]}>
        <boxGeometry args={[1.2, 0.16, 0.02]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <Text
        position={[0, 0.78, 0.78]}
        fontSize={0.075}
        color="#f7f8f2"
        anchorX="center"
        anchorY="middle"
        font="/fonts/ChakraPetch-SemiBold.ttf"
      >
        ASTRA-01 ASSEMBLY
      </Text>
      <Pegboard />
      <BenchTools paused={paused} reducedMotion={reducedMotion} />
      <SideTray />
      <AssemblyRig paused={paused} reducedMotion={reducedMotion} />
      <WorkshopDrone
        variant="assembly"
        position={[0, 2.38, 0]}
        paused={paused}
        reducedMotion={reducedMotion}
      />
      <mesh castShadow position={[0.74, 0.95, -0.32]} rotation={[0, 0.18, 0]}>
        <boxGeometry args={[0.36, 0.04, 0.26]} />
        <meshStandardMaterial color="#f7f8f2" flatShading />
      </mesh>
      <mesh position={[0.74, 0.98, -0.32]} rotation={[0, 0.18, 0]}>
        <boxGeometry args={[0.28, 0.01, 0.18]} />
        <meshBasicMaterial color="#8fd7c4" />
      </mesh>
      <group position={[-1.2, 0.99, -0.02]} rotation={[0, 0.3, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.22, 0.03, 0.3]} />
          <meshStandardMaterial color="#d9d2b6" flatShading />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.18, 0.01, 0.24]} />
          <meshBasicMaterial color="#f7f8f2" />
        </mesh>
      </group>
      <mesh castShadow position={[-1.45, 1.01, 0.34]}>
        <boxGeometry args={[0.16, 0.08, 0.12]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      <mesh position={[-1.45, 1.055, 0.34]}>
        <boxGeometry args={[0.12, 0.01, 0.08]} />
        <meshBasicMaterial color="#e8b44b" />
      </mesh>
      <mesh castShadow position={[1.35, 1.0, -0.24]} rotation={[0, 0.35, 0]}>
        <boxGeometry args={[0.24, 0.05, 0.16]} />
        <meshStandardMaterial color="#8aa39a" flatShading />
      </mesh>
      {[-0.05, 0.02, 0.09].map((x, index) => (
        <mesh key={`tie-${x}`} position={[1.35 + x, 1.03, -0.24]} rotation={[Math.PI / 2, 0.35, 0]}>
          <torusGeometry args={[0.018, 0.004, 6, 8]} />
          <meshStandardMaterial color={index === 1 ? "#f7f8f2" : "#16211c"} flatShading />
        </mesh>
      ))}
      <group position={[-0.55, 1.0, -0.42]} rotation={[0, 0.12, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.045, 0.14]} />
          <meshStandardMaterial color="#394b43" flatShading />
        </mesh>
        <mesh position={[0, 0.025, 0.03]}>
          <cylinderGeometry args={[0.028, 0.028, 0.03, 8]} />
          <meshStandardMaterial color="#e46b24" flatShading />
        </mesh>
        <mesh position={[0, 0.025, -0.04]}>
          <boxGeometry args={[0.07, 0.02, 0.03]} />
          <meshStandardMaterial color="#d9d2b6" flatShading />
        </mesh>
      </group>
    </group>
  );
}
