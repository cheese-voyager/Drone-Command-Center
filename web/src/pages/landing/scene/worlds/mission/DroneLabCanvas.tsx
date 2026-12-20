/* mission ground uses solid low-poly materials */
import { MissionGroundDetails } from "./MissionGroundDetails";

const BED_POSITIONS: [number, number][] = [
  [-10.5, -8],
  [-10.5, -3],
  [-10.5, 3],
  [-10.5, 9],
  [10.5, -8],
  [10.5, -3],
  [10.5, 3],
  [10.5, 9],
];

const TABLES: [number, number][] = [
  [-2.2, -1.6],
  [0, -1.6],
  [2.2, -1.6],
];

const LEGS: [number, number][] = [
  [-1, -0.5],
  [1, -0.5],
  [-1, 0.5],
  [1, 0.5],
];

const PLANT_ROWS = [-1.2, -0.4, 0.4, 1.2] as const;
const PLANT_COLUMNS = [-1.4, -0.7, 0, 0.7, 1.4] as const;
const SOIL_PATCHES: readonly [number, number, number, number, number, string, number][] = [
  [-8.4, 5.8, 1.6, 1.1, 0.12, "#7b684a", 0.12],
  [8.8, -6.6, 1.8, 1.2, -0.18, "#6f8451", 0.1],
  [-3.2, 7.4, 2.2, 0.9, 0.08, "#85704f", 0.1],
  [4.6, 5.4, 1.4, 0.8, -0.24, "#748658", 0.09],
  [-13.6, -2.2, 1.2, 1.8, 0.2, "#6e7f50", 0.08],
  [13.2, 2.8, 1.3, 1.6, -0.14, "#80694a", 0.08],
];
const PEBBLES: readonly [number, number, number, number][] = [
  [-14.8, -8.8, 0.16, 0.1],
  [-14.2, -6.1, 0.12, 0.08],
  [14.6, 8.4, 0.14, 0.09],
  [13.9, 6.2, 0.11, 0.07],
  [-7.8, 8.6, 0.13, 0.08],
  [7.4, -8.2, 0.15, 0.09],
];

function MissionBoard() {
  return (
    <group position={[3.8, -0.08, -3.9]} rotation={[0, -0.32, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.85, 0]}>
        <boxGeometry args={[1.8, 1.2, 0.08]} />
        <meshStandardMaterial color="#dce5d9" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.18, 0]}>
        <boxGeometry args={[0.18, 0.36, 0.12]} />
        <meshStandardMaterial color="#5f7268" flatShading />
      </mesh>
      <mesh position={[0, 1.06, 0.045]}>
        <boxGeometry args={[1.45, 0.16, 0.01]} />
        <meshBasicMaterial color="#2f9e5e" />
      </mesh>
      <mesh position={[-0.36, 0.76, 0.045]}>
        <boxGeometry args={[0.62, 0.28, 0.01]} />
        <meshBasicMaterial color="#c9dba8" />
      </mesh>
      <mesh position={[0.45, 0.74, 0.045]}>
        <boxGeometry args={[0.48, 0.34, 0.01]} />
        <meshBasicMaterial color="#d7e8dc" />
      </mesh>
      {[-0.2, -0.36, -0.52].map((y, index) => (
        <mesh key={y} position={[-0.18 + index * 0.02, y, 0.045]}>
          <boxGeometry args={[1.1 - index * 0.18, 0.05, 0.01]} />
          <meshBasicMaterial color={index === 1 ? "#f26a1b" : "#3f6f93"} />
        </mesh>
      ))}
    </group>
  );
}

function Field() {
  return (
    <group>
      <mesh position={[0, -0.48, 0]} receiveShadow>
        <boxGeometry args={[42, 0.5, 36]} />
        <meshStandardMaterial color="#dbe9dc" flatShading roughness={0.98} />
      </mesh>
      <mesh position={[0, -0.74, 0]} receiveShadow>
        <boxGeometry args={[42.4, 0.12, 36.4]} />
        <meshStandardMaterial color="#c6d7c8" roughness={1} />
      </mesh>
      <mesh position={[0, -0.81, 0]} receiveShadow>
        <boxGeometry args={[44, 0.08, 38]} />
        <meshStandardMaterial color="#8a9890" roughness={0.96} />
      </mesh>
      {([
        [-14, -9, 2.4, "#b9d7bd"],
        [-7, -11, 2.1, "#c3dcc5"],
        [7, -10, 2.3, "#b2d0b5"],
        [14, -8, 2.2, "#bfd8c1"],
        [-14, 10, 2.1, "#b7d4bb"],
        [13, 10, 2.4, "#c3dcc5"],
        [-4, 8, 1.8, "#b9d7bd"],
        [4, 8, 1.7, "#b2d0b5"],
        [-16, 0, 1.6, "#bdd8c0"],
        [16, 0, 1.6, "#bdd8c0"],
        [0, -12, 2.6, "#b7d3bb"],
        [0, 12, 2.5, "#b7d3bb"],
      ] as const).map(([x, z, radius, color], index) => (
        <mesh
          key={`ground-patch-${index}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[x, -0.228, z]}
          scale={[radius, radius * 0.72, 1]}
        >
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial color={color} transparent opacity={0.28} depthWrite={false} />
        </mesh>
      ))}
      {([
        [-12.5, -7.5, 6.8, 4.6, 0.08, "#b8ccb8", 0.22],
        [11.8, -8.2, 7.4, 4.2, -0.12, "#c3d3c2", 0.2],
        [-10.8, 7.6, 7.2, 4.8, 0.14, "#bccfbc", 0.18],
        [12.2, 8.4, 6.2, 4.4, -0.06, "#c6d5c4", 0.18],
        [-1.2, 10.6, 8.4, 3.2, 0.03, "#d1ddc8", 0.14],
        [0.8, -10.4, 9.2, 3.4, -0.04, "#cad8c5", 0.14],
      ] as const).map(([x, z, w, d, rotation, color, opacity], index) => (
        <mesh
          key={`soil-patch-${index}`}
          rotation={[-Math.PI / 2, 0, rotation]}
          position={[x, -0.227, z]}
          receiveShadow
        >
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial color={color} transparent opacity={opacity} roughness={1} depthWrite={false} />
        </mesh>
      ))}
      {SOIL_PATCHES.map(([x, z, w, d, rotation, color, opacity], index) => (
        <mesh
          key={`soil-warm-${index}`}
          rotation={[-Math.PI / 2, 0, rotation]}
          position={[x, -0.226, z]}
          receiveShadow
        >
          <planeGeometry args={[w * 0.82, d * 0.82]} />
          <meshStandardMaterial color={color} transparent opacity={opacity * 0.55} roughness={1} depthWrite={false} />
        </mesh>
      ))}
      {PEBBLES.map(([x, z], index) => (
        <mesh key={`pebble-${index}`} rotation={[-Math.PI / 2, 0, index * 0.7]} position={[x, -0.224, z]} receiveShadow>
          <circleGeometry args={[0.08, 6]} />
          <meshStandardMaterial color="#a8b0a4" transparent opacity={0.16} roughness={1} />
        </mesh>
      ))}
      {BED_POSITIONS.map(([x, z], bedIndex) => (
        <group key={`bed-${bedIndex}`} position={[x, -0.2, z]}>
          <mesh receiveShadow>
            <boxGeometry args={[4.2, 0.14, 3.8]} />
            <meshStandardMaterial color={bedIndex % 2 === 0 ? "#83ad66" : "#91b972"} roughness={0.92} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.076, 0]} receiveShadow>
            <planeGeometry args={[3.92, 3.52]} />
            <meshStandardMaterial
              color="#5fb4c1"
              transparent
              opacity={0.24}
              roughness={0.18}
              metalness={0.06}
              depthWrite={false}
            />
          </mesh>
          <mesh castShadow position={[2.06, 0.16, -1.75]} rotation={[0, bedIndex % 2 === 0 ? 0.08 : -0.06, 0]}>
            <boxGeometry args={[0.05, 0.22, 0.05]} />
            <meshStandardMaterial color="#8b6a47" flatShading />
          </mesh>
          <mesh castShadow position={[2.14, 0.2, -1.75]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.06, 0.18, 0.015]} />
            <meshStandardMaterial color={bedIndex % 3 === 0 ? "#f26a1b" : "#2f9e5e"} flatShading />
          </mesh>
          {PLANT_ROWS.map((row, rowIndex) =>
            PLANT_COLUMNS.map((column, columnIndex) => {
              const stemHeight = 0.2 + ((rowIndex + columnIndex + bedIndex) % 3) * 0.04;
              const leafScale = 0.095 + ((rowIndex * 2 + columnIndex + bedIndex) % 4) * 0.012;
              const lean = (((rowIndex + columnIndex + bedIndex) % 5) - 2) * 0.08;
              const leafColor = (columnIndex + bedIndex) % 2 === 0 ? "#4c9f5d" : "#69b66a";
              return (
                <group
                  key={`plant-${rowIndex}-${columnIndex}`}
                  position={[column, 0.18, row]}
                  rotation={[lean * 0.4, ((rowIndex + columnIndex + bedIndex) % 4) * 0.34, lean]}
                >
                  <mesh castShadow position={[0, stemHeight / 2, 0]}>
                    <cylinderGeometry args={[0.022, 0.038, stemHeight, 5]} />
                    <meshStandardMaterial color="#6e8f4c" flatShading />
                  </mesh>
                  <mesh castShadow position={[0.03, stemHeight + 0.02, 0]}>
                    <sphereGeometry args={[leafScale, 6, 5]} />
                    <meshStandardMaterial color={leafColor} flatShading />
                  </mesh>
                </group>
              );
            }),
          )}
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={`canal-${side}`} position={[side * 15.5, -0.18, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[1.3, 34]} />
            <meshStandardMaterial color="#59b4c6" roughness={0.2} metalness={0.08} />
          </mesh>
          {[-12, -6, 0, 6, 12].map((z) => (
            <mesh key={`bank-${z}`} position={[0, 0.08, z]} rotation={[0, 0, Math.PI / 2]}>
              <boxGeometry args={[0.16, 1.7, 0.12]} />
              <meshStandardMaterial color="#9aba7d" roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
      {[-18.5, 18.5].map((x) =>
        [-12, -6, 0, 6, 12].map((z, index) => (
          <group key={`tree-${x}-${z}`} position={[x, -0.2, z]}>
            <mesh castShadow position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.1, 0.14, 1.1, 6]} />
              <meshStandardMaterial color="#8c704a" flatShading />
            </mesh>
            <mesh castShadow position={[0, 1.45, 0]}>
              <coneGeometry args={[0.78, 1.6, 6]} />
              <meshStandardMaterial color={index % 2 === 0 ? "#328854" : "#4b9b5b"} flatShading />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}

function LabGreenhouse() {
  return (
    <group position={[0, -0.08, -1.8]}>
      <mesh castShadow receiveShadow position={[0, 0.08, 0]}>
        <boxGeometry args={[8.4, 0.18, 5.8]} />
        <meshStandardMaterial color="#b8c7b0" roughness={0.95} />
      </mesh>
      {[-3.65, -2.45, -1.25, 0, 1.25, 2.45, 3.65].map((x) => (
        <mesh key={`frame-x-${x}`} castShadow position={[x, 1.5, -0.1]}>
          <boxGeometry args={[0.1, 2.9, 4.9]} />
          <meshStandardMaterial color="#6f7f75" roughness={0.72} />
        </mesh>
      ))}
      {[-2.45, 2.25].map((z) => (
        <mesh key={`frame-z-${z}`} castShadow position={[0, 1.5, z]}>
          <boxGeometry args={[7.4, 2.9, 0.1]} />
          <meshStandardMaterial color="#6f7f75" roughness={0.72} />
        </mesh>
      ))}
      {[-3.65, 3.65].map((x) => (
        <mesh key={`wall-x-${x}`} castShadow position={[x, 0.48, -0.1]}>
          <boxGeometry args={[0.14, 0.86, 4.9]} />
          <meshStandardMaterial color="#9bb0a4" flatShading />
        </mesh>
      ))}
      {[-2.45, 2.25].map((z) => (
        <mesh key={`wall-z-${z}`} castShadow position={[0, 0.48, z]}>
          <boxGeometry args={[7.4, 0.86, 0.14]} />
          <meshStandardMaterial color="#9bb0a4" flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[0, 0.85, 2.36]}>
        <boxGeometry args={[1.2, 1.5, 0.12]} />
        <meshStandardMaterial color="#4f765f" />
      </mesh>
      <mesh position={[0, 0.85, 2.44]}>
        <boxGeometry args={[0.76, 1.12, 0.04]} />
        <meshStandardMaterial color="#b8d4bf" transparent opacity={0.55} />
      </mesh>
      <mesh castShadow position={[0, 3.02, -0.1]}>
        <boxGeometry args={[7.8, 0.16, 5.2]} />
        <meshStandardMaterial color="#5f6f64" flatShading roughness={0.82} />
      </mesh>
      {[-3.5, 3.5].map((x) => (
        <mesh key={`sign-${x}`} position={[x, 2.05, 2.4]}>
          <boxGeometry args={[0.36, 0.32, 0.06]} />
          <meshStandardMaterial color="#e46b24" />
        </mesh>
      ))}
      <group position={[4.55, 0.18, 1.85]} rotation={[0, -0.35, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.24, 0]}>
          <boxGeometry args={[0.72, 0.08, 0.42]} />
          <meshStandardMaterial color="#cfd8cc" flatShading />
        </mesh>
        {[
          [-0.28, -0.15],
          [0.28, -0.15],
          [-0.28, 0.15],
          [0.28, 0.15],
        ].map(([x, z]) => (
          <mesh key={`tray-leg-${x}-${z}`} castShadow position={[x, 0.12, z]}>
            <boxGeometry args={[0.05, 0.24, 0.05]} />
            <meshStandardMaterial color="#6f7f75" flatShading />
          </mesh>
        ))}
        {[-0.2, 0, 0.2].map((x, index) => (
          <group key={`tray-seed-${index}`} position={[x, 0.32, index === 1 ? 0.04 : -0.04]}>
            <mesh castShadow position={[0, 0.04, 0]}>
              <boxGeometry args={[0.14, 0.08, 0.12]} />
              <meshStandardMaterial color="#8a6a45" flatShading />
            </mesh>
            <mesh castShadow position={[0, 0.1, 0]}>
              <sphereGeometry args={[0.035, 5, 4]} />
              <meshStandardMaterial color={index % 2 === 0 ? "#45a568" : "#69b66a"} flatShading />
            </mesh>
          </group>
        ))}
      </group>
      <group position={[-4.35, 0.18, 1.95]}>
        <mesh castShadow position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.16, 0.2, 0.34, 8]} />
          <meshStandardMaterial color="#3f6f93" flatShading />
        </mesh>
        <mesh castShadow position={[0.17, 0.28, 0]} rotation={[0, 0, -0.55]}>
          <boxGeometry args={[0.2, 0.04, 0.04]} />
          <meshStandardMaterial color="#3f6f93" flatShading />
        </mesh>
        <mesh castShadow position={[0.45, 0.05, -0.08]} rotation={[0, 0.32, Math.PI / 2]}>
          <torusGeometry args={[0.12, 0.025, 8, 16, Math.PI * 1.6]} />
          <meshStandardMaterial color="#6e8f4c" flatShading />
        </mesh>
      </group>
    </group>
  );
}

function LabTable({ position }: { position: [number, number] }) {
  return (
    <group position={[position[0], -0.08, position[1]]}>
      <mesh castShadow receiveShadow position={[0, 0.78, 0]}>
        <boxGeometry args={[1.7, 0.12, 1.05]} />
        <meshStandardMaterial color="#d7dfd2" />
      </mesh>
      {LEGS.map(([x, z]) => (
        <mesh key={`${x}-${z}`} castShadow position={[x * 0.7, 0.38, z * 0.7]}>
          <boxGeometry args={[0.1, 0.76, 0.1]} />
          <meshStandardMaterial color="#5f7268" />
        </mesh>
      ))}
      {[-0.45, 0, 0.45].map((x, index) => (
        <mesh key={`tray-${index}`} castShadow position={[x, 0.91, 0]}>
          <boxGeometry args={[0.3, 0.12, 0.58]} />
          <meshStandardMaterial color={index === 1 ? "#73a85d" : "#9fba6f"} />
        </mesh>
      ))}
    </group>
  );
}

function ArrivalPath() {
  const stones: [number, number][] = [
    [-5.2, 1.7],
    [-4.3, 1.5],
    [-3.4, 1.25],
    [-2.5, 1.05],
    [-1.6, 0.9],
    [-0.7, 0.8],
  ];

  return (
    <group>
      <mesh receiveShadow position={[-4.6, -0.17, 1.75]} rotation={[0, -0.12, 0]}>
        <boxGeometry args={[1.9, 0.1, 1.15]} />
        <meshStandardMaterial color="#aebcaa" flatShading />
      </mesh>
      {stones.map(([x, z], index) => (
        <mesh
          key={`step-${index}`}
          castShadow
          receiveShadow
          position={[x, -0.13, z]}
          rotation={[0, index * 0.24, 0]}
          scale={[0.36, 1, 0.26]}
        >
          <cylinderGeometry args={[1, 1, 0.08, 6]} />
          <meshStandardMaterial color="#cdd6c9" flatShading roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function SupplyZone() {
  return (
    <group position={[5.1, -0.12, 1.4]} rotation={[0, -0.25, 0]}>
      <mesh receiveShadow position={[0, 0.03, 0]}>
        <boxGeometry args={[2.2, 0.08, 1.4]} />
        <meshStandardMaterial color="#9fb2a3" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.42, 0]}>
        <boxGeometry args={[1.1, 0.08, 0.72]} />
        <meshStandardMaterial color="#cdd6c9" flatShading />
      </mesh>
      {[-0.42, 0.42].map((offset) => (
        <mesh key={offset} castShadow position={[offset, 0.2, 0]}>
          <boxGeometry args={[0.07, 0.4, 0.07]} />
          <meshStandardMaterial color="#7a5a3a" flatShading />
        </mesh>
      ))}
      {[0.6, 0.96].map((height) => (
        <mesh key={height} castShadow position={[0.35, height, 0]}>
          <boxGeometry args={[0.72, 0.06, 0.56]} />
          <meshStandardMaterial color="#c2ccbc" flatShading />
        </mesh>
      ))}
      {[-0.28, 0.12, 0.4].map((offset, index) => (
        <mesh key={`soil-${index}`} castShadow position={[offset, 0.55, index % 2 === 0 ? -0.08 : 0.1]}>
          <boxGeometry args={[0.28, 0.22, 0.3]} />
          <meshStandardMaterial color={index === 1 ? "#a9915d" : "#b8a16b"} flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[-0.5, 0.62, 0.18]}>
        <cylinderGeometry args={[0.14, 0.16, 0.28, 8]} />
        <meshStandardMaterial color="#3f6f93" flatShading />
      </mesh>
      <mesh castShadow position={[-0.28, 0.7, 0.18]} rotation={[0, 0, -0.7]}>
        <boxGeometry args={[0.32, 0.05, 0.05]} />
        <meshStandardMaterial color="#3f6f93" flatShading />
      </mesh>
      <mesh castShadow position={[0.82, 0.3, -0.35]}>
        <boxGeometry args={[0.55, 0.52, 0.5]} />
        <meshStandardMaterial color="#2f7d4b" flatShading />
      </mesh>
      <mesh position={[0.82, 0.5, -0.09]}>
        <boxGeometry args={[0.36, 0.06, 0.02]} />
        <meshBasicMaterial color="#e8efe5" />
      </mesh>
      <mesh castShadow position={[0.1, 0.22, -0.48]}>
        <cylinderGeometry args={[0.2, 0.22, 0.35, 8]} />
        <meshStandardMaterial color="#7a5a3a" flatShading />
      </mesh>
      <mesh castShadow position={[0.1, 0.42, -0.48]}>
        <cylinderGeometry args={[0.22, 0.2, 0.06, 8]} />
        <meshStandardMaterial color="#7f9a5d" flatShading />
      </mesh>
      <group position={[-0.92, 0.07, -0.34]} rotation={[0, 0.42, 0]}>
        <mesh castShadow position={[0, 0.1, 0]}>
          <boxGeometry args={[0.34, 0.2, 0.24]} />
          <meshStandardMaterial color="#b8a16b" flatShading />
        </mesh>
        <mesh castShadow position={[0, 0.22, -0.02]}>
          <boxGeometry args={[0.36, 0.04, 0.26]} />
          <meshStandardMaterial color="#7a5a3a" flatShading />
        </mesh>
      </group>
      <mesh castShadow position={[0.95, 0.06, 0.38]} rotation={[0.15, 0.3, 1.45]}>
        <cylinderGeometry args={[0.018, 0.018, 0.72, 6]} />
        <meshStandardMaterial color="#7a5a3a" flatShading />
      </mesh>
      <mesh castShadow position={[1.16, 0.045, 0.44]} rotation={[1.1, 0.45, 0]}>
        <boxGeometry args={[0.08, 0.03, 0.22]} />
        <meshStandardMaterial color="#6f7f75" flatShading />
      </mesh>
    </group>
  );
}

function IrrigationDetails() {
  const stakes: [number, number][] = [
    [-8.1, -6.2],
    [8.1, -6.2],
    [-8.1, 6.2],
    [8.1, 6.2],
  ];

  return (
    <group>
      {stakes.map(([x, z], index) => (
        <group key={`irrigation-${index}`} position={[x, -0.16, z]}>
          <mesh castShadow position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.03, 0.04, 0.56, 6]} />
            <meshStandardMaterial color="#edf2df" flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.6, 0]}>
            <boxGeometry args={[0.18, 0.1, 0.06]} />
            <meshStandardMaterial color={index % 2 === 0 ? "#f26a1b" : "#2f9e5e"} flatShading />
          </mesh>
        </group>
      ))}
      {[
        [-8.8, -6.2, -0.22, "#2f9e5e"],
        [8.8, 6.2, 0.18, "#e46b24"],
        [-8.8, 2.8, -0.12, "#4c86b8"],
      ].map(([x, z, rotation, color], index) => {
        const rot = Number(rotation);
        return (
          <group key={`soil-probe-${index}`} position={[Number(x), -0.18, Number(z)]} rotation={[0, rot, 0]}>
            <mesh castShadow position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.022, 0.028, 0.44, 6]} />
              <meshStandardMaterial color="#dfe7da" flatShading />
            </mesh>
            <mesh castShadow position={[0, 0.46, 0]}>
              <boxGeometry args={[0.12, 0.08, 0.04]} />
              <meshStandardMaterial color={String(color)} flatShading />
            </mesh>
            <mesh position={[0.08, 0.03, index === 1 ? -0.34 : 0.26]} rotation={[-Math.PI / 2, 0, rot * 0.4]}>
              <planeGeometry args={[0.03, index === 1 ? 0.72 : 0.54]} />
              <meshBasicMaterial color="#5f6f63" transparent opacity={0.45} />
            </mesh>
          </group>
        );
      })}
      <group position={[14.8, -0.14, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.18, 0]}>
          <boxGeometry args={[0.5, 0.36, 0.4]} />
          <meshStandardMaterial color="#e7efe7" flatShading />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <boxGeometry args={[0.36, 0.04, 0.06]} />
          <meshBasicMaterial color="#4c86b8" />
        </mesh>
        <mesh castShadow position={[-0.38, 0.08, 0.18]}>
          <boxGeometry args={[0.22, 0.16, 0.14]} />
          <meshStandardMaterial color="#7d9185" flatShading />
        </mesh>
      </group>
    </group>
  );
}

export function MissionLab() {
  return (
    <group>
      <Field />
      <MissionGroundDetails />
      <LabGreenhouse />
      <MissionBoard />
      <ArrivalPath />
      <SupplyZone />
      <IrrigationDetails />
      {TABLES.map((position) => (
        <LabTable key={`${position[0]}-${position[1]}`} position={position} />
      ))}
      {[-4.5, 4.5].map((x, index) => (
        <group key={`crate-${index}`} position={[x, -0.1, -1.4]}>
          <mesh castShadow>
            <boxGeometry args={[0.65, 0.5, 0.6]} />
            <meshStandardMaterial color={index === 0 ? "#2f9e5e" : "#e46b24"} flatShading />
          </mesh>
          <mesh position={[0, 0.08, 0.31]}>
            <boxGeometry args={[0.32, 0.08, 0.03]} />
            <meshBasicMaterial color="#f7faf7" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
