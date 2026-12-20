import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { Obstacle } from "../shared/obstacles";
import { pushOutOfObstacles } from "../shared/obstacles";
import { terrainSurfaceHeight, terrainSurfaceMax } from "../shared/terrainMath";
import type { CallTarget, WorkerData } from "../shared/workersData";

type WorkerProps = {
  worker: WorkerData;
  x: number;
  z: number;
  hovered: boolean;
  selected: boolean;
  paused: boolean;
  callTarget: CallTarget | null;
  onHover: (id: string | null) => void;
  onSelect: (worker: WorkerData, position: [number, number]) => void;
  groundY?: number;
  obstacles?: readonly Obstacle[];
  decorative?: boolean;
};

const TALK_CYCLE = 30;

export function Worker({
  worker,
  x,
  z,
  hovered,
  selected,
  paused,
  callTarget,
  onHover,
  onSelect,
  groundY,
  obstacles,
  decorative = false,
}: WorkerProps) {
  const gl = useThree((state) => state.gl);
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const head = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const bubble = useRef<THREE.Group>(null);
  const time = useRef((Math.abs(worker.position[0]) * 1.7 + Math.abs(worker.position[1]) * 0.9) % TALK_CYCLE);
  const call = useRef<{ position: [number, number]; token: number } | null>(null);
  const callDwell = useRef(0);

  useEffect(() => {
    if (callTarget?.workerId === worker.id) {
      call.current = { position: callTarget.position, token: callTarget.token };
      callDwell.current = 0;
    }
  }, [callTarget, worker.id]);

  useFrame((_, delta) => {
    const ease = Math.min(1, delta * 6);
    if (root.current) {
      if (!paused) {
        let targetX: number;
        let targetZ: number;
        let moving = false;
        let workPhase = 0;

        if (call.current) {
          time.current += delta;
          [targetX, targetZ] = pushOutOfObstacles(
            call.current.position[0],
            call.current.position[1],
            obstacles,
          );
          if (Math.hypot(targetX - root.current.position.x, targetZ - root.current.position.z) < 0.18) {
            callDwell.current += delta;
            if (callDwell.current > 1.4) call.current = null;
          }
        } else {
          const missionWork = worker.id === "pilot" || worker.id === "petaniSawah" || worker.id === "petaniKebun";
          const segmentDuration = worker.speed * 2.4;
          const dwellDuration = missionWork ? 2.6 : 0;
          const cycleDuration = segmentDuration + dwellDuration;
          const phase = (time.current / cycleDuration) % worker.route.length;
          const index = Math.floor(phase);
          const local = (phase - index) * cycleDuration;
          const from = worker.route[index];
          const to = worker.route[(index + 1) % worker.route.length];
          if (local < segmentDuration) {
            time.current += delta;
            const ratio = local / Math.max(0.001, segmentDuration);
            const smooth = ratio * ratio * (3 - 2 * ratio);
            targetX = from[0] + (to[0] - from[0]) * smooth;
            targetZ = from[1] + (to[1] - from[1]) * smooth;
            moving = true;
          } else {
            targetX = to[0];
            targetZ = to[1];
            workPhase = (local - segmentDuration) / Math.max(0.001, dwellDuration);
            time.current += delta * 0.55;
          }
        }

        const dx = targetX - root.current.position.x;
        const dz = targetZ - root.current.position.z;
        const step = Math.min(1, delta * 1.9);
        root.current.position.x += dx * step;
        root.current.position.z += dz * step;
        [root.current.position.x, root.current.position.z] = pushOutOfObstacles(
          root.current.position.x,
          root.current.position.z,
          obstacles,
        );
        const moveX = targetX - root.current.position.x;
        const moveZ = targetZ - root.current.position.z;
        const isMoving = moving || Math.hypot(dx, dz) > 0.03;
        if (body.current && isMoving && Math.hypot(moveX, moveZ) > 0.02) {
          const facing = Math.atan2(moveX, moveZ);
          body.current.rotation.y = THREE.MathUtils.lerp(body.current.rotation.y, facing, ease * 0.6);
        }

        const rotation = body.current?.rotation.y ?? worker.facing;
        const stride = (isMoving ? 1 : 0) * Math.sin(time.current * 7) * 0.28;
        let ground = groundY;
        if (ground === undefined) {
          const feet: [number, number][] = [
            [0, 0],
            ...[-0.22, -0.06, 0.06, 0.22].flatMap((offsetX) =>
              [-0.09, 0.09].map((offsetZ): [number, number] => {
                const cos = Math.cos(rotation);
                const sin = Math.sin(rotation);
                return [offsetX * cos + offsetZ * sin, -offsetX * sin + offsetZ * cos];
              }),
            ),
          ];
          ground = Math.max(
            ...feet.map(([offsetX, offsetZ]) =>
              terrainSurfaceHeight(root.current!.position.x + offsetX, root.current!.position.z + offsetZ),
            ),
          );
        }
        const lift = worker.id === "perakit" ? 0.18 : 0.12;
        root.current.position.y = ground + lift + Math.abs(stride) * 0.08;
        if (leftLeg.current) leftLeg.current.rotation.x = stride;
        if (rightLeg.current) rightLeg.current.rotation.x = -stride;

        if (worker.id === "perakit") {
          if (leftArm.current) leftArm.current.rotation.x = Math.sin(time.current * 4) * 0.5;
          if (rightArm.current) rightArm.current.rotation.x = -Math.sin(time.current * 4) * 0.5;
        } else if (worker.id === "web") {
          if (leftArm.current) leftArm.current.rotation.x = 0.45 + Math.sin(time.current * 9) * 0.14;
          if (rightArm.current) rightArm.current.rotation.x = 0.45 + Math.sin(time.current * 9 + 1) * 0.14;
          if (head.current) head.current.rotation.y = Math.sin(time.current * 1.5) * 0.12;
        } else if (worker.id === "checker") {
          if (rightArm.current) rightArm.current.rotation.x = 0.3 + Math.sin(time.current * 2.6) * 0.32;
          if (leftArm.current) leftArm.current.rotation.x = 0.2;
        } else if (worker.id === "pimpinan") {
          if (rightArm.current) rightArm.current.rotation.x = -0.5 + Math.sin(time.current * 2.2) * 0.45;
          if (leftArm.current) leftArm.current.rotation.x = 0.1;
        } else if (worker.id === "benih") {
          if (leftArm.current) leftArm.current.rotation.x = 0.35 + Math.sin(time.current * 2.4) * 0.22;
          if (rightArm.current) rightArm.current.rotation.x = 0.35 - Math.sin(time.current * 2.4) * 0.22;
        } else if (worker.id === "petaniSawah") {
          const hoe = isMoving ? 0.35 : 0.95 + Math.sin(time.current * 4.6 + workPhase * 0.4) * 0.38;
          const bend = isMoving ? 0.04 : 0.24 + Math.sin(time.current * 2.3) * 0.05;
          if (rightArm.current) rightArm.current.rotation.x = hoe;
          if (leftArm.current) leftArm.current.rotation.x = hoe - 0.2;
          if (head.current) {
            head.current.rotation.x = bend;
            head.current.rotation.y = isMoving ? 0 : Math.sin(time.current * 1.1) * 0.14;
          }
          if (body.current) body.current.rotation.x = isMoving ? 0 : bend * 0.45;
        } else if (worker.id === "petaniKebun") {
          const inspect = !isMoving && workPhase > 0.55 ? 0.16 : 0;
          if (leftArm.current) leftArm.current.rotation.x = isMoving ? 0.38 : 0.72 + Math.sin(time.current * 2.2) * 0.1;
          if (rightArm.current) rightArm.current.rotation.x = isMoving ? 0.3 : 0.52 + Math.sin(time.current * 2.8 + 0.8) * 0.22;
          if (head.current) {
            head.current.rotation.x = isMoving ? 0 : 0.1 + inspect;
            head.current.rotation.y = Math.sin(time.current * (isMoving ? 1 : 1.8)) * 0.22;
          }
          if (body.current) body.current.rotation.x = 0;
        } else if (worker.id === "pilot") {
          const scan = Math.sin(time.current * 0.8) * 0.25;
          if (leftArm.current) leftArm.current.rotation.x = isMoving ? 0.5 : 0.9 + Math.sin(time.current * 1.8) * 0.05;
          if (rightArm.current) rightArm.current.rotation.x = isMoving ? 0.45 : 0.78 + Math.sin(time.current * 2.2 + 1.2) * 0.08;
          if (head.current) {
            head.current.rotation.x = isMoving ? 0 : -0.12 + Math.sin(time.current * 0.7) * 0.04 + (workPhase > 0.6 ? -0.04 : 0);
            head.current.rotation.y = scan;
          }
          if (body.current) body.current.rotation.x = 0;
        } else {
          if (rightArm.current) rightArm.current.rotation.x = 0.55;
          if (leftArm.current) leftArm.current.rotation.x = 0.2;
          if (head.current) head.current.rotation.y = Math.sin(time.current * 1.2) * 0.28;
          if (body.current) body.current.rotation.x = 0;
        }

        const talking =
          worker.talkAt !== undefined &&
          worker.talkDuration !== undefined &&
          time.current % TALK_CYCLE >= worker.talkAt &&
          time.current % TALK_CYCLE < worker.talkAt + worker.talkDuration;
        if (bubble.current) bubble.current.visible = talking;
        if (talking && head.current) head.current.rotation.y = Math.sin(time.current * 3) * 0.35;
      }
    }
    if (ring.current) {
      const target = hovered || selected ? 1.18 : 1;
      ring.current.scale.setScalar(THREE.MathUtils.lerp(ring.current.scale.x, target, ease));
    }
  });

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onHover(worker.id);
    gl.domElement.style.cursor = "pointer";
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onHover(null);
    gl.domElement.style.cursor = "default";
  };

  const prop = () => {
    if (worker.id === "perakit") {
      return (
        <group position={[0, 0.9, 0.42]}>
          <mesh castShadow rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[0.72, 0.05, 0.07]} />
            <meshStandardMaterial color={worker.accent} flatShading />
          </mesh>
          <mesh castShadow rotation={[0, -Math.PI / 4, 0]}>
            <boxGeometry args={[0.72, 0.05, 0.07]} />
            <meshStandardMaterial color={worker.accent} flatShading />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.22, 0.1, 0.18]} />
            <meshStandardMaterial color="#f26a1b" flatShading />
          </mesh>
        </group>
      );
    }
    if (worker.id === "web") {
      return (
        <group position={[0, 0.96, 0.42]}>
          <mesh castShadow position={[0, 0.14, -0.04]}>
            <boxGeometry args={[0.44, 0.3, 0.04]} />
            <meshStandardMaterial color={worker.accent} flatShading />
          </mesh>
          <mesh castShadow position={[0, 0, 0.1]} rotation={[-0.3, 0, 0]}>
            <boxGeometry args={[0.46, 0.03, 0.22]} />
            <meshStandardMaterial color="#2f9e5e" flatShading />
          </mesh>
        </group>
      );
    }
    if (worker.id === "checker") {
      return (
        <mesh castShadow position={[0, 0.86, 0.42]}>
          <boxGeometry args={[0.3, 0.4, 0.04]} />
          <meshStandardMaterial color={worker.accent} flatShading />
        </mesh>
      );
    }
    if (worker.id === "pimpinan") {
      return (
        <mesh castShadow position={[0.7, 1.24, 0.28]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.1, 0.34, 6]} />
          <meshStandardMaterial color={worker.accent} flatShading />
        </mesh>
      );
    }
    if (worker.id === "benih") {
      return (
        <mesh castShadow position={[0, 0.84, 0.42]}>
          <boxGeometry args={[0.42, 0.28, 0.28]} />
          <meshStandardMaterial color={worker.accent} flatShading />
        </mesh>
      );
    }
    if (worker.id === "petaniSawah") {
      return (
        <group position={[0.34, 0.58, 0.42]} rotation={[0.45, 0, -0.18]}>
          <mesh castShadow position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.035, 0.04, 1.12, 6]} />
            <meshStandardMaterial color={worker.accent} flatShading roughness={0.95} />
          </mesh>
          <mesh castShadow position={[0, -0.12, 0.08]} rotation={[1.2, 0, 0]}>
            <boxGeometry args={[0.24, 0.04, 0.12]} />
            <meshStandardMaterial color="#9aa4ad" flatShading roughness={0.65} metalness={0.2} />
          </mesh>
        </group>
      );
    }
    if (worker.id === "pilot") {
      return (
        <group position={[0, 0.8, 0.5]} rotation={[-0.58, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.46, 0.035, 0.26]} />
            <meshStandardMaterial color="#dbe5dc" flatShading roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.026, -0.015]}>
            <boxGeometry args={[0.27, 0.015, 0.14]} />
            <meshStandardMaterial color="#4c86b8" flatShading />
          </mesh>
          {[-0.14, 0.14].map((offsetX) => (
            <mesh key={offsetX} position={[offsetX, 0.045, 0.06]}>
              <cylinderGeometry args={[0.018, 0.018, 0.05, 6]} />
              <meshStandardMaterial color="#33443c" flatShading />
            </mesh>
          ))}
          <mesh position={[0, 0.045, 0.06]}>
            <cylinderGeometry args={[0.018, 0.018, 0.05, 6]} />
            <meshStandardMaterial color="#f26a1b" flatShading />
          </mesh>
        </group>
      );
    }
    if (worker.id === "petaniKebun") {
      return (
        <group position={[0.2, 0.78, 0.44]}>
          <mesh castShadow position={[0, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.13, 0.24, 8, 1, true]} />
            <meshStandardMaterial color={worker.accent} flatShading side={THREE.DoubleSide} />
          </mesh>
          <mesh castShadow position={[0, -0.1, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.03, 8]} />
            <meshStandardMaterial color="#7a5a3a" flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.12, 0]}>
            <sphereGeometry args={[0.09, 7, 6]} />
            <meshStandardMaterial color="#6fae7e" flatShading />
          </mesh>
        </group>
      );
    }
    return (
      <mesh castShadow position={[0, 0.88, 0.42]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.3, 0.42, 0.05]} />
        <meshStandardMaterial color={worker.accent} flatShading />
      </mesh>
    );
  };

  const [initialX, initialZ] = pushOutOfObstacles(x, z, obstacles);
  const initialLift = worker.id === "perakit" ? 0.18 : 0.12;
  const initialGround =
    groundY ?? terrainSurfaceMax(initialX, initialZ, 0.25, 0.12);

  return (
    <group
      ref={root}
      position={[initialX, initialGround + initialLift, initialZ]}
    >
      {!decorative && (
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.4, 0.5, 20]} />
          <meshBasicMaterial
            color={selected ? "#f26a1b" : hovered ? "#2f9e5e" : "#ffffff"}
            transparent
            opacity={selected || hovered ? 0.9 : 0.28}
            depthWrite={false}
          />
        </mesh>
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.42, 16]} />
        <meshBasicMaterial color="#16211c" transparent opacity={0.08} depthWrite={false} />
      </mesh>
      <group
        ref={body}
        rotation={[0, worker.facing, 0]}
        onPointerOver={decorative ? undefined : handlePointerOver}
        onPointerOut={decorative ? undefined : handlePointerOut}
        onClick={
          decorative
            ? undefined
            : (event) => {
                event.stopPropagation();
                const position: [number, number] = [
                  root.current?.position.x ?? x,
                  root.current?.position.z ?? z,
                ];
                onSelect(worker, position);
              }
        }
      >
        <group ref={leftLeg} position={[-0.14, 0.25, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.5, 0.18]} />
            <meshStandardMaterial color="#33443c" flatShading />
          </mesh>
        </group>
        <group ref={rightLeg} position={[0.14, 0.25, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.5, 0.18]} />
            <meshStandardMaterial color="#33443c" flatShading />
          </mesh>
        </group>
        <mesh castShadow position={[0, 0.8, 0]}>
          <boxGeometry args={[0.52, 0.6, 0.32]} />
          <meshStandardMaterial color={worker.shirt} flatShading />
        </mesh>
        <mesh ref={head} castShadow position={[0, 1.28, 0]}>
          <sphereGeometry args={[0.23, 10, 8]} />
          <meshStandardMaterial color="#e8c49c" flatShading />
        </mesh>
        <mesh castShadow position={[0, 1.46, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.1, 10]} />
          <meshStandardMaterial color="#ffffff" flatShading />
        </mesh>
        <group ref={leftArm} position={[-0.35, 1, 0]}>
          <mesh castShadow position={[0, -0.22, 0]}>
            <boxGeometry args={[0.14, 0.46, 0.14]} />
            <meshStandardMaterial color={worker.shirt} flatShading />
          </mesh>
        </group>
        <group ref={rightArm} position={[0.35, 1, 0]}>
          <mesh castShadow position={[0, -0.22, 0]}>
            <boxGeometry args={[0.14, 0.46, 0.14]} />
            <meshStandardMaterial color={worker.shirt} flatShading />
          </mesh>
        </group>
        {prop()}
        <group ref={bubble} position={[0.42, 1.86, 0]} visible={false}>
          <mesh>
            <sphereGeometry args={[0.13, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.08, -0.1, 0]}>
            <sphereGeometry args={[0.05, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          {[-0.05, 0, 0.05].map((offset) => (
            <mesh key={offset} position={[offset, 0.02, 0.12]}>
              <sphereGeometry args={[0.02, 6, 6]} />
              <meshBasicMaterial color="#f26a1b" />
            </mesh>
          ))}
        </group>
      </group>
      {hovered && (
        <Html position={[0, 2.05, 0]} center zIndexRange={[4, 1]} style={{ pointerEvents: "none" }}>
          <span className="lp3d-worker-tag"><i />{worker.name} Â· {worker.role}</span>
        </Html>
      )}
    </group>
  );
}

