import { terrainSurfaceMax } from "../../shared/terrainMath";

const HOUSES: { x: number; z: number; rotate: number; wall: string; roof: string; accent: string }[] = [
  { x: -13.5, z: 5.5, rotate: 0.35, wall: "#f7faf7", roof: "#f26a1b", accent: "#2f9e5e" },
  { x: -10, z: 8, rotate: -0.25, wall: "#eef4ee", roof: "#2f9e5e", accent: "#f26a1b" },
  { x: 16, z: -5.5, rotate: -0.6, wall: "#f7faf7", roof: "#f26a1b", accent: "#4c86b8" },
  { x: 14.8, z: -8.2, rotate: 0.2, wall: "#f7faf7", roof: "#5f8f6f", accent: "#e6a817" },
];

function House({ x, z, rotate, wall, roof, accent }: (typeof HOUSES)[number]) {
  return (
    <group position={[x, terrainSurfaceMax(x, z, 1.8, 1.8) + 0.09, z]} rotation={[0, rotate, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.06, 0]}>
        <boxGeometry args={[1.9, 0.12, 1.7]} />
        <meshStandardMaterial color="#cddfd0" flatShading />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.62, 0]}>
        <boxGeometry args={[1.4, 1, 1.2]} />
        <meshStandardMaterial color={wall} flatShading roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, 1.42, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.08, 0.72, 4]} />
        <meshStandardMaterial color={roof} flatShading />
      </mesh>
      <mesh castShadow position={[0.5, 1.64, -0.28]}>
        <boxGeometry args={[0.2, 0.5, 0.2]} />
        <meshStandardMaterial color="#e7efe7" flatShading />
      </mesh>
      <mesh castShadow position={[0.5, 1.9, -0.28]}>
        <boxGeometry args={[0.28, 0.08, 0.28]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.05, 0.94]}>
        <boxGeometry args={[1.62, 0.1, 0.5]} />
        <meshStandardMaterial color="#e7efe7" flatShading />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.02, 1.24]}>
        <boxGeometry args={[0.8, 0.06, 0.22]} />
        <meshStandardMaterial color="#d3e2d4" flatShading />
      </mesh>
      <mesh castShadow position={[-0.32, 0.36, 0.63]}>
        <boxGeometry args={[0.36, 0.72, 0.04]} />
        <meshStandardMaterial color="#8a6a45" flatShading />
      </mesh>
      <mesh castShadow position={[-0.32, 0.36, 0.66]}>
        <boxGeometry args={[0.24, 0.6, 0.03]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      <mesh castShadow position={[0.38, 0.7, 0.63]}>
        <boxGeometry args={[0.42, 0.36, 0.05]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      <mesh position={[0.38, 0.7, 0.67]}>
        <boxGeometry args={[0.3, 0.24, 0.02]} />
        <meshStandardMaterial color="#8fd0b5" />
      </mesh>
      <mesh castShadow position={[0.72, 0.66, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.36, 0.34, 0.05]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      <mesh position={[0.75, 0.66, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.24, 0.22, 0.02]} />
        <meshStandardMaterial color="#8fd0b5" />
      </mesh>
      {[-0.86, -0.42, 0.42, 0.86].map((offset) => (
        <mesh key={offset} castShadow position={[offset, 0.34, 1.38]}>
          <cylinderGeometry args={[0.035, 0.045, 0.68, 6]} />
          <meshStandardMaterial color="#f7faf7" flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[0, 0.58, 1.38]}>
        <boxGeometry args={[1.78, 0.05, 0.05]} />
        <meshStandardMaterial color="#f7faf7" flatShading />
      </mesh>
      {[-1.02, 1.02].map((offset) => (
        <group key={offset} position={[offset, 0.04, 1.08]}>
          <mesh castShadow position={[0, 0.16, 0]}>
            <dodecahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color="#2f9e5e" flatShading />
          </mesh>
          <mesh position={[0.06, 0.32, 0.04]}>
            <sphereGeometry args={[0.05, 6, 5]} />
            <meshStandardMaterial color={roof} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Houses() {
  return (
    <group>
      {HOUSES.map((house) => (
        <House key={`${house.x}-${house.z}`} {...house} />
      ))}
    </group>
  );
}
