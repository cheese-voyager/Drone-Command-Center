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

function MissionBoard() {
  return (
    <group position={[3.8, -0.08, -3.9]} rotation={[0, -0.32, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.85, 0]}>
        <boxGeometry args={[1.8, 1.2, 0.08]} />
        <meshStandardMaterial color="#f7faf7" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.18, 0]}>
        <boxGeometry args={[0.18, 0.36, 0.12]} />
        <meshStandardMaterial color="#7f9a8d" flatShading />
      </mesh>
      <mesh position={[0, 1.06, 0.045]}>
        <boxGeometry args={[1.45, 0.16, 0.01]} />
        <meshBasicMaterial color="#2f9e5e" />
      </mesh>
      <mesh position={[-0.36, 0.76, 0.045]}>
        <boxGeometry args={[0.62, 0.28, 0.01]} />
        <meshBasicMaterial color="#dcebbd" />
      </mesh>
      <mesh position={[0.45, 0.74, 0.045]}>
        <boxGeometry args={[0.48, 0.34, 0.01]} />
        <meshBasicMaterial color="#e6f3ea" />
      </mesh>
      {[-0.2, -0.36, -0.52].map((y, index) => (
        <mesh key={y} position={[-0.18 + index * 0.02, y, 0.045]}>
          <boxGeometry args={[1.1 - index * 0.18, 0.05, 0.01]} />
          <meshBasicMaterial color={index === 1 ? "#f26a1b" : "#4c86b8"} />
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
        <meshStandardMaterial color="#dbe9dc" flatShading roughness={1} />
      </mesh>
      {BED_POSITIONS.map(([x, z], bedIndex) => (
        <group key={`bed-${bedIndex}`} position={[x, -0.2, z]}>
          <mesh receiveShadow>
            <boxGeometry args={[4.2, 0.14, 3.8]} />
            <meshStandardMaterial color={bedIndex % 2 === 0 ? "#83ad66" : "#91b972"} roughness={0.92} />
          </mesh>
          {[-1.2, -0.4, 0.4, 1.2].map((row, rowIndex) =>
            [-1.4, -0.7, 0, 0.7, 1.4].map((column, columnIndex) => (
              <group
                key={`plant-${rowIndex}-${columnIndex}`}
                position={[column, 0.18, row]}
                rotation={[0, ((rowIndex + columnIndex) % 3) * 0.3, 0]}
              >
                <mesh castShadow position={[0, 0.12, 0]}>
                  <cylinderGeometry args={[0.025, 0.04, 0.24, 5]} />
                  <meshStandardMaterial color="#6e8f4c" flatShading />
                </mesh>
                <mesh castShadow position={[0.04, 0.27, 0]}>
                  <sphereGeometry args={[0.12, 6, 5]} />
                  <meshStandardMaterial color={columnIndex % 2 === 0 ? "#4c9f5d" : "#69b66a"} flatShading />
                </mesh>
              </group>
            )),
          )}
        </group>
      ))}
      {[-6.2, 0, 6.2].map((x) => (
        <group key={`path-${x}`} position={[x, -0.16, 0]}>
          <mesh receiveShadow>
            <boxGeometry args={[2.2, 0.06, 28]} />
            <meshStandardMaterial color="#d5ddc6" roughness={1} />
          </mesh>
          {[-10, -4, 2, 8].map((z) => (
            <mesh key={`path-mark-${x}-${z}`} position={[0, 0.035, z]}>
              <boxGeometry args={[0.12, 0.01, 1.2]} />
              <meshBasicMaterial color="#f1efe2" />
            </mesh>
          ))}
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
        <meshStandardMaterial color="#d5ddc6" roughness={1} />
      </mesh>
      {[-3.65, -2.45, -1.25, 0, 1.25, 2.45, 3.65].map((x) => (
        <mesh key={`frame-x-${x}`} castShadow position={[x, 1.5, -0.1]}>
          <boxGeometry args={[0.09, 2.9, 4.9]} />
          <meshStandardMaterial color="#edf2df" roughness={0.7} />
        </mesh>
      ))}
      {[-2.45, 2.25].map((z) => (
        <mesh key={`frame-z-${z}`} castShadow position={[0, 1.5, z]}>
          <boxGeometry args={[7.4, 2.9, 0.09]} />
          <meshStandardMaterial color="#edf2df" roughness={0.7} />
        </mesh>
      ))}
      {[-3.65, 3.65].map((x) => (
        <mesh key={`wall-x-${x}`} castShadow position={[x, 0.48, -0.1]}>
          <boxGeometry args={[0.12, 0.86, 4.9]} />
          <meshStandardMaterial color="#eef2e3" flatShading />
        </mesh>
      ))}
      {[-2.45, 2.25].map((z) => (
        <mesh key={`wall-z-${z}`} castShadow position={[0, 0.48, z]}>
          <boxGeometry args={[7.4, 0.86, 0.12]} />
          <meshStandardMaterial color="#eef2e3" flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[0, 0.85, 2.36]}>
        <boxGeometry args={[1.2, 1.5, 0.12]} />
        <meshStandardMaterial color="#638e79" />
      </mesh>
      <mesh position={[0, 0.85, 2.44]}>
        <boxGeometry args={[0.76, 1.12, 0.04]} />
        <meshStandardMaterial color="#d6e8d9" transparent opacity={0.65} />
      </mesh>
      {[-3.5, 3.5].map((x) => (
        <mesh key={`sign-${x}`} position={[x, 2.05, 2.4]}>
          <boxGeometry args={[0.36, 0.32, 0.06]} />
          <meshStandardMaterial color="#e46b24" />
        </mesh>
      ))}
    </group>
  );
}

function LabTable({ position }: { position: [number, number] }) {
  return (
    <group position={[position[0], -0.08, position[1]]}>
      <mesh castShadow receiveShadow position={[0, 0.78, 0]}>
        <boxGeometry args={[1.7, 0.12, 1.05]} />
        <meshStandardMaterial color="#f7f9f6" />
      </mesh>
      {LEGS.map(([x, z]) => (
        <mesh key={`${x}-${z}`} castShadow position={[x * 0.7, 0.38, z * 0.7]}>
          <boxGeometry args={[0.1, 0.76, 0.1]} />
          <meshStandardMaterial color="#7f9a8d" />
        </mesh>
      ))}
      {[-0.45, 0, 0.45].map((x, index) => (
        <mesh key={`tray-${index}`} castShadow position={[x, 0.91, 0]}>
          <boxGeometry args={[0.3, 0.12, 0.58]} />
          <meshStandardMaterial color={index === 1 ? "#83b76b" : "#b9d38b"} />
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
        <meshStandardMaterial color="#d5ddc6" flatShading />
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
          <meshStandardMaterial color="#e7efe7" flatShading roughness={1} />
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
        <meshStandardMaterial color="#cddfd0" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.42, 0]}>
        <boxGeometry args={[1.1, 0.08, 0.72]} />
        <meshStandardMaterial color="#e7efe7" flatShading />
      </mesh>
      {[-0.42, 0.42].map((offset) => (
        <mesh key={offset} castShadow position={[offset, 0.2, 0]}>
          <boxGeometry args={[0.07, 0.4, 0.07]} />
          <meshStandardMaterial color="#8a6a45" flatShading />
        </mesh>
      ))}
      {[0.6, 0.96].map((height) => (
        <mesh key={height} castShadow position={[0.35, height, 0]}>
          <boxGeometry args={[0.72, 0.06, 0.56]} />
          <meshStandardMaterial color="#edf2df" flatShading />
        </mesh>
      ))}
      {[-0.28, 0.12, 0.4].map((offset, index) => (
        <mesh key={`soil-${index}`} castShadow position={[offset, 0.55, index % 2 === 0 ? -0.08 : 0.1]}>
          <boxGeometry args={[0.28, 0.22, 0.3]} />
          <meshStandardMaterial color={index === 1 ? "#b7a16d" : "#c9b27c"} flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[-0.5, 0.62, 0.18]}>
        <cylinderGeometry args={[0.14, 0.16, 0.28, 8]} />
        <meshStandardMaterial color="#4c86b8" flatShading />
      </mesh>
      <mesh castShadow position={[-0.28, 0.7, 0.18]} rotation={[0, 0, -0.7]}>
        <boxGeometry args={[0.32, 0.05, 0.05]} />
        <meshStandardMaterial color="#4c86b8" flatShading />
      </mesh>
      <mesh castShadow position={[0.82, 0.3, -0.35]}>
        <boxGeometry args={[0.55, 0.52, 0.5]} />
        <meshStandardMaterial color="#2f9e5e" flatShading />
      </mesh>
      <mesh position={[0.82, 0.5, -0.09]}>
        <boxGeometry args={[0.36, 0.06, 0.02]} />
        <meshBasicMaterial color="#f7faf7" />
      </mesh>
      <mesh castShadow position={[0.1, 0.22, -0.48]}>
        <cylinderGeometry args={[0.2, 0.22, 0.35, 8]} />
        <meshStandardMaterial color="#8a6a45" flatShading />
      </mesh>
      <mesh castShadow position={[0.1, 0.42, -0.48]}>
        <cylinderGeometry args={[0.22, 0.2, 0.06, 8]} />
        <meshStandardMaterial color="#9aba7d" flatShading />
      </mesh>
    </group>
  );
}

function MissionDropZone() {
  return (
    <group position={[0, -0.12, 6.2]}>
      <mesh receiveShadow position={[0, 0.02, 0]}>
        <cylinderGeometry args={[2.2, 2.2, 0.06, 24]} />
        <meshStandardMaterial color="#d5ddc6" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <ringGeometry args={[1.55, 1.72, 32]} />
        <meshBasicMaterial color="#f26a1b" transparent opacity={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.062, 0]}>
        <ringGeometry args={[0.55, 0.68, 24]} />
        <meshBasicMaterial color="#2f9e5e" transparent opacity={0.75} />
      </mesh>
      {[-1.15, 1.15].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.061, 0]}>
          <planeGeometry args={[0.12, 1.8]} />
          <meshBasicMaterial color="#f7faf7" transparent opacity={0.75} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.061, 1.15]}>
        <planeGeometry args={[1.8, 0.12]} />
        <meshBasicMaterial color="#f7faf7" transparent opacity={0.75} />
      </mesh>
      {[
        [-1.5, 0.45, -1.1],
        [1.4, 0.4, -0.8],
        [-1.1, 0.42, 1.25],
        [1.2, 0.46, 1.15],
      ].map(([x, y, z], index) => (
        <mesh key={`marker-${index}`} castShadow position={[x, y, z]}>
          <cylinderGeometry args={[0.05, 0.06, 0.9, 6]} />
          <meshStandardMaterial color={index % 2 === 0 ? "#f26a1b" : "#2f9e5e"} flatShading />
        </mesh>
      ))}
      {[-2.4, -1.8, 1.8, 2.4].map((x, index) => (
        <group key={`seedling-${index}`} position={[x, 0.1, index < 2 ? -2.1 : 2.1]}>
          <mesh castShadow position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.03, 0.04, 0.16, 5]} />
            <meshStandardMaterial color="#7aab69" flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.09, 6, 5]} />
            <meshStandardMaterial color={index % 2 === 0 ? "#45a568" : "#69b66a"} flatShading />
          </mesh>
        </group>
      ))}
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
      <group position={[14.8, -0.14, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.18, 0]}>
          <boxGeometry args={[0.5, 0.36, 0.4]} />
          <meshStandardMaterial color="#e7efe7" flatShading />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <boxGeometry args={[0.36, 0.04, 0.06]} />
          <meshBasicMaterial color="#4c86b8" />
        </mesh>
      </group>
    </group>
  );
}

function NurseryRows() {
  const rows = [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5];
  return (
    <group position={[-5.8, -0.12, 4.8]}>
      <mesh receiveShadow position={[0, 0.03, 0]}>
        <boxGeometry args={[2.2, 0.08, 3.8]} />
        <meshStandardMaterial color="#c9b27c" roughness={1} />
      </mesh>
      {rows.map((z, rowIndex) =>
        [-0.65, 0, 0.65].map((x, colIndex) => (
          <group key={`${rowIndex}-${colIndex}`} position={[x, 0.13, z]}>
            <mesh castShadow position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.055, 0.065, 0.1, 6]} />
              <meshStandardMaterial color="#8a6a45" flatShading />
            </mesh>
            <mesh castShadow position={[0, 0.14, 0]}>
              <sphereGeometry args={[0.065, 5, 4]} />
              <meshStandardMaterial color={colIndex === 1 ? "#45a568" : "#69b66a"} flatShading />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}

export function MissionLab() {
  return (
    <group>
      <Field />
      <MissionDropZone />
      <NurseryRows />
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
