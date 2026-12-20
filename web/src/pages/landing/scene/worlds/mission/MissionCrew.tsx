import { Worker } from "../../entities/Worker";
import { MISSION_CREW } from "./missionCrewData";

const NO_OBSTACLES = [] as const;
const noop = () => {};

function ControlStation() {
  return (
    <group position={[7, -0.12, 6.9]} rotation={[0, -0.82, 0]}>
      <mesh receiveShadow position={[0, 0.025, 0]}>
        <boxGeometry args={[2.4, 0.05, 1.5]} />
        <meshStandardMaterial color="#97a999" flatShading roughness={1} />
      </mesh>
      <mesh castShadow position={[0, 0.7, 0]}>
        <boxGeometry args={[1.7, 0.07, 0.82]} />
        <meshStandardMaterial color="#cfd8cc" flatShading roughness={0.75} />
      </mesh>
      {[
        [-0.7, -0.3],
        [0.7, -0.3],
        [-0.7, 0.3],
        [0.7, 0.3],
      ].map(([x, z]) => (
        <mesh key={`station-leg-${x}-${z}`} castShadow position={[x, 0.36, z]}>
          <boxGeometry args={[0.07, 0.68, 0.07]} />
          <meshStandardMaterial color="#5f7268" flatShading />
        </mesh>
      ))}
      <group position={[-0.22, 0.76, 0.02]} rotation={[-0.22, 0.08, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.55, 0.035, 0.38]} />
          <meshStandardMaterial color="#bfcbbd" flatShading metalness={0.1} />
        </mesh>
        <mesh castShadow position={[0, 0.2, -0.18]} rotation={[0.18, 0, 0]}>
          <boxGeometry args={[0.52, 0.34, 0.025]} />
          <meshStandardMaterial color="#2f4553" flatShading />
        </mesh>
        <mesh position={[0, 0.2, -0.165]} rotation={[0.18, 0, 0]}>
          <boxGeometry args={[0.42, 0.23, 0.01]} />
          <meshBasicMaterial color="#79c6cf" />
        </mesh>
      </group>
      <mesh castShadow position={[0.47, 0.82, 0.12]}>
        <boxGeometry args={[0.3, 0.18, 0.06]} />
        <meshStandardMaterial color="#16211c" flatShading />
      </mesh>
      <mesh position={[0.47, 0.82, 0.155]}>
        <boxGeometry args={[0.24, 0.12, 0.01]} />
        <meshBasicMaterial color="#f26a1b" />
      </mesh>
      <group position={[-0.92, 0.2, -0.58]}>
        <mesh castShadow>
          <boxGeometry args={[0.46, 0.24, 0.34]} />
          <meshStandardMaterial color="#42574c" flatShading />
        </mesh>
        <mesh position={[0, 0.075, 0.175]}>
          <boxGeometry args={[0.32, 0.06, 0.01]} />
          <meshBasicMaterial color="#ffd67a" />
        </mesh>
      </group>
      <group position={[0.72, 0.76, -0.18]} rotation={[0, -0.45, 0]}>
        <mesh castShadow position={[0, 0.015, 0]}>
          <boxGeometry args={[0.34, 0.03, 0.22]} />
          <meshStandardMaterial color="#2f4553" flatShading />
        </mesh>
        <mesh position={[0, 0.032, 0]}>
          <boxGeometry args={[0.26, 0.01, 0.14]} />
          <meshBasicMaterial color="#79c6cf" />
        </mesh>
      </group>
      <mesh castShadow position={[-0.58, 0.74, 0.28]} rotation={[0, 0.35, 0]}>
        <boxGeometry args={[0.22, 0.03, 0.16]} />
        <meshStandardMaterial color="#c2ccbc" flatShading />
      </mesh>
      <group position={[0.78, 0, -0.5]}>
        {[-0.34, 0.34, Math.PI].map((angle, index) => (
          <mesh
            key={`antenna-leg-${index}`}
            castShadow
            position={[Math.sin(angle) * 0.2, 0.38, Math.cos(angle) * 0.2]}
            rotation={[Math.cos(angle) * 0.28, 0, -Math.sin(angle) * 0.28]}
          >
            <cylinderGeometry args={[0.018, 0.024, 0.76, 5]} />
            <meshStandardMaterial color="#66786e" flatShading />
          </mesh>
        ))}
        <mesh castShadow position={[0, 1.08, 0]}>
          <cylinderGeometry args={[0.025, 0.035, 1.42, 6]} />
          <meshStandardMaterial color="#9fb1a4" flatShading metalness={0.25} />
        </mesh>
        <mesh castShadow position={[0, 1.83, 0]}>
          <coneGeometry args={[0.09, 0.18, 6]} />
          <meshStandardMaterial color="#f26a1b" flatShading />
        </mesh>
      </group>
    </group>
  );
}

export function MissionCrew({ paused }: { paused: boolean }) {
  return (
    <group>
      <ControlStation />
      {MISSION_CREW.map((worker) => (
        <Worker
          key={worker.id}
          worker={worker}
          x={worker.position[0]}
          z={worker.position[1]}
          hovered={false}
          selected={false}
          paused={paused}
          callTarget={null}
          onHover={noop}
          onSelect={noop}
          groundY={worker.groundY}
          obstacles={NO_OBSTACLES}
          decorative
        />
      ))}
    </group>
  );
}
