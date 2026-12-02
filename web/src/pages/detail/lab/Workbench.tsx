import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const onColor = new THREE.Color("#8fd7c4");
const offColor = new THREE.Color("#2f5f58");

function DiagnosticScreen({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const material = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    if (paused || reducedMotion || !material.current) return;
    const pulse = (Math.sin(state.clock.elapsedTime * 3.2) + 1) / 2;
    material.current.color.copy(offColor).lerp(onColor, 0.35 + pulse * 0.45);
  });

  return (
    <mesh position={[0, 1.38, 0]}>
      <boxGeometry args={[0.9, 0.58, 0.06]} />
      <meshBasicMaterial ref={material} color="#8fd7c4" />
    </mesh>
  );
}

function SolderStation() {
  return (
    <group position={[0.52, 0, 0]}>
      <mesh castShadow position={[0, 1.04, 0]}>
        <boxGeometry args={[0.5, 0.24, 0.4]} />
        <meshStandardMaterial color="#2f9e5e" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.22, 0]} rotation={[0, 0, -0.5]}>
        <cylinderGeometry args={[0.035, 0.035, 0.5, 8]} />
        <meshStandardMaterial color="#d9d2b6" flatShading />
      </mesh>
      <mesh position={[0.18, 1.2, 0.18]}>
        <sphereGeometry args={[0.05, 8, 6]} />
        <meshBasicMaterial color="#f26a1b" />
      </mesh>
    </group>
  );
}

export function Laptop({ position = [-0.48, 0, 0] }: { position?: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, 0.25, 0]}>
      <mesh castShadow position={[0, 1.02, 0]}>
        <boxGeometry args={[0.76, 0.05, 0.48]} />
        <meshStandardMaterial color="#d9d2b6" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.3, -0.22]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.76, 0.52, 0.04]} />
        <meshStandardMaterial color="#9ca9a2" flatShading />
      </mesh>
      <mesh position={[0, 1.3, -0.19]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.62, 0.38, 0.02]} />
        <meshBasicMaterial color="#8fd7c4" />
      </mesh>
      {[-0.24, -0.08, 0.08, 0.24].map((x) => (
        <mesh key={x} position={[x, 1.06, 0.16]}>
          <boxGeometry args={[0.1, 0.012, 0.2]} />
          <meshStandardMaterial color="#7e8c85" flatShading />
        </mesh>
      ))}
    </group>
  );
}

function ToolPegboard() {
  const tools = [
    [-0.58, 0.06, 0.2],
    [-0.2, 0.1, 0.3],
    [0.18, 0.02, 0.24],
    [0.56, 0.08, 0.26],
  ] as const;
  return (
    <group position={[0, 1.65, -0.66]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.72, 0.05]} />
        <meshStandardMaterial color="#d7ddd3" flatShading />
      </mesh>
      {tools.map(([x, y, length], index) => (
        <mesh key={index} castShadow position={[x, y, 0.055]} rotation={[0, 0, index % 2 === 0 ? 0.12 : -0.16]}>
          <boxGeometry args={[0.045, length, 0.035]} />
          <meshStandardMaterial color={index === 1 ? "#e46b24" : "#566a61"} flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[0.36, -0.18, 0.055]}>
        <torusGeometry args={[0.09, 0.018, 6, 10]} />
        <meshStandardMaterial color="#2a7f97" flatShading />
      </mesh>
    </group>
  );
}

function PartsTray() {
  return (
    <group position={[-0.62, 1.02, 0.34]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.07, 0.36]} />
        <meshStandardMaterial color="#8aa39a" flatShading />
      </mesh>
      {[
        [-0.15, 0.05],
        [0.06, 0.05],
        [-0.04, -0.08],
      ].map(([x, z], index) => (
        <mesh key={index} castShadow position={[x, 0.065, z]}>
          <boxGeometry args={[index === 2 ? 0.2 : 0.1, 0.035, index === 2 ? 0.06 : 0.08]} />
          <meshStandardMaterial color={index === 2 ? "#e46b24" : "#6f7d45"} flatShading />
        </mesh>
      ))}
      <mesh position={[0.16, 0.075, -0.03]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.04, 0.09, 8]} />
        <meshBasicMaterial color="#2a7f97" />
      </mesh>
    </group>
  );
}

function UnderDesk() {
  return (
    <group>
      <mesh castShadow position={[0, 0.58, -0.42]}>
        <boxGeometry args={[1.62, 0.34, 0.42]} />
        <meshStandardMaterial color="#7d8b84" flatShading />
      </mesh>
      {[0.66, 0.58, 0.5].map((y) => (
        <mesh key={y} position={[0, y, -0.2]}>
          <boxGeometry args={[1.3, 0.012, 0.01]} />
          <meshStandardMaterial color="#566a61" flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.5, 0.62]}>
        <boxGeometry args={[1.5, 0.045, 0.1]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
    </group>
  );
}

function DeskLamp() {
  return (
    <group position={[0.94, 1.02, -0.38]}>
      <mesh castShadow position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.13, 0.17, 0.06, 10]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.38, -0.08]} rotation={[0.35, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.52, 6]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.62, 0.12]} rotation={[0.6, 0, 0]}>
        <coneGeometry args={[0.16, 0.2, 8, 1, true]} />
        <meshStandardMaterial color="#e8b44b" flatShading side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[0, 0.55, 0.2]} intensity={0.45} distance={2.2} color="#ffd691" />
    </group>
  );
}

export function Keyboard() {
  return (
    <group position={[0, 1.01, 0.39]} rotation={[0, 0.04, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.68, 0.025, 0.22]} />
        <meshStandardMaterial color="#d7ddd3" flatShading />
      </mesh>
      {[-0.22, -0.08, 0.08, 0.22].map((x) => (
        <mesh key={x} position={[x, 0.018, 0]}>
          <boxGeometry args={[0.09, 0.008, 0.14]} />
          <meshStandardMaterial color="#8aa39a" flatShading />
        </mesh>
      ))}
    </group>
  );
}

function DeskExtras({ variant }: { variant: number }) {
  return (
    <group>
      <UnderDesk />
      <DeskLamp />
      {variant >= 3 && <Keyboard />}
      <mesh castShadow position={[-0.96, 1.07, 0.3]}>
        <cylinderGeometry args={[0.06, 0.05, 0.13, 8]} />
        <meshStandardMaterial color="#f7f8f2" flatShading />
      </mesh>
      <mesh castShadow position={[-0.78, 1.02, 0.18]} rotation={[0, -0.15, 0]}>
        <boxGeometry args={[0.24, 0.025, 0.32]} />
        <meshStandardMaterial color="#4c86b8" flatShading />
      </mesh>
      {variant >= 3 && (
        <group position={[0.78, 1.06, -0.28]} rotation={[0, -0.34, 0]}>
          <mesh castShadow position={[0, 0.2, 0]}>
            <boxGeometry args={[0.5, 0.34, 0.035]} />
            <meshStandardMaterial color="#394b43" flatShading />
          </mesh>
          <mesh position={[0, 0.2, 0.022]}>
            <boxGeometry args={[0.42, 0.26, 0.01]} />
            <meshBasicMaterial color="#8fd7c4" />
          </mesh>
          <mesh position={[0, -0.04, 0]}>
            <boxGeometry args={[0.08, 0.12, 0.06]} />
            <meshStandardMaterial color="#566a61" flatShading />
          </mesh>
        </group>
      )}
    </group>
  );
}

function DroneFrame() {
  return (
    <group position={[0, 1.02, 0]}>
      <mesh castShadow rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[1.1, 0.06, 0.08]} />
        <meshStandardMaterial color="#e46b24" flatShading />
      </mesh>
      <mesh castShadow rotation={[0, -Math.PI / 4, 0]}>
        <boxGeometry args={[1.1, 0.06, 0.08]} />
        <meshStandardMaterial color="#e46b24" flatShading />
      </mesh>
      <mesh castShadow>
        <boxGeometry args={[0.28, 0.16, 0.24]} />
        <meshStandardMaterial color="#f7f8f2" flatShading />
      </mesh>
      {[
        [-0.39, 0.39],
        [0.39, 0.39],
        [-0.39, -0.39],
        [0.39, -0.39],
      ].map(([x, z], index) => (
        <mesh key={index} position={[x, 0.06, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.16, 0.21, 10]} />
          <meshBasicMaterial color="#2a7f97" transparent opacity={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function SeederTray() {
  return (
    <group>
      <mesh castShadow position={[-0.35, 1.05, 0]}>
        <boxGeometry args={[0.68, 0.16, 0.62]} />
        <meshStandardMaterial color="#b9d38b" flatShading />
      </mesh>
      <mesh castShadow position={[0.42, 1.22, 0]}>
        <cylinderGeometry args={[0.24, 0.18, 0.42, 8]} />
        <meshStandardMaterial color="#6f7d45" flatShading />
      </mesh>
      <mesh castShadow position={[0.42, 1.45, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.06, 8]} />
        <meshStandardMaterial color="#d9d2b6" flatShading />
      </mesh>
    </group>
  );
}

function ServerRack() {
  return (
    <group position={[0, 1.2, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.8, 0.62, 0.46]} />
        <meshStandardMaterial color="#9ca9a2" flatShading />
      </mesh>
      {[0.2, 0, -0.2].map((y) => (
        <mesh key={y} position={[0, y, 0.24]}>
          <boxGeometry args={[0.62, 0.08, 0.02]} />
          <meshBasicMaterial color="#2f9e5e" />
        </mesh>
      ))}
    </group>
  );
}

export function Workbench({
  position,
  facing,
  variant,
  paused,
  reducedMotion,
}: {
  position: [number, number];
  facing: number;
  variant: number;
  paused: boolean;
  reducedMotion: boolean;
}) {
  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, facing, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.92, 0]}>
        <boxGeometry args={[2.4, 0.14, 1.35]} />
        <meshStandardMaterial color="#b08a5a" flatShading />
      </mesh>
      {[
        [-0.95, -0.48],
        [0.95, -0.48],
        [-0.95, 0.48],
        [0.95, 0.48],
      ].map(([x, z], index) => (
        <mesh key={index} castShadow position={[x, 0.46, z]}>
          <boxGeometry args={[0.1, 0.9, 0.1]} />
          <meshStandardMaterial color="#9ca9a2" flatShading />
        </mesh>
      ))}
      {variant === 0 && (
        <group>
          <DroneFrame />
          <ToolPegboard />
          <PartsTray />
        </group>
      )}
      {variant === 1 && (
        <group>
          <SolderStation />
          <ToolPegboard />
          <PartsTray />
        </group>
      )}
      {variant === 2 && (
        <group>
          <group position={[-0.22, 0, 0]}>
            <SeederTray />
          </group>
          <Laptop position={[0.62, 0, 0.18]} />
        </group>
      )}
      {variant === 3 && (
        <group>
          <DiagnosticScreen paused={paused} reducedMotion={reducedMotion} />
          <mesh castShadow position={[0, 1.02, 0]}>
            <boxGeometry args={[0.94, 0.1, 0.12]} />
            <meshStandardMaterial color="#9ca9a2" flatShading />
          </mesh>
          <mesh castShadow position={[-0.72, 1.02, 0.24]} rotation={[0, 0.14, 0]}>
            <boxGeometry args={[0.34, 0.08, 0.22]} />
            <meshStandardMaterial color="#394b43" flatShading />
          </mesh>
          <mesh position={[-0.72, 1.065, 0.24]} rotation={[0, 0.14, 0]}>
            <boxGeometry args={[0.26, 0.01, 0.16]} />
            <meshBasicMaterial color="#e8b44b" />
          </mesh>
          <mesh castShadow position={[0.72, 1.01, 0.28]} rotation={[0, -0.2, 0]}>
            <boxGeometry args={[0.28, 0.06, 0.18]} />
            <meshStandardMaterial color="#566a61" flatShading />
          </mesh>
          {[-0.08, 0, 0.08].map((x) => (
            <mesh key={`probe-${x}`} position={[0.72 + x, 1.045, 0.28]}>
              <cylinderGeometry args={[0.01, 0.01, 0.12, 5]} />
              <meshStandardMaterial color={x === 0 ? "#c7352d" : "#16211c"} flatShading />
            </mesh>
          ))}
        </group>
      )}
      {variant === 4 && (
        <group>
          <DiagnosticScreen paused={paused} reducedMotion={reducedMotion} />
          <mesh castShadow position={[0.75, 1.05, 0.2]} rotation={[0, 0.2, 0]}>
            <boxGeometry args={[0.44, 0.06, 0.32]} />
            <meshStandardMaterial color="#f7f8f2" flatShading />
          </mesh>
        </group>
      )}
      {variant === 5 && (
        <group>
          <ServerRack />
          <Laptop position={[-0.72, 0, 0.24]} />
        </group>
      )}
      {(variant === 0 || variant === 1) && <Laptop />}
      <DeskExtras variant={variant} />
    </group>
  );
}
