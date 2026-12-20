import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Laptop } from "./Workbench";

function DeskLamp() {
  return (
    <group position={[0.36, 0, -0.36]}>
      <mesh castShadow position={[0, 1.02, 0]}>
        <cylinderGeometry args={[0.11, 0.14, 0.05, 10]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.24, -0.04]} rotation={[0.3, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.4, 6]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.42, 0.08]} rotation={[0.55, 0, 0]}>
        <coneGeometry args={[0.12, 0.16, 8, 1, true]} />
        <meshStandardMaterial color="#e8b44b" flatShading side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[0, 1.36, 0.14]} intensity={0.32} distance={1.8} color="#ffd691" />
    </group>
  );
}

function DeskStation({ offset }: { offset: number }) {
  return (
    <group position={[offset, 0, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.9, 0]}>
        <boxGeometry args={[1.1, 0.12, 1.3]} />
        <meshStandardMaterial color="#b08a5a" flatShading />
      </mesh>
      {[
        [-0.44, -0.52],
        [0.44, -0.52],
        [-0.44, 0.52],
        [0.44, 0.52],
      ].map(([x, z], index) => (
        <mesh key={index} castShadow position={[x, 0.45, z]}>
          <boxGeometry args={[0.08, 0.9, 0.08]} />
          <meshStandardMaterial color="#9ca9a2" flatShading />
        </mesh>
      ))}
      <mesh castShadow receiveShadow position={[0, 0.38, -0.42]}>
        <boxGeometry args={[0.86, 0.22, 0.34]} />
        <meshStandardMaterial color="#7d8b84" flatShading />
      </mesh>
      <group position={[-0.02, 0, 0.06]} rotation={[0, 0.12, 0]}>
        <Laptop />
      </group>
      <group position={[-0.32, 0, 0.4]}>
        <mesh castShadow position={[0, 0.97, 0]}>
          <boxGeometry args={[0.22, 0.02, 0.3]} />
          <meshStandardMaterial color="#f7f8f2" flatShading />
        </mesh>
        <mesh position={[0, 0.985, 0.03]}>
          <boxGeometry args={[0.16, 0.008, 0.2]} />
          <meshBasicMaterial color="#8fd7c4" />
        </mesh>
      </group>
      <group position={[0.32, 0, 0.36]}>
        <mesh castShadow position={[0, 0.97, 0]}>
          <boxGeometry args={[0.2, 0.13, 0.16]} />
          <meshStandardMaterial color={offset < 0 ? "#2a7f97" : "#6f7d45"} flatShading />
        </mesh>
        <mesh castShadow position={[0, 1.08, 0]}>
          <boxGeometry args={[0.22, 0.02, 0.18]} />
          <meshStandardMaterial color="#d9d2b6" flatShading />
        </mesh>
      </group>
      <DeskLamp />
    </group>
  );
}

function CameraTripod({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const led = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    if (!led.current) return;
    if (paused || reducedMotion) {
      led.current.opacity = 0.6;
      return;
    }
    led.current.opacity = 0.35 + ((Math.sin(state.clock.elapsedTime * 2.6) + 1) / 2) * 0.6;
  });

  return (
    <group position={[0, 0, 1.3]} rotation={[0, -0.25, 0]}>
      {[
        [-0.22, 0.18],
        [0.22, 0.18],
        [0, -0.26],
      ].map(([x, z], index) => (
        <mesh key={index} castShadow position={[x, 0.55, z]} rotation={[index === 2 ? 0.3 : -0.3, 0, index === 0 ? -0.18 : index === 1 ? 0.18 : 0]}>
          <cylinderGeometry args={[0.018, 0.018, 1.1, 5]} />
          <meshStandardMaterial color="#394b43" flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[0, 1.16, 0]}>
        <boxGeometry args={[0.34, 0.22, 0.26]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.16, 0.16]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 0.16, 10]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      <mesh position={[0.13, 1.24, 0.05]}>
        <sphereGeometry args={[0.02, 8, 6]} />
        <meshBasicMaterial ref={led} color="#e46b24" transparent opacity={0.6} />
      </mesh>
      <mesh castShadow position={[0, 0.98, 0.02]}>
        <boxGeometry args={[0.08, 0.12, 0.06]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
    </group>
  );
}

function NoticeBoard() {
  const notes = [
    { x: -1.4, y: 0.4, color: "#e46b24", rotation: -0.08 },
    { x: -0.7, y: 0.18, color: "#2f9e5e", rotation: 0.06 },
    { x: 0.05, y: 0.42, color: "#e8b44b", rotation: -0.04 },
    { x: 0.8, y: 0.16, color: "#4c86b8", rotation: 0.1 },
    { x: 1.45, y: 0.36, color: "#c7352d", rotation: -0.06 },
  ];

  return (
    <group position={[0, 2.2, -2.0]}>
      <mesh castShadow>
        <boxGeometry args={[3.6, 1.5, 0.08]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <boxGeometry args={[3.4, 1.32, 0.02]} />
        <meshStandardMaterial color="#d9d2b6" flatShading />
      </mesh>
      {notes.map((note, index) => (
        <mesh key={index} position={[note.x, note.y, 0.08]} rotation={[0, 0, note.rotation]}>
          <boxGeometry args={[0.42, 0.3, 0.01]} />
          <meshStandardMaterial color={note.color} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.02, 0.09]}>
        <boxGeometry args={[2.6, 0.02, 0.01]} />
        <meshBasicMaterial color="#7d8b84" />
      </mesh>
    </group>
  );
}

function BinderShelf() {
  return (
    <group position={[0, 0, -1.35]}>
      {[1.3, 1.85].map((y, shelf) => (
        <group key={y}>
          <mesh castShadow receiveShadow position={[0, y, 0]}>
            <boxGeometry args={[3, 0.06, 0.42]} />
            <meshStandardMaterial color="#8f9f96" flatShading />
          </mesh>
          {[-1.05, -0.65, -0.25, 0.15, 0.55, 0.95].map((x, index) => (
            <mesh key={x} castShadow position={[x, y + 0.17, 0]}>
              <boxGeometry args={[0.28, 0.28 + ((index + shelf) % 3) * 0.03, 0.28]} />
              <meshStandardMaterial
                color={["#d9d2b6", "#6f7d45", "#2a7f97", "#e46b24"][(index + shelf) % 4]}
                flatShading
              />
            </mesh>
          ))}
        </group>
      ))}
      {[-1.3, 1.3].map((x) => (
        <mesh key={x} castShadow position={[x, 0.9, 0]}>
          <boxGeometry args={[0.06, 1.8, 0.4]} />
          <meshStandardMaterial color="#566a61" flatShading />
        </mesh>
      ))}
    </group>
  );
}

export function DocumentationBay({
  paused,
  reducedMotion,
}: {
  paused: boolean;
  reducedMotion: boolean;
}) {
  return (
    <group position={[10.6, 0, 3.6]} rotation={[0, -Math.PI / 2, 0]}>
      <DeskStation offset={-1.4} />
      <DeskStation offset={1.4} />
      <CameraTripod paused={paused} reducedMotion={reducedMotion} />
      <NoticeBoard />
      <BinderShelf />
      <pointLight position={[0, 2.1, 0.6]} intensity={0.22} distance={3.2} color="#ffe2b0" />
    </group>
  );
}
