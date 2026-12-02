import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Keyboard } from "./Workbench";

type ScreenKind = "chart" | "code" | "map" | "log";

function MonitorScreen({
  position,
  kind,
  paused,
  reducedMotion,
}: {
  position: [number, number, number];
  kind: ScreenKind;
  paused: boolean;
  reducedMotion: boolean;
}) {
  const bars = useRef<THREE.Mesh[]>([]);
  const cursor = useRef<THREE.Mesh>(null);
  const dot = useRef<THREE.Mesh>(null);
  const logs = useRef<THREE.MeshBasicMaterial[]>([]);

  useFrame((state) => {
    if (paused || reducedMotion) return;
    const time = state.clock.elapsedTime;

    if (kind === "chart") {
      bars.current.forEach((bar, index) => {
        if (!bar) return;
        const height = 0.07 + ((Math.sin(time * 1.4 + index * 0.9) + 1) / 2) * 0.26;
        bar.scale.y = height;
        bar.position.y = -0.16 + height / 2;
      });
    }

    if (kind === "code" && cursor.current) {
      cursor.current.position.y = 0.19 - ((time * 0.16) % 1) * 0.34;
    }

    if (kind === "map" && dot.current) {
      dot.current.position.x = Math.sin(time * 0.9) * 0.27;
      dot.current.position.y = Math.cos(time * 0.7) * 0.13;
    }

    if (kind === "log") {
      logs.current.forEach((material, index) => {
        if (material) material.opacity = 0.3 + ((Math.sin(time * 3.1 + index * 1.4) + 1) / 2) * 0.7;
      });
    }
  });

  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[0.92, 0.6, 0.08]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <mesh position={[0, 0, 0.046]}>
        <planeGeometry args={[0.8, 0.48]} />
        <meshBasicMaterial color="#203b36" />
      </mesh>
      <group position={[0, 0, 0.052]}>
        {kind === "chart" &&
          [-0.24, -0.12, 0, 0.12, 0.24].map((x, index) => (
            <mesh
              key={x}
              ref={(node) => {
                if (node) bars.current[index] = node;
              }}
              position={[x, -0.08, 0]}
            >
              <boxGeometry args={[0.07, 0.3, 0.012]} />
              <meshBasicMaterial color={index === 3 ? "#e8b44b" : "#8fd7c4"} />
            </mesh>
          ))}
        {kind === "code" && (
          <>
            {[0.16, 0.1, 0.04, -0.02, -0.08, -0.14].map((y, index) => (
              <mesh key={y} position={[-0.1 + (index % 3) * 0.05, y, 0]}>
                <boxGeometry args={[0.26 - (index % 2) * 0.09, 0.018, 0.01]} />
                <meshBasicMaterial color={index % 3 === 0 ? "#e8b44b" : "#8fd7c4"} />
              </mesh>
            ))}
            <mesh ref={cursor} position={[0.27, 0.16, 0.006]}>
              <boxGeometry args={[0.018, 0.05, 0.01]} />
              <meshBasicMaterial color="#f7f8f2" />
            </mesh>
          </>
        )}
        {kind === "map" && (
          <>
            <mesh position={[0, 0.02, 0]} rotation={[0, 0, 0.3]}>
              <boxGeometry args={[0.56, 0.018, 0.01]} />
              <meshBasicMaterial color="#2a7f97" />
            </mesh>
            <mesh position={[0.08, -0.1, 0]} rotation={[0, 0, -0.5]}>
              <boxGeometry args={[0.36, 0.016, 0.01]} />
              <meshBasicMaterial color="#2a7f97" />
            </mesh>
            <mesh ref={dot} position={[0, 0.02, 0.008]}>
              <sphereGeometry args={[0.035, 8, 6]} />
              <meshBasicMaterial color="#e8b44b" />
            </mesh>
          </>
        )}
        {kind === "log" && (
          <>
            {[0.16, 0.08, 0, -0.08, -0.16].map((y, index) => (
              <mesh key={y} position={[-0.08, y, 0]}>
                <boxGeometry args={[0.34 - (index % 2) * 0.1, 0.016, 0.01]} />
                <meshBasicMaterial color={index === 2 ? "#e8b44b" : "#8fd7c4"} />
              </mesh>
            ))}
            {[0.16, 0.08, 0, -0.08, -0.16].map((y, index) => (
              <mesh key={`led-${y}`} position={[-0.3, y, 0.006]}>
                <circleGeometry args={[0.018, 8]} />
                <meshBasicMaterial
                  ref={(material) => {
                    if (material) logs.current[index] = material;
                  }}
                  color={index % 2 === 0 ? "#2f9e5e" : "#e46b24"}
                  transparent
                  opacity={0.8}
                />
              </mesh>
            ))}
          </>
        )}
      </group>
      <mesh position={[0, -0.36, -0.03]}>
        <cylinderGeometry args={[0.045, 0.045, 0.18, 6]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
      <mesh position={[0, -0.47, -0.03]}>
        <boxGeometry args={[0.24, 0.035, 0.18]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
    </group>
  );
}

function ServerRack({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const leds = useRef<THREE.MeshBasicMaterial[]>([]);

  useFrame((state) => {
    if (paused || reducedMotion) return;
    const time = state.clock.elapsedTime;
    leds.current.forEach((material, index) => {
      if (material) material.opacity = 0.25 + ((Math.sin(time * 4 + index * 1.7) + 1) / 2) * 0.75;
    });
  });

  return (
    <group position={[2.55, 0, 1.05]}>
      <mesh castShadow receiveShadow position={[0, 0.82, 0]}>
        <boxGeometry args={[0.82, 1.64, 0.64]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      {[1.42, 1.08, 0.74, 0.4].map((y, row) => (
        <group key={y} position={[0, y, 0.34]}>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.68, 0.16, 0.03]} />
            <meshStandardMaterial color="#566a61" flatShading />
          </mesh>
          {[-0.22, -0.1, 0.02, 0.14, 0.26].map((x, index) => (
            <mesh key={x} position={[x, 0.02, 0.024]}>
              <circleGeometry args={[0.017, 7]} />
              <meshBasicMaterial
                ref={(material) => {
                  if (material) leds.current[row * 5 + index] = material;
                }}
                color={index % 3 === 0 ? "#e46b24" : "#2f9e5e"}
                transparent
                opacity={0.7}
              />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 0.18, 0.33]}>
        <boxGeometry args={[0.5, 0.06, 0.02]} />
        <meshBasicMaterial color="#2a7f97" />
      </mesh>
      <pointLight position={[0, 0.85, 0.5]} intensity={0.18} distance={1.8} color="#8fd7c4" />
    </group>
  );
}

export function DeveloperBay({
  paused,
  reducedMotion,
}: {
  paused: boolean;
  reducedMotion: boolean;
}) {
  return (
    <group position={[5.6, 0, -6.2]}>
      <mesh castShadow receiveShadow position={[0, 0.9, -0.08]}>
        <boxGeometry args={[4.2, 0.15, 0.72]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
      <mesh position={[0, 0.82, -0.08]}>
        <boxGeometry args={[4.2, 0.16, 0.03]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      {[-1.95, -0.7, 0.7, 1.95].map((x, index) => (
        <MonitorScreen
          key={x}
          position={[x, 1.55, -0.55]}
          kind={(["chart", "map", "code", "log"] as const)[index]}
          paused={paused}
          reducedMotion={reducedMotion}
        />
      ))}
      {[-1.86, 1.86].map((x) => (
        <mesh key={x} castShadow receiveShadow position={[x, 0.43, -0.08]}>
          <boxGeometry args={[0.12, 0.86, 0.58]} />
          <meshStandardMaterial color="#566a61" flatShading />
        </mesh>
      ))}
      <group position={[-0.75, 0, 0.16]}>
        <Keyboard />
      </group>
      <group position={[1.05, 0, 0.16]}>
        <Keyboard />
      </group>
      {[-0.42, 1.38].map((x) => (
        <mesh key={x} castShadow position={[x, 0.99, 0.34]}>
          <boxGeometry args={[0.08, 0.04, 0.13]} />
          <meshStandardMaterial color="#f7f8f2" flatShading />
        </mesh>
      ))}
      {[-1.12, 0.62].map((x) => (
        <group key={x} position={[x, 1.0, -0.28]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.06, 0.05, 0.14, 8]} />
            <meshStandardMaterial color="#f7f8f2" flatShading />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.015, 8]} />
            <meshStandardMaterial color="#e46b24" flatShading />
          </mesh>
        </group>
      ))}
      <group position={[0.18, 1.0, -0.08]} rotation={[0, -0.18, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.34, 0.03, 0.24]} />
          <meshStandardMaterial color="#d9d2b6" flatShading />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.28, 0.01, 0.18]} />
          <meshBasicMaterial color="#f7f8f2" />
        </mesh>
      </group>
      <mesh castShadow position={[-1.45, 1.0, 0.3]}>
        <boxGeometry args={[0.22, 0.16, 0.16]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      <mesh position={[-1.45, 1.085, 0.3]}>
        <torusGeometry args={[0.055, 0.012, 6, 14, Math.PI]} />
        <meshStandardMaterial color="#8f9f96" flatShading />
      </mesh>
      {[-1.7, -0.55, 0.6, 1.75].map((x) => (
        <mesh key={`cable-${x}`} position={[x, 1.24, -0.45]} rotation={[0.3, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.5, 5]} />
          <meshStandardMaterial color="#394b43" flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.55, -0.26]}>
        <boxGeometry args={[3.7, 0.05, 0.05]} />
        <meshStandardMaterial color="#394b43" flatShading />
      </mesh>
      <mesh castShadow position={[2.2, 0.98, 0.1]}>
        <boxGeometry args={[0.42, 0.05, 0.12]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      <mesh castShadow position={[-1.95, 1.0, 0.34]} rotation={[0, 0.08, 0]}>
        <boxGeometry args={[0.26, 0.03, 0.18]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <mesh position={[-1.95, 1.02, 0.34]} rotation={[0, 0.08, 0]}>
        <boxGeometry args={[0.22, 0.01, 0.14]} />
        <meshBasicMaterial color="#2a7f97" />
      </mesh>
      <ServerRack paused={paused} reducedMotion={reducedMotion} />
      <pointLight position={[0, 1.8, 0.7]} intensity={0.24} distance={3.4} color="#8fd7c4" />
    </group>
  );
}
