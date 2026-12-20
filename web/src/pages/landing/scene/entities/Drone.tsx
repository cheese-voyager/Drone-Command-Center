import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { MutableRefObject } from "react";
import type { LandingThemePreset } from "../theme";

type DroneLight = LandingThemePreset["droneLight"];

const OVERVIEW_PATH: [number, number, number][] = [
  [-8.2, 3.2, -5.6],
  [-4.5, 3.8, -2.0],
  [1.5, 4.0, 1.5],
  [5.0, 3.6, 3.5],
  [-2.0, 3.4, -6.0],
];

const MISSION_PATH: [number, number, number][] = [
  [-6, 2.8, -3],
  [-2, 3.4, 0],
  [2, 3.8, 2],
  [5, 3.2, 0],
  [0, 3.0, -4],
];

const ROTORS: [number, number, number][] = [
  [1.25, 0.16, 1.25],
  [-1.25, 0.16, 1.25],
  [1.25, 0.16, -1.25],
  [-1.25, 0.16, -1.25],
];

function DroneModel({
  bodyRef,
  rotorRefs,
  droneLight,
  scale = 1,
  opacity = 1,
}: {
  bodyRef: React.RefObject<THREE.Group>;
  rotorRefs: React.MutableRefObject<THREE.Group[]>;
  droneLight: DroneLight;
  scale?: number;
  opacity?: number;
}) {
  const transparent = opacity < 1;
  const lightsOn = droneLight.intensity > 0;
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  return (
    <group ref={bodyRef} scale={scale}>
      <mesh castShadow rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[3.6, 0.12, 0.16]} />
        <meshStandardMaterial color="#f26a1b" flatShading transparent={transparent} opacity={opacity} />
      </mesh>
      <mesh castShadow rotation={[0, -Math.PI / 4, 0]}>
        <boxGeometry args={[3.6, 0.12, 0.16]} />
        <meshStandardMaterial color="#f26a1b" flatShading transparent={transparent} opacity={opacity} />
      </mesh>
      <mesh castShadow position={[0, 0.08, 0]}>
        <boxGeometry args={[1.35, 0.38, 0.95]} />
        <meshStandardMaterial color="#f26a1b" flatShading transparent={transparent} opacity={opacity} />
      </mesh>
      <mesh castShadow position={[0, 0.32, 0]}>
        <boxGeometry args={[0.75, 0.16, 0.62]} />
        <meshStandardMaterial color="#ffffff" flatShading transparent={transparent} opacity={opacity} />
      </mesh>
      <mesh position={[0, 0.06, 0.5]}>
        <boxGeometry args={[0.36, 0.14, 0.05]} />
        <meshStandardMaterial color="#2f9e5e" transparent={transparent} opacity={opacity} />
      </mesh>
      {[-0.36, 0.36].map((x) => (
        <mesh key={`headlight-${x}`} position={[x, 0.04, 0.54]}>
          <sphereGeometry args={[0.075, 8, 6]} />
          <meshBasicMaterial color={lightsOn ? droneLight.color : "#a9b8ad"} toneMapped={false} />
        </mesh>
      ))}
      {lightsOn && (
        <>
          <spotLight
            position={[0, -0.16, 0.34]}
            target={spotTarget}
            angle={0.62}
            penumbra={0.85}
            intensity={droneLight.intensity}
            distance={12}
            decay={2}
            color={droneLight.color}
          />
          <primitive object={spotTarget} position={[0, -8, 0.34]} />
          {droneLight.beamOpacity > 0 && (
            <mesh
              position={[0, -1.78, 0.34]}
              userData={{ transitionIgnore: true }}
            >
              <coneGeometry args={[1.7, 3.4, 20, 1, true]} />
              <meshBasicMaterial
                color={droneLight.color}
                transparent
                opacity={droneLight.beamOpacity}
                depthWrite={false}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                toneMapped={false}
              />
            </mesh>
          )}
        </>
      )}
      {ROTORS.map((position, index) => (
        <group key={index} position={position}>
          <mesh castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.12, 8]} />
            <meshStandardMaterial color="#16211c" transparent={transparent} opacity={opacity} />
          </mesh>
          <group
            ref={(node) => {
              if (node) rotorRefs.current[index] = node;
            }}
          >
            <mesh castShadow>
              <boxGeometry args={[0.82, 0.025, 0.09]} />
              <meshStandardMaterial color="#e8f1e9" transparent={transparent} opacity={opacity} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

export function WorldDrone({
  world,
  paused,
  reducedMotion,
  visible,
  positionRef,
  droneLight,
}: {
  world: "overview" | "mission";
  paused: boolean;
  reducedMotion: boolean;
  visible: boolean;
  positionRef?: MutableRefObject<[number, number, number]>;
  droneLight: DroneLight;
}) {
  const body = useRef<THREE.Group>(null!);
  const rotors = useRef<THREE.Group[]>([]);
  const progress = useRef(0);
  const path = world === "mission" ? MISSION_PATH : OVERVIEW_PATH;
  const from = useMemo(() => new THREE.Vector3(), []);
  const to = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    if (!body.current) return;
    body.current.visible = visible;
    if (!visible) return;
    if (!paused && !reducedMotion) {
      progress.current = (progress.current + delta * 0.08) % 1;
      rotors.current.forEach((r, i) => {
        if (r) r.rotation.y += delta * (i % 2 === 0 ? 18 : -18);
      });
    }
    const total = path.length;
    const scaled = progress.current * total;
    const idx = Math.floor(scaled) % total;
    const t = scaled - Math.floor(scaled);
    const a = path[idx];
    const b = path[(idx + 1) % total];
    from.set(...a);
    to.set(...b);
    pos.lerpVectors(from, to, t * t * (3 - 2 * t));
    pos.y += Math.sin(state.clock.elapsedTime * 1.6) * 0.08;
    body.current.position.copy(pos);
    body.current.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]);
    if (positionRef) positionRef.current = [pos.x, pos.y, pos.z];
  });

  return <DroneModel bodyRef={body} rotorRefs={rotors} droneLight={droneLight} />;
}

export function TransitionDrone({
  progressRef,
  from,
  to,
  onSwap,
  onDone,
  fromLab = false,
  droneLight,
}: {
  progressRef: MutableRefObject<number>;
  from: [number, number, number];
  to: [number, number, number];
  onSwap: () => void;
  onDone: () => void;
  fromLab?: boolean;
  droneLight: DroneLight;
}) {
  const body = useRef<THREE.Group>(null!);
  const rotors = useRef<THREE.Group[]>([]);
  const trail = useRef<THREE.InstancedMesh>(null);
  const trailDummy = useMemo(() => new THREE.Object3D(), []);
  const swapped = useRef(false);
  const done = useRef(false);

  useFrame((_, delta) => {
    if (!body.current) return;
    const t = Math.min(1, Math.max(0, progressRef.current));
    const e = t * t * (3 - 2 * t);
    rotors.current.forEach((r, i) => {
      if (r) r.rotation.y += delta * (i % 2 === 0 ? 24 : -24);
    });

    if (fromLab && !swapped.current) {
      swapped.current = true;
      onSwap();
    }

    let x = 0, y = 0, z = 0, s = 1, opacity = 1;
    if (fromLab) {
      x = THREE.MathUtils.lerp(to[0] * 0.3, to[0], e);
      y = THREE.MathUtils.lerp(8.5, to[1], e);
      z = THREE.MathUtils.lerp(to[2] + 5, to[2], e);
      s = 1.35 - e * 0.35;
      opacity = 0.85 + e * 0.15;
    } else if (e < 0.45) {
      const p = e / 0.45;
      const pe = p * p * (3 - 2 * p);
      x = THREE.MathUtils.lerp(from[0], from[0] * 0.3, pe);
      y = THREE.MathUtils.lerp(from[1], 8.5, pe);
      z = THREE.MathUtils.lerp(from[2], from[2] + 5, pe);
      s = 1 + pe * 0.35;
      opacity = 1 - pe * 0.15;
    } else if (e < 0.55) {
      if (!swapped.current) {
        swapped.current = true;
        onSwap();
      }
      const p = (e - 0.45) / 0.1;
      x = from[0] * 0.3 * (1 - p) + to[0] * 0.3 * p;
      y = 8.5;
      z = (from[2] + 5) * (1 - p) + (to[2] + 5) * p;
      s = 1.35;
      opacity = 0.85;
    } else {
      if (!swapped.current) {
        swapped.current = true;
        onSwap();
      }
      const p = (e - 0.55) / 0.45;
      const pe = p * p * (3 - 2 * p);
      x = THREE.MathUtils.lerp(to[0] * 0.3, to[0], pe);
      y = THREE.MathUtils.lerp(8.5, to[1], pe);
      z = THREE.MathUtils.lerp(to[2] + 5, to[2], pe);
      s = 1.35 - pe * 0.35;
      opacity = 0.85 + pe * 0.15;
    }

    body.current.position.set(x, y, z);
    body.current.scale.setScalar(s);
    body.current.rotation.x = e < 0.5 ? -e * 0.3 : -(1 - e) * 0.3;
    body.current.rotation.y = Math.sin(e * Math.PI) * 0.4;

    body.current.traverse((obj) => {
      if (obj.userData.transitionIgnore) return;
      const m = obj as THREE.Mesh;
      if (m.material && "opacity" in m.material) {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.transparent = opacity < 1;
        mat.opacity = opacity;
      }
    });

    if (trail.current) {
      for (let i = 0; i < 8; i++) {
        const tp = Math.max(0, e - i * 0.03);
        const ty = e < 0.5 ? THREE.MathUtils.lerp(from[1], 8.5, tp / 0.45) : THREE.MathUtils.lerp(8.5, to[1], Math.max(0, (tp - 0.55) / 0.45));
        trailDummy.position.set(x - Math.sin(e * Math.PI) * i * 0.08, ty - i * 0.05, z - i * 0.12);
        trailDummy.scale.setScalar(Math.max(0.01, 0.08 - i * 0.008));
        trailDummy.updateMatrix();
        trail.current.setMatrixAt(i, trailDummy.matrix);
      }
      trail.current.instanceMatrix.needsUpdate = true;
      (trail.current.material as THREE.MeshBasicMaterial).opacity = opacity * 0.5;
    }

    if (t >= 1 && !done.current) {
      done.current = true;
      onDone();
    }
  });

  return (
    <group>
      <DroneModel bodyRef={body} rotorRefs={rotors} droneLight={droneLight} />
      <instancedMesh ref={trail} args={[undefined, undefined, 8]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 4]} />
        <meshBasicMaterial color="#ffd67a" transparent opacity={0.5} depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
