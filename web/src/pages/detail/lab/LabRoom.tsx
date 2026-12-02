import { useMemo } from "react";
import { Instance, Instances, Text } from "@react-three/drei";
import { LabLife } from "./LabLife";

function CeramicFloor() {
  const tiles = useMemo(() => {
    const result: [number, number, number][] = [];
    const size = 1.18;
    const gap = 0.06;
    const columns = 16;
    const rows = 11;
    const startX = -((columns - 1) * (size + gap)) / 2;
    const startZ = -((rows - 1) * (size + gap)) / 2;
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        result.push([startX + column * (size + gap), -0.03, startZ + row * (size + gap)]);
      }
    }
    return result;
  }, []);

  const light = tiles.filter((_, index) => index % 4 !== 0);
  const shade = tiles.filter((_, index) => index % 4 === 0);

  return (
    <group>
      <mesh receiveShadow position={[0, -0.12, 0]}>
        <boxGeometry args={[20, 0.18, 14]} />
        <meshStandardMaterial color="#dfe6df" roughness={0.86} />
      </mesh>
      <Instances limit={light.length} receiveShadow>
        <boxGeometry args={[1.18, 0.04, 1.18]} />
        <meshStandardMaterial color="#f4f6f2" roughness={0.72} />
        {light.map((position, index) => (
          <Instance key={`light-${index}`} position={position} />
        ))}
      </Instances>
      <Instances limit={shade.length} receiveShadow>
        <boxGeometry args={[1.18, 0.04, 1.18]} />
        <meshStandardMaterial color="#e9efe8" roughness={0.72} />
        {shade.map((position, index) => (
          <Instance key={`shade-${index}`} position={position} />
        ))}
      </Instances>
    </group>
  );
}

function WindowWall({
  position,
  rotation,
  width,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  width: number;
}) {
  const columns = Math.max(3, Math.round(width / 2.4));
  const cellWidth = width / columns;

  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow position={[0, 0.7, 0]}>
        <boxGeometry args={[width, 1.4, 0.18]} />
        <meshStandardMaterial color="#e8ede6" flatShading />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 4.6, 0]}>
        <boxGeometry args={[width, 1.2, 0.18]} />
        <meshStandardMaterial color="#e8ede6" flatShading />
      </mesh>
      {Array.from({ length: columns }, (_, index) => (
        <group key={`window-${index}`} position={[-width / 2 + cellWidth * (index + 0.5), 2.7, 0]}>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[cellWidth - 0.16, 2.2, 0.04]} />
            <meshStandardMaterial color="#cfe2e8" transparent opacity={0.52} roughness={0.24} />
          </mesh>
          <mesh castShadow position={[0, 0, 0.08]}>
            <boxGeometry args={[0.08, 2.3, 0.08]} />
            <meshStandardMaterial color="#9ca9a2" flatShading />
          </mesh>
          <mesh castShadow position={[0, 0, 0.08]}>
            <boxGeometry args={[cellWidth - 0.12, 0.08, 0.08]} />
            <meshStandardMaterial color="#9ca9a2" flatShading />
          </mesh>
        </group>
      ))}
      <mesh castShadow position={[0, 2.7, 0.09]}>
        <boxGeometry args={[width, 0.1, 0.1]} />
        <meshStandardMaterial color="#9ca9a2" flatShading />
      </mesh>
    </group>
  );
}

function ProjectBoard() {
  const missionBars = [
    { x: -1.8, height: 0.34, color: "#2f9e5e" },
    { x: -1.15, height: 0.58, color: "#2f9e5e" },
    { x: -0.5, height: 0.44, color: "#e46b24" },
    { x: 0.15, height: 0.76, color: "#2a7f97" },
    { x: 0.8, height: 0.62, color: "#e46b24" },
    { x: 1.45, height: 0.9, color: "#2f9e5e" },
  ];

  return (
    <group position={[0, 3.1, -6.82]}>
      <mesh castShadow>
        <boxGeometry args={[6.2, 3, 0.14]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <mesh position={[0, 0, 0.09]}>
        <boxGeometry args={[5.9, 2.72, 0.04]} />
        <meshStandardMaterial color="#f7f8f2" />
      </mesh>
      <Text
        position={[0, 0.98, 0.13]}
        fontSize={0.34}
        color="#16211c"
        anchorX="center"
        anchorY="middle"
        font="/fonts/ChakraPetch-SemiBold.ttf"
      >
        Astra Versa - Tentang Proyek
      </Text>
      <group position={[-1.7, 0.05, 0.14]} rotation={[0, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[1.3, 0.08, 0.08]} />
          <meshStandardMaterial color="#e46b24" />
        </mesh>
        <mesh rotation={[0, 0, -Math.PI / 4]}>
          <boxGeometry args={[1.3, 0.08, 0.08]} />
          <meshStandardMaterial color="#e46b24" />
        </mesh>
        <mesh>
          <boxGeometry args={[0.42, 0.26, 0.22]} />
          <meshStandardMaterial color="#f7f8f2" />
        </mesh>
        {[
          [-0.62, 0.62],
          [0.62, 0.62],
          [-0.62, -0.62],
          [0.62, -0.62],
        ].map(([x, y], index) => (
          <mesh key={index} position={[x, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.2, 0.26, 10]} />
            <meshBasicMaterial color="#2a7f97" transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
      <group position={[1.05, -0.25, 0.14]}>
        {missionBars.map((bar) => (
          <mesh key={bar.x} castShadow position={[bar.x, 0, 0]}>
            <boxGeometry args={[0.34, bar.height, 0.05]} />
            <meshStandardMaterial color={bar.color} flatShading />
          </mesh>
        ))}
        <mesh position={[0, -0.72, 0]}>
          <boxGeometry args={[4.1, 0.05, 0.05]} />
          <meshBasicMaterial color="#9ca9a2" />
        </mesh>
      </group>
    </group>
  );
}

function Crates() {
  return (
    <group>
      {[
        [-8.2, 0.42, 4.6, "#6f7d45"],
        [-7.1, 0.32, 5.1, "#d9d2b6"],
        [8.3, 0.46, 4.4, "#6f7d45"],
        [7.2, 0.34, 5, "#d9d2b6"],
      ].map(([x, y, z, color], index) => (
        <group key={index} position={[Number(x), Number(y), Number(z)]} rotation={[0, index * 0.3, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.72, 0.9]} />
            <meshStandardMaterial color={String(color)} flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.38, 0]}>
            <boxGeometry args={[1.24, 0.08, 0.94]} />
            <meshStandardMaterial color="#f1efe2" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CableReels() {
  return (
    <group>
      {[
        [-8.6, 0.45, -4.7],
        [8.6, 0.45, -4.7],
      ].map(([x, y, z], index) => (
        <group key={index} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.5, 12]} />
            <meshStandardMaterial color="#d9d2b6" flatShading />
          </mesh>
          {[-0.3, 0.3].map((offset) => (
            <mesh key={offset} castShadow position={[0, offset, 0]}>
              <cylinderGeometry args={[0.56, 0.56, 0.08, 12]} />
              <meshStandardMaterial color="#6f7d45" flatShading />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function WallShelves() {
  return (
    <group position={[-6.3, 0, -6.82]}>
      {[1.55, 2.45, 3.35].map((y, shelf) => (
        <group key={y}>
          <mesh castShadow receiveShadow position={[0, y, 0]}>
            <boxGeometry args={[2.9, 0.08, 0.46]} />
            <meshStandardMaterial color="#8f9f96" flatShading />
          </mesh>
          {[-0.9, 0.9].map((x) => (
            <mesh key={x} castShadow position={[x, y - 0.16, -0.16]}>
              <boxGeometry args={[0.06, 0.24, 0.3]} />
              <meshStandardMaterial color="#566a61" flatShading />
            </mesh>
          ))}
          {[-1.04, -0.56, 0.3, 0.82].map((x, index) => (
            <mesh key={x} castShadow position={[x, y + 0.16, 0]}>
              <boxGeometry args={[0.34, 0.24 + ((index + shelf) % 3) * 0.04, 0.28]} />
              <meshStandardMaterial
                color={["#d9d2b6", "#6f7d45", "#2a7f97", "#e46b24"][(index + shelf) % 4]}
                flatShading
              />
            </mesh>
          ))}
          {[-1.04, -0.56, 0.3, 0.82].map((x, index) => (
            <mesh key={`label-${x}`} position={[x, y + 0.22, 0.15]}>
              <boxGeometry args={[0.12, 0.04, 0.004]} />
              <meshBasicMaterial color={index % 2 === 0 ? "#f7f8f2" : "#e8b44b"} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function SafetyStation() {
  return (
    <group>
      <group position={[8.8, 0.72, -6.25]}>
        <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.92, 10]} />
          <meshStandardMaterial color="#c7352d" flatShading />
        </mesh>
        <mesh castShadow position={[-0.5, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.28, 8]} />
          <meshStandardMaterial color="#16211c" flatShading />
        </mesh>
      </group>
      <group position={[8.2, 1.4, -6.85]}>
        <mesh castShadow>
          <boxGeometry args={[0.56, 0.72, 0.2]} />
          <meshStandardMaterial color="#f7f8f2" flatShading />
        </mesh>
        <mesh position={[0, 0, 0.11]}>
          <boxGeometry args={[0.18, 0.18, 0.02]} />
          <meshBasicMaterial color="#2f9e5e" />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <boxGeometry args={[0.05, 0.12, 0.01]} />
          <meshBasicMaterial color="#f7f8f2" />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <boxGeometry args={[0.12, 0.05, 0.01]} />
          <meshBasicMaterial color="#f7f8f2" />
        </mesh>
      </group>
      <mesh castShadow position={[7.6, 3.15, -6.84]}>
        <boxGeometry args={[0.62, 0.46, 0.14]} />
        <meshStandardMaterial color="#f7f8f2" flatShading />
      </mesh>
      <mesh position={[7.6, 3.15, -6.75]}>
        <boxGeometry args={[0.12, 0.28, 0.02]} />
        <meshBasicMaterial color="#c7352d" />
      </mesh>
      <mesh position={[7.6, 3.15, -6.75]}>
        <boxGeometry args={[0.28, 0.12, 0.02]} />
        <meshBasicMaterial color="#c7352d" />
      </mesh>
      {[
        [-8.6, 5.4],
        [5.4, 5.4],
      ].map(([x, z], index) => (
        <group key={index} position={[x, 0, z]}>
          <mesh castShadow position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.08, 0.28, 0.58, 8]} />
            <meshStandardMaterial color="#e46b24" flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.05, 0]}>
            <boxGeometry args={[0.5, 0.08, 0.5]} />
            <meshStandardMaterial color="#e6a817" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function PartsCart() {
  return (
    <group position={[-8.05, 0, -0.8]} rotation={[0, 0.25, 0]}>
      {[1.0, 0.62, 0.24].map((y, shelf) => (
        <group key={y}>
          <mesh castShadow receiveShadow position={[0, y, 0]}>
            <boxGeometry args={[1.35, 0.08, 0.8]} />
            <meshStandardMaterial color="#8f9f96" flatShading />
          </mesh>
          {[-0.42, 0, 0.42].map((x, index) => (
            <mesh key={x} castShadow position={[x, y + 0.13, index === 1 ? 0.08 : -0.06]}>
              <boxGeometry args={[0.34, 0.18, 0.28]} />
              <meshStandardMaterial color={["#2a7f97", "#e46b24", "#6f7d45"][(index + shelf) % 3]} flatShading />
            </mesh>
          ))}
        </group>
      ))}
      {[
        [-0.52, 0.38],
        [0.52, 0.38],
        [-0.52, -0.3],
        [0.52, -0.3],
      ].map(([x, z], index) => (
        <mesh key={index} castShadow position={[x, 0.09, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.06, 8]} />
          <meshStandardMaterial color="#16211c" flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[0, 0.9, 0]}>
        <boxGeometry args={[0.06, 0.92, 0.06]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
    </group>
  );
}

function FloorMarkings() {
  return (
    <group position={[0, 0.03, 0]}>
      {[-6, -3, 0, 3, 6].map((x) => (
        <mesh key={x} position={[x, 0, 0.55]}>
          <boxGeometry args={[1.65, 0.018, 0.12]} />
          <meshStandardMaterial color="#e6a817" flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0, -0.1]}>
        <boxGeometry args={[16.2, 0.016, 0.08]} />
        <meshStandardMaterial color="#c9d3ca" flatShading />
      </mesh>
      <mesh position={[-7.4, 0, 3.15]} rotation={[0, 0.32, 0]}>
        <boxGeometry args={[2.4, 0.018, 0.1]} />
        <meshStandardMaterial color="#e6a817" flatShading />
      </mesh>
      <mesh position={[7.5, 0, 3.25]} rotation={[0, -0.28, 0]}>
        <boxGeometry args={[2.1, 0.018, 0.1]} />
        <meshStandardMaterial color="#e6a817" flatShading />
      </mesh>
      <mesh position={[0, -0.002, 4.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18.2, 1.8]} />
        <meshBasicMaterial color="#d8ded6" transparent opacity={0.18} />
      </mesh>
      {[-4.5, -1.5, 1.5, 4.5].map((x) => (
        <mesh key={`esd-${x}`} position={[x, 0.001, 4.3]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.4, 0.08]} />
          <meshBasicMaterial color="#7f968d" transparent opacity={0.35} />
        </mesh>
      ))}
      <group position={[3.2, 0, -4.3]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.62, 0.72, 24]} />
          <meshBasicMaterial color="#e6a817" transparent opacity={0.55} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
          <ringGeometry args={[0.22, 0.28, 4]} />
          <meshBasicMaterial color="#566a61" transparent opacity={0.45} />
        </mesh>
        {[-0.5, 0.5].map((x) => (
          <mesh key={x} position={[x, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.08, 0.8]} />
            <meshBasicMaterial color="#c9d3ca" transparent opacity={0.55} />
          </mesh>
        ))}
        {[-0.5, 0.5].map((z) => (
          <mesh key={z} position={[0, 0.001, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.8, 0.08]} />
            <meshBasicMaterial color="#c9d3ca" transparent opacity={0.55} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function CeilingPendants() {
  return (
    <group>
      {[-6, 0, 6].map((x, index) => (
        <group key={x} position={[x, 0, index === 1 ? 1.2 : -0.8]}>
          <mesh position={[0, 5.1, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 2.1, 6]} />
            <meshStandardMaterial color="#394b43" flatShading />
          </mesh>
          <mesh castShadow position={[0, 4.95, 0]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.3, 0.16, 0.18, 10, 1, true]} />
            <meshStandardMaterial color="#394b43" flatShading side={2} />
          </mesh>
          <mesh position={[0, 4.88, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.13, 10]} />
            <meshBasicMaterial color="#fff1c9" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ToolCabinet() {
  return (
    <group position={[8.8, 0, -2.2]}>
      <mesh castShadow position={[0, 0.92, 0]}>
        <boxGeometry args={[1.2, 1.84, 0.62]} />
        <meshStandardMaterial color="#566a61" flatShading />
      </mesh>
      {[0.45, 0.9, 1.35].map((y) => (
        <group key={y}>
          <mesh position={[0, y, 0.33]}>
            <boxGeometry args={[1.04, 0.34, 0.03]} />
            <meshStandardMaterial color="#8f9f96" flatShading />
          </mesh>
          <mesh position={[0, y, 0.36]}>
            <boxGeometry args={[0.3, 0.035, 0.04]} />
            <meshStandardMaterial color="#16211c" flatShading />
          </mesh>
        </group>
      ))}
      <mesh castShadow position={[0, 1.85, 0]}>
        <boxGeometry args={[1.3, 0.06, 0.72]} />
        <meshStandardMaterial color="#e46b24" flatShading />
      </mesh>
    </group>
  );
}

function PottedPlants() {
  return (
    <group>
      {[
        [-9.1, 0, 4.9],
        [9.2, 0, -3.2],
      ].map(([x, y, z], index) => (
        <group key={index} position={[x, y, z]}>
          <mesh castShadow position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.28, 0.22, 0.52, 8]} />
            <meshStandardMaterial color="#b08a5a" flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.74, 0]}>
            <sphereGeometry args={[0.34, 7, 5]} />
            <meshStandardMaterial color="#4f8f5c" flatShading />
          </mesh>
          <mesh castShadow position={[0.12, 0.92, 0.04]}>
            <sphereGeometry args={[0.2, 6, 4]} />
            <meshStandardMaterial color="#2f9e5e" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function LabRoom({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const pillars: [number, number][] = [
    [-9.6, -6.6],
    [9.6, -6.6],
    [-9.6, 6.6],
    [9.6, 6.6],
    [0, -6.6],
  ];

  return (
    <group>
      <CeramicFloor />
      <WindowWall position={[0, 0, -7]} rotation={[0, 0, 0]} width={20} />
      <WindowWall position={[-10, 0, 0]} rotation={[0, Math.PI / 2, 0]} width={14} />
      {pillars.map(([x, z], index) => (
        <mesh key={index} castShadow receiveShadow position={[x, 2.5, z]}>
          <boxGeometry args={[0.34, 5, 0.34]} />
          <meshStandardMaterial color="#9ca9a2" flatShading />
        </mesh>
      ))}
      <ProjectBoard />
      <Crates />
      <CableReels />
      <WallShelves />
      <SafetyStation />
      <PartsCart />
      <FloorMarkings />
      <CeilingPendants />
      <ToolCabinet />
      <group position={[2.8, 0, -1.0]} rotation={[0, -0.45, 0]}>
        <mesh castShadow position={[0, 1.05, 0]}>
          <boxGeometry args={[1.4, 0.9, 0.05]} />
          <meshStandardMaterial color="#f7f8f2" flatShading />
        </mesh>
        <mesh castShadow position={[0, 0.48, 0]}>
          <boxGeometry args={[1.2, 0.04, 0.22]} />
          <meshStandardMaterial color="#8f9f96" flatShading />
        </mesh>
        {[-0.45, 0.45].map((x) => (
          <mesh key={x} castShadow position={[x, 0.24, 0]}>
            <boxGeometry args={[0.05, 0.48, 0.05]} />
            <meshStandardMaterial color="#566a61" flatShading />
          </mesh>
        ))}
        {[-0.25, -0.05, 0.18].map((x, index) => (
          <mesh key={x} position={[x, 0.52, 0.08]} rotation={[0, 0, index === 1 ? 0.12 : -0.08]}>
            <cylinderGeometry args={[0.016, 0.016, 0.14, 6]} />
            <meshStandardMaterial color={["#16211c", "#2a7f97", "#e46b24"][index]} flatShading />
          </mesh>
        ))}
        <mesh position={[-0.28, 1.18, 0.035]} rotation={[0, 0, 0.08]}>
          <boxGeometry args={[0.45, 0.06, 0.01]} />
          <meshBasicMaterial color="#2f9e5e" />
        </mesh>
        <mesh position={[0.25, 0.98, 0.035]} rotation={[0, 0, -0.12]}>
          <boxGeometry args={[0.35, 0.06, 0.01]} />
          <meshBasicMaterial color="#e46b24" />
        </mesh>
      </group>
      <LabLife paused={paused} reducedMotion={reducedMotion} />
      <PottedPlants />
    </group>
  );
}
