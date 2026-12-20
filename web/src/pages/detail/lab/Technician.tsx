import { useEffect, useRef } from "react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { WorkshopActivity, WorkshopMember } from "../../../data/workshopTeam";

type TechnicianProps = {
  member: WorkshopMember;
  hovered: boolean;
  selected: boolean;
  paused: boolean;
  reducedMotion: boolean;
  hint: string;
  detailBadge: string;
  onHover: (id: string | null) => void;
  onSelect: (member: WorkshopMember) => void;
};

function staticPose(activity: WorkshopActivity) {
  switch (activity) {
    case "assembly-lead":
      return { bodyX: 0.16, headX: 0.22, leftArm: -0.9, rightArm: -1.02, rightZ: -0.18 };
    case "assembly-fetch":
      return { bodyX: 0.12, headX: 0.2, leftArm: -0.58, rightArm: -0.82, rightZ: -0.1 };
    case "design-print":
      return { bodyX: 0.06, headX: 0.12, leftArm: -0.62, rightArm: -0.62, rightZ: 0 };
    case "monitor-dev":
      return { bodyX: 0.04, headX: 0.08, leftArm: -0.58, rightArm: -0.7, rightZ: 0 };
    case "diagnose":
      return { bodyX: 0.1, headX: 0.12, leftArm: -0.55, rightArm: -0.82, rightZ: 0 };
    case "research-board":
      return { bodyX: 0.03, headX: 0.05, leftArm: -0.45, rightArm: -0.62, rightZ: 0.06 };
    case "documentation":
      return { bodyX: 0.06, headX: 0.14, leftArm: -0.6, rightArm: -0.74, rightZ: 0.04 };
  }
}

export function Technician({
  member,
  hovered,
  selected,
  paused,
  reducedMotion,
  hint,
  detailBadge,
  onHover,
  onSelect,
}: TechnicianProps) {
  const body = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const carry = useRef<THREE.Group>(null);
  const mark = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  const activity = member.activity;

  useFrame((state, delta) => {
    const pose = staticPose(activity);
    const ease = Math.min(1, delta * 4.5);

    if (mark.current) {
      if (paused || reducedMotion) {
        mark.current.position.y = 2.02;
        mark.current.rotation.y = 0;
      } else {
        mark.current.position.y = 2.02 + Math.sin(state.clock.elapsedTime * 2.2 + member.position[0]) * 0.035;
        mark.current.rotation.y += delta * 0.8;
      }
    }

    if (paused || reducedMotion) {
      if (body.current) {
        body.current.position.set(0, 0, 0);
        body.current.rotation.set(pose.bodyX, 0, 0);
      }
      if (head.current) head.current.rotation.set(pose.headX, 0, 0);
      if (leftArm.current) leftArm.current.rotation.set(pose.leftArm, 0, 0);
      if (rightArm.current) rightArm.current.rotation.set(pose.rightArm, 0, pose.rightZ);
      if (carry.current) carry.current.visible = false;
      return;
    }

    const time = state.clock.elapsedTime + member.position[0] * 0.37 + member.position[1] * 0.21;

    if (body.current) {
      body.current.position.x = 0;
      body.current.position.z = 0;
      body.current.position.y = Math.sin(time * 1.15) * 0.012;
      body.current.rotation.y = 0;
    }

    if (activity === "assembly-lead") {
      if (body.current) {
        body.current.position.x = Math.sin(time * 1.3) * 0.035;
        body.current.rotation.x = 0.16 + Math.sin(time * 2.4) * 0.02;
      }
      if (head.current) {
        head.current.rotation.x = 0.24;
        head.current.rotation.y = Math.sin(time * 0.7) * 0.12;
      }
      if (leftArm.current) leftArm.current.rotation.x = -0.9 + Math.sin(time * 2.1) * 0.1;
      if (rightArm.current) {
        rightArm.current.rotation.x = -1.05 + Math.sin(time * 4.6) * 0.14;
        rightArm.current.rotation.z = -0.18 + Math.sin(time * 4.6) * 0.1;
      }
      if (carry.current) carry.current.visible = false;
      return;
    }

    if (activity === "assembly-fetch") {
      const phase = (time * 0.22) % 1;
      let reachX = 0;
      let armX = -0.82;
      let carrying = false;

      if (phase < 0.25) {
        const progress = phase / 0.25;
        reachX = progress * 0.18;
        armX = -0.7 - progress * 0.45;
      } else if (phase < 0.55) {
        const progress = (phase - 0.25) / 0.3;
        reachX = 0.18 * (1 - progress);
        armX = -1.15 + progress * 0.35;
        carrying = true;
      } else if (phase < 0.8) {
        const progress = (phase - 0.55) / 0.25;
        reachX = -progress * 0.06;
        armX = -0.8 - progress * 0.3;
        carrying = true;
      } else {
        const progress = (phase - 0.8) / 0.2;
        reachX = -0.06 * (1 - progress);
        armX = -1.1 + progress * 0.4;
      }

      if (body.current) {
        body.current.position.x = reachX;
        body.current.position.z = Math.sin(time * 1.8) * 0.035;
        body.current.rotation.x = 0.12;
        body.current.rotation.y = Math.sin(time * 0.8) * 0.06;
      }
      if (head.current) {
        head.current.rotation.x = 0.2;
        head.current.rotation.y = -0.25 + Math.sin(time * 0.55) * 0.22;
      }
      if (leftArm.current) leftArm.current.rotation.x = -0.58 + Math.sin(time * 1.1) * 0.08;
      if (rightArm.current) {
        rightArm.current.rotation.x = armX;
        rightArm.current.rotation.z = -0.1 + Math.sin(time * 2.2) * 0.05;
      }
      if (carry.current) carry.current.visible = carrying;
      return;
    }

    if (activity === "design-print") {
      const glance = Math.sin(time * 0.35) > 0.62;
      if (body.current) {
        body.current.position.x = Math.sin(time * 1.1) * 0.018;
        body.current.rotation.x = 0.06;
      }
      if (head.current) {
        head.current.rotation.x = 0.12;
        head.current.rotation.y = THREE.MathUtils.lerp(head.current.rotation.y, glance ? -0.45 : Math.sin(time * 0.8) * 0.05, ease);
      }
      if (leftArm.current) leftArm.current.rotation.x = -0.62 + Math.sin(time * 8.4) * 0.1;
      if (rightArm.current) {
        rightArm.current.rotation.x = -0.62 + Math.sin(time * 8.4 + 1.8) * 0.1;
        rightArm.current.rotation.z = 0;
      }
      if (carry.current) carry.current.visible = false;
      return;
    }

    if (activity === "monitor-dev") {
      if (body.current) {
        body.current.position.x = Math.sin(time * 0.6) * 0.022;
        body.current.rotation.x = 0.04;
      }
      if (head.current) {
        head.current.rotation.x = 0.08;
        head.current.rotation.y = Math.sin(time * 0.55) * 0.32;
      }
      if (leftArm.current) leftArm.current.rotation.x = -0.58 + Math.sin(time * 9.2) * 0.08;
      if (rightArm.current) {
        rightArm.current.rotation.x = -0.62 + Math.sin(time * 8.7 + 1.6) * 0.07;
        rightArm.current.rotation.z = 0;
      }
      if (carry.current) carry.current.visible = false;
      return;
    }

    if (activity === "research-board") {
      const glance = Math.sin(time * 0.55) > 0.72;
      if (body.current) {
        body.current.position.x = Math.sin(time * 0.35) * 0.01;
        body.current.rotation.x = 0.03;
        body.current.rotation.y = THREE.MathUtils.lerp(body.current.rotation.y, glance ? 0.28 : 0, ease);
      }
      if (head.current) {
        head.current.rotation.x = 0.06;
        head.current.rotation.y = THREE.MathUtils.lerp(head.current.rotation.y, glance ? 0.52 : Math.sin(time * 0.45) * 0.08, ease);
      }
      if (leftArm.current) leftArm.current.rotation.x = -0.45 + Math.sin(time * 0.9) * 0.04;
      if (rightArm.current) {
        rightArm.current.rotation.x = glance ? -0.95 : -0.62 + Math.sin(time * 1.2) * 0.05;
        rightArm.current.rotation.z = glance ? 0.18 : 0.06;
      }
      if (carry.current) carry.current.visible = false;
      return;
    }

    if (activity === "documentation") {
      const write = Math.sin(time * 7.4);
      if (body.current) {
        body.current.position.x = Math.sin(time * 0.4) * 0.012;
        body.current.rotation.x = 0.08;
      }
      if (head.current) {
        head.current.rotation.x = 0.14 + Math.sin(time * 0.6) * 0.03;
        head.current.rotation.y = Math.sin(time * 0.35) * 0.12;
      }
      if (leftArm.current) leftArm.current.rotation.x = -0.62 + Math.sin(time * 1.1) * 0.04;
      if (rightArm.current) {
        rightArm.current.rotation.x = -0.74 + write * 0.05;
        rightArm.current.rotation.z = 0.04;
      }
      if (carry.current) carry.current.visible = false;
      return;
    }

    if (body.current) {
      body.current.position.x = Math.sin(time * 0.5) * 0.025;
      body.current.rotation.x = 0.1;
    }
    if (head.current) {
      head.current.rotation.x = 0.12;
      const lookAtAdika = member.id === "diagnostik" && Math.sin(time * 0.48) > 0.78;
      head.current.rotation.y = THREE.MathUtils.lerp(head.current.rotation.y, lookAtAdika ? -0.42 : Math.sin(time * 0.5) * 0.22, ease);
    }
    if (leftArm.current) leftArm.current.rotation.x = -0.55 + Math.sin(time * 1.2) * 0.03;
    if (rightArm.current) {
      const respond = member.id === "diagnostik" && Math.sin(time * 0.48) > 0.78;
      rightArm.current.rotation.x = respond ? -0.95 + Math.sin(time * 2.2) * 0.06 : -0.82 + Math.sin(time * 2.8) * 0.15;
      rightArm.current.rotation.z = respond ? -0.12 : 0;
    }
    if (carry.current) carry.current.visible = false;
  });

  return (
    <group position={[member.position[0], 0, member.position[1]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <ringGeometry args={[hovered || selected ? 0.62 : 0.5, hovered || selected ? 0.78 : 0.62, 28]} />
        <meshBasicMaterial
          color={selected ? "#f26a1b" : hovered ? "#2f9e5e" : "#34d399"}
          transparent
          opacity={hovered || selected ? 0.95 : 0.52}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.062, 0]}>
        <ringGeometry args={[0.24, 0.3, 24]} />
        <meshBasicMaterial
          color={selected ? "#f26a1b" : hovered ? "#2f9e5e" : "#dff7eb"}
          transparent
          opacity={hovered || selected ? 0.55 : 0.22}
          depthWrite={false}
        />
      </mesh>
      <group ref={mark} position={[0, 2.02, 0]} raycast={() => null}>
        <mesh castShadow rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.14, 0.34, 4]} />
          <meshStandardMaterial
            color={selected ? "#f26a1b" : hovered ? "#2f9e5e" : "#45c978"}
            emissive={selected ? "#f26a1b" : hovered ? "#2f9e5e" : "#1f7a49"}
            emissiveIntensity={selected || hovered ? 0.9 : 0.55}
            flatShading
          />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshBasicMaterial color={selected ? "#ffd2bf" : hovered ? "#bff0d4" : "#9ae8c0"} transparent opacity={selected || hovered ? 0.95 : 0.72} />
        </mesh>
      </group>
      <group
        rotation={[0, member.facing, 0]}
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(member.id);
        }}
        onPointerOut={(event) => {
          event.stopPropagation();
          onHover(null);
        }}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(member);
        }}
      >
        <group ref={body}>
          {[-0.15, 0.15].map((offset) => (
            <mesh key={offset} castShadow position={[offset, 0.27, 0]}>
              <boxGeometry args={[0.17, 0.52, 0.18]} />
              <meshStandardMaterial color="#33443c" flatShading />
            </mesh>
          ))}
          <mesh castShadow position={[0, 0.84, 0]}>
            <boxGeometry args={[0.56, 0.62, 0.36]} />
            <meshStandardMaterial color={member.shirt} flatShading />
          </mesh>
          <group ref={head} position={[0, 1.3, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.2, 8, 6]} />
              <meshStandardMaterial color="#e7c39b" flatShading />
            </mesh>
            <mesh castShadow position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.08, 10]} />
              <meshStandardMaterial color="#ffffff" flatShading />
            </mesh>
            {activity === "monitor-dev" && (
              <group position={[0, 0.02, 0]}>
                <mesh rotation={[0, 0, 0]}>
                  <torusGeometry args={[0.21, 0.018, 4, 12, Math.PI]} />
                  <meshStandardMaterial color="#16211c" flatShading />
                </mesh>
                {[-0.2, 0.2].map((x) => (
                  <mesh key={x} castShadow position={[x, -0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.05, 0.05, 0.05, 8]} />
                    <meshStandardMaterial color="#16211c" flatShading />
                  </mesh>
                ))}
              </group>
            )}
          </group>
          <group ref={leftArm} position={[-0.36, 0.9, 0]}>
            <mesh castShadow position={[0, -0.22, 0]}>
              <boxGeometry args={[0.13, 0.48, 0.13]} />
              <meshStandardMaterial color={member.shirt} flatShading />
            </mesh>
            {activity === "diagnose" && (
              <group position={[0, -0.5, 0.12]} rotation={[0.2, 0, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[0.2, 0.022, 0.26]} />
                  <meshStandardMaterial color="#394b43" flatShading />
                </mesh>
                <mesh position={[0, 0.014, 0]}>
                  <boxGeometry args={[0.17, 0.006, 0.21]} />
                  <meshBasicMaterial color="#8fd7c4" />
                </mesh>
              </group>
            )}
            {activity === "documentation" && (
              <group position={[0, -0.5, 0.1]} rotation={[0.35, 0, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[0.24, 0.03, 0.3]} />
                  <meshStandardMaterial color="#d9d2b6" flatShading />
                </mesh>
                <mesh position={[0, 0.02, 0]}>
                  <boxGeometry args={[0.2, 0.008, 0.25]} />
                  <meshStandardMaterial color="#f7f8f2" flatShading />
                </mesh>
                {[0.06, 0.02, -0.02, -0.06].map((z) => (
                  <mesh key={z} position={[0, 0.026, z]}>
                    <boxGeometry args={[0.13, 0.003, 0.008]} />
                    <meshBasicMaterial color="#2a7f97" />
                  </mesh>
                ))}
              </group>
            )}
          </group>
          <group ref={rightArm} position={[0.36, 0.9, 0]}>
            <mesh castShadow position={[0, -0.22, 0]}>
              <boxGeometry args={[0.13, 0.48, 0.13]} />
              <meshStandardMaterial color={member.shirt} flatShading />
            </mesh>
            {activity === "assembly-lead" && (
              <mesh castShadow position={[0, -0.51, 0.05]} rotation={[0, 0, -0.28]}>
                <cylinderGeometry args={[0.022, 0.022, 0.24, 6]} />
                <meshStandardMaterial color="#d8cfb2" flatShading />
              </mesh>
            )}
            {activity === "assembly-fetch" && (
              <group ref={carry} position={[0, -0.54, 0.1]} visible={false}>
                <mesh castShadow>
                  <boxGeometry args={[0.16, 0.1, 0.12]} />
                  <meshStandardMaterial color="#2a7f97" flatShading />
                </mesh>
                <mesh position={[0, 0.06, 0]}>
                  <boxGeometry args={[0.1, 0.018, 0.08]} />
                  <meshBasicMaterial color="#e8b44b" />
                </mesh>
              </group>
            )}
            {activity === "documentation" && (
              <mesh castShadow position={[0, -0.5, 0.08]} rotation={[0.5, 0, 0]}>
                <cylinderGeometry args={[0.014, 0.014, 0.2, 6]} />
                <meshStandardMaterial color="#e46b24" flatShading />
              </mesh>
            )}
          </group>
          <mesh castShadow position={[0, 0.9, 0.3]}>
            <boxGeometry args={[0.28, 0.2, 0.06]} />
            <meshStandardMaterial color={member.accent} flatShading />
          </mesh>
        </group>
      </group>
            <Html position={[0, 2.48, 0]} center zIndexRange={[8, 4]} style={{ pointerEvents: "auto" }}>
        <button
          type="button"
          className={`lab-marker-badge ${hovered || selected ? "is-active" : ""}`}
          aria-label={`${detailBadge}: ${member.name}`}
          onPointerOver={(event) => {
            event.stopPropagation();
            onHover(member.id);
          }}
          onPointerOut={(event) => {
            event.stopPropagation();
            onHover(null);
          }}
          onClick={(event) => {
            event.stopPropagation();
            onSelect(member);
          }}
        >
          <span className="lab-marker-badge-dot" aria-hidden="true" />
          <span>{detailBadge}</span>
        </button>
      </Html>
      {hovered && (
        <Html position={[0, 3.02, 0]} center zIndexRange={[9, 5]} style={{ pointerEvents: "none" }}>
          <div className="lab-tooltip" role="tooltip">
            <strong>{member.name}</strong>
            <span>{member.division} · {member.role}</span>
            <em>{hint}</em>
          </div>
        </Html>
      )}
    </group>
  );
}

