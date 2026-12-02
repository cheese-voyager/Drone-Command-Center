import { terrainSurfaceMax } from "../../shared/terrainMath";

const surface = (x: number, z: number, radiusX = 0, radiusZ = 0) => terrainSurfaceMax(x, z, radiusX, radiusZ) + 0.08;

function SolarPanel({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh castShadow position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 0.64, 6]} />
        <meshStandardMaterial color="#8a6a45" />
      </mesh>
      <mesh castShadow position={[0, 0.68, 0]} rotation={[-0.42, 0, 0]}>
        <boxGeometry args={[0.86, 0.05, 0.6]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <mesh position={[0, 0.71, 0.02]} rotation={[-0.42, 0, 0]}>
        <boxGeometry args={[0.74, 0.02, 0.48]} />
        <meshStandardMaterial color="#4c86b8" />
      </mesh>
      {[-0.24, 0, 0.24].map((offset) => (
        <mesh key={offset} position={[offset, 0.73, 0.02]} rotation={[-0.42, 0, 0]}>
          <boxGeometry args={[0.02, 0.02, 0.5]} />
          <meshBasicMaterial color="#8fd0b5" />
        </mesh>
      ))}
    </group>
  );
}

function Antenna({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.025, 0.04, 1.44, 6]} />
        <meshStandardMaterial color="#f7faf7" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.48, 0]} rotation={[0, 0.4, 0]}>
        <sphereGeometry args={[0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#e7efe7" flatShading side={2} />
      </mesh>
      <mesh position={[0, 1.62, 0]}>
        <sphereGeometry args={[0.045, 6, 6]} />
        <meshStandardMaterial color="#f26a1b" flatShading />
      </mesh>
    </group>
  );
}

function SafetyCone({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.02, 0]}>
        <boxGeometry args={[0.26, 0.04, 0.26]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.22, 0]}>
        <coneGeometry args={[0.12, 0.4, 6]} />
        <meshStandardMaterial color="#f26a1b" flatShading />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.09, 0.1, 0.06, 6]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function Crate({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
        <boxGeometry args={[0.44, 0.44, 0.44]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0, 0.22, 0.23]}>
        <boxGeometry args={[0.3, 0.06, 0.02]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function SeedlingRack({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {[-0.48, 0.48].map((offset) => (
        <mesh key={offset} castShadow position={[offset, 0.42, 0]}>
          <boxGeometry args={[0.06, 0.84, 0.06]} />
          <meshStandardMaterial color="#8a6a45" flatShading />
        </mesh>
      ))}
      {[0.32, 0.72].map((height) => (
        <mesh key={height} castShadow receiveShadow position={[0, height, 0]}>
          <boxGeometry args={[1.1, 0.06, 0.52]} />
          <meshStandardMaterial color="#e7efe7" flatShading />
        </mesh>
      ))}
      {[-0.32, 0, 0.32].flatMap((offset, index) =>
        [0.32, 0.72].map((height) => (
          <mesh key={`${offset}-${height}`} castShadow position={[offset, height + 0.12, 0]}>
            <cylinderGeometry args={[0.075, 0.06, 0.16, 6]} />
            <meshStandardMaterial color={index === 1 ? "#2f9e5e" : "#e6a817"} flatShading />
          </mesh>
        )),
      )}
    </group>
  );
}

function WaterStation({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh receiveShadow position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.62, 0.65, 0.08, 12]} />
        <meshStandardMaterial color="#cddfd0" flatShading />
      </mesh>
      <mesh castShadow receiveShadow position={[-0.14, 0.52, 0]}>
        <cylinderGeometry args={[0.32, 0.34, 0.88, 12]} />
        <meshStandardMaterial color="#4c86b8" flatShading />
      </mesh>
      <mesh castShadow position={[-0.14, 0.98, 0]}>
        <cylinderGeometry args={[0.33, 0.33, 0.06, 12]} />
        <meshStandardMaterial color="#e7efe7" flatShading />
      </mesh>
      <mesh castShadow position={[-0.14, 0.44, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.22, 6]} />
        <meshStandardMaterial color="#f26a1b" flatShading />
      </mesh>
      <mesh castShadow position={[0.36, 0.34, -0.08]} rotation={[Math.PI / 2, 0.2, 0]}>
        <torusGeometry args={[0.24, 0.035, 6, 14]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <mesh castShadow position={[0.38, 0.32, 0.32]}>
        <cylinderGeometry args={[0.04, 0.05, 0.52, 6]} />
        <meshStandardMaterial color="#8a6a45" flatShading />
      </mesh>
      <mesh castShadow position={[0.38, 0.62, 0.32]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.28, 0.05, 0.05]} />
        <meshStandardMaterial color="#f26a1b" flatShading />
      </mesh>
    </group>
  );
}

export function Station() {
  return (
    <group>
      <group position={[-8.5, surface(-8.5, -5.5, 1.6, 1.4), -5.5]}>
        <mesh receiveShadow position={[0, 0.04, 0]}>
          <boxGeometry args={[2.8, 0.08, 2.2]} />
          <meshStandardMaterial color="#cddfd0" flatShading />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.29, 0]}>
          <boxGeometry args={[2.4, 0.5, 1.8]} />
          <meshStandardMaterial color="#eef4ee" flatShading />
        </mesh>
        <mesh castShadow position={[0, 0.95, 0]}>
          <boxGeometry args={[1.5, 0.9, 1.2]} />
          <meshStandardMaterial color="#f26a1b" flatShading />
        </mesh>
        <mesh castShadow position={[0, 1.48, 0]}>
          <boxGeometry args={[1.7, 0.16, 1.4]} />
          <meshStandardMaterial color="#ffffff" flatShading />
        </mesh>
        <mesh castShadow position={[0, 0.95, 0.64]}>
          <boxGeometry args={[0.7, 0.2, 0.06]} />
          <meshStandardMaterial color="#2f9e5e" />
        </mesh>
        <SolarPanel position={[-1.05, 0, 0.7]} rotation={0.3} />
        <Antenna position={[1.05, 0, -0.7]} />
        <SafetyCone position={[1.15, 0, 0.75]} />
        <Crate position={[-1.05, 0, -0.7]} color="#2f9e5e" />
      </group>

      <group position={[-9.5, surface(-9.5, -0.8, 2, 1.5), -0.8]}>
        <mesh receiveShadow position={[0, 0.04, 0]}>
          <boxGeometry args={[3.6, 0.08, 2.6]} />
          <meshStandardMaterial color="#cddfd0" flatShading />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.75, 0]}>
          <boxGeometry args={[3.2, 1.5, 2.2]} />
          <meshStandardMaterial color="#f7faf7" flatShading />
        </mesh>
        <mesh castShadow position={[0, 1.6, 0]} rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[2.35, 0.18, 2.35]} />
          <meshStandardMaterial color="#f26a1b" flatShading />
        </mesh>
        <mesh castShadow position={[0, 1.72, 0]} rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[1.1, 0.1, 1.1]} />
          <meshStandardMaterial color="#ffffff" flatShading />
        </mesh>
        {[-0.9, 0, 0.9].map((offset) => (
          <mesh key={offset} castShadow position={[offset, 0.22, 1.35]}>
            <boxGeometry args={[0.62, 0.44, 0.62]} />
            <meshStandardMaterial color="#2f9e5e" flatShading />
          </mesh>
        ))}
        <Crate position={[-1.35, 0.44, 0]} color="#f26a1b" />
        <Crate position={[1.35, 0, 0.8]} color="#e6a817" />
        <mesh castShadow position={[0, 1.08, 1.16]}>
          <boxGeometry args={[1.1, 0.44, 0.05]} />
          <meshStandardMaterial color="#ffffff" flatShading />
        </mesh>
        <mesh position={[0, 1.08, 1.2]}>
          <boxGeometry args={[0.86, 0.24, 0.02]} />
          <meshStandardMaterial color="#2f9e5e" />
        </mesh>
        <group position={[1.18, 0.72, 0.96]} rotation={[0, -0.42, 0]}>
          <mesh castShadow position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.44, 6]} />
            <meshStandardMaterial color="#8a6a45" />
          </mesh>
          <mesh castShadow position={[0, 0.5, -0.04]} rotation={[-0.18, 0, 0]}>
            <boxGeometry args={[0.72, 0.44, 0.06]} />
            <meshStandardMaterial color="#16211c" flatShading />
          </mesh>
          <mesh position={[0, 0.5, -0.005]} rotation={[-0.18, 0, 0]}>
            <planeGeometry args={[0.58, 0.3]} />
            <meshStandardMaterial color="#8fd0b5" />
          </mesh>
        </group>
        <SafetyCone position={[1.45, 0, -0.8]} />
      </group>

      <group position={[-3.5, surface(-3.5, -6.5, 1.7, 1.1), -6.5]}>
        <mesh receiveShadow position={[0, 0.04, 0]}>
          <boxGeometry args={[3, 0.08, 1.7]} />
          <meshStandardMaterial color="#cddfd0" flatShading />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
          <boxGeometry args={[2.6, 0.16, 1.2]} />
          <meshStandardMaterial color="#e7efe7" flatShading />
        </mesh>
                <mesh castShadow receiveShadow position={[0, 0.56, -0.36]}>
          <boxGeometry args={[0.7, 0.42, 0.38]} />
          <meshStandardMaterial color="#e7efe7" flatShading />
        </mesh>
        {[-0.85, 0.85].map((offset) => (
          <mesh key={offset} castShadow position={[offset, 0.2, 0]}>
            <cylinderGeometry args={[0.07, 0.09, 0.4, 6]} />
            <meshStandardMaterial color="#8a6a45" />
          </mesh>
        ))}
        <mesh castShadow position={[1.05, 0.78, -0.3]}>
          <boxGeometry args={[0.12, 0.9, 0.5]} />
          <meshStandardMaterial color="#16211c" flatShading />
        </mesh>
        {[-0.12, 0, 0.12].map((offset) => (
          <mesh key={offset} castShadow position={[1.05, 0.78, -0.3 + offset]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.3, 0.05, 0.05]} />
            <meshStandardMaterial color={offset === 0 ? "#f26a1b" : "#f7faf7"} flatShading />
          </mesh>
        ))}
        <mesh castShadow position={[-1.05, 0.32, 0.35]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, 0.16, 12]} />
          <meshStandardMaterial color="#e6a817" flatShading />
        </mesh>
        <mesh position={[-1.05, 0.32, 0.44]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 0.18, 12]} />
          <meshStandardMaterial color="#16211c" />
        </mesh>
        <SeedlingRack position={[0.92, 0, 0.34]} />
      </group>

      <group position={[-5.6, surface(-5.6, -4.3, 1.1, 0.8), -4.3]}>
        <mesh receiveShadow position={[0, 0.04, 0]}>
          <boxGeometry args={[2, 0.08, 1.4]} />
          <meshStandardMaterial color="#cddfd0" flatShading />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.44, 0]}>
          <boxGeometry args={[1.5, 0.14, 0.9]} />
          <meshStandardMaterial color="#e7efe7" flatShading />
        </mesh>
        {[-0.55, 0.55].map((offset) => (
          <mesh key={offset} castShadow position={[offset, 0.2, 0]}>
            <boxGeometry args={[0.12, 0.4, 0.7]} />
            <meshStandardMaterial color="#8a6a45" />
          </mesh>
        ))}
        <mesh castShadow position={[-0.3, 0.58, 0]}>
          <boxGeometry args={[0.4, 0.18, 0.36]} />
          <meshStandardMaterial color="#f26a1b" flatShading />
        </mesh>
        <mesh castShadow position={[0.32, 0.56, 0.05]} rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[0.5, 0.05, 0.06]} />
          <meshStandardMaterial color="#16211c" flatShading />
        </mesh>
      </group>

      <group position={[1.8, surface(1.8, -4.2, 0.55, 0.5), -4.2]}>
        <mesh castShadow receiveShadow position={[0, 0.3, 0]}>
          <boxGeometry args={[0.9, 0.6, 0.8]} />
          <meshStandardMaterial color="#f7faf7" flatShading />
        </mesh>
        <mesh castShadow position={[0, 0.62, 0]}>
          <boxGeometry args={[0.94, 0.08, 0.84]} />
          <meshStandardMaterial color="#2f9e5e" flatShading />
        </mesh>
        <mesh castShadow position={[0.62, 0.22, 0.28]}>
          <boxGeometry args={[0.28, 0.28, 0.28]} />
          <meshStandardMaterial color="#e6a817" flatShading />
        </mesh>
        <mesh castShadow position={[0.62, 0.38, 0.28]}>
          <boxGeometry args={[0.3, 0.04, 0.3]} />
          <meshStandardMaterial color="#f7faf7" flatShading />
        </mesh>
      </group>

      <WaterStation position={[4.5, surface(4.5, -5.2, 0.6, 0.5), -5.2]} />

      <group position={[3, surface(3, -2.5, 1.4, 1.4), -2.5]} rotation={[0, -0.3, 0]}>
        <mesh receiveShadow position={[0, 0.04, 0]}>
          <cylinderGeometry args={[1.15, 1.15, 0.08, 16]} />
          <meshStandardMaterial color="#cddfd0" flatShading />
        </mesh>
        <mesh castShadow position={[0, 0.72, -0.35]}>
          <cylinderGeometry args={[0.06, 0.08, 1.4, 6]} />
          <meshStandardMaterial color="#8a6a45" />
        </mesh>
        <mesh castShadow position={[0, 1.42, -0.35]}>
          <boxGeometry args={[1.5, 0.85, 0.08]} />
          <meshStandardMaterial color="#f7faf7" flatShading />
        </mesh>
        <mesh position={[0, 1.42, -0.29]}>
          <planeGeometry args={[1.26, 0.62]} />
          <meshStandardMaterial color="#8fd0b5" />
        </mesh>
        <Antenna position={[0.82, 0, 0.36]} />
        <mesh castShadow position={[0, 0.52, 0.86]}>
          <boxGeometry args={[1.5, 0.32, 0.05]} />
          <meshStandardMaterial color="#f26a1b" flatShading />
        </mesh>
        <mesh position={[0, 0.52, 0.9]}>
          <boxGeometry args={[1.2, 0.14, 0.02]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>

      <group position={[6, surface(6, -4, 1.1, 1.1), -4]}>
        <mesh receiveShadow position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.9, 0.9, 0.08, 12]} />
          <meshStandardMaterial color="#cddfd0" flatShading />
        </mesh>
        {[-0.32, 0.32].map((offset) => (
          <mesh key={offset} castShadow position={[offset, 0.34, 0]} rotation={[0, 0, offset > 0 ? 0.2 : -0.2]}>
            <cylinderGeometry args={[0.035, 0.045, 0.68, 6]} />
            <meshStandardMaterial color="#8a6a45" />
          </mesh>
        ))}
        <mesh castShadow position={[0, 0.78, 0]}>
          <boxGeometry args={[0.72, 0.12, 0.5]} />
          <meshStandardMaterial color="#f26a1b" flatShading />
        </mesh>
        <mesh castShadow position={[0.55, 0.46, 0.42]}>
          <boxGeometry args={[0.38, 0.7, 0.04]} />
          <meshStandardMaterial color="#ffffff" flatShading />
        </mesh>
        <mesh position={[0.55, 0.46, 0.45]}>
          <circleGeometry args={[0.11, 12]} />
          <meshStandardMaterial color="#f26a1b" />
        </mesh>
        <Crate position={[-0.6, 0, 0.45]} color="#5f8f6f" />
      </group>
    </group>
  );
}


