import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { LandingTheme } from "../../landing/scene/theme";

function WallClock({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const minute = useRef<THREE.Group>(null);
  const hour = useRef<THREE.Group>(null);
  const second = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (paused || reducedMotion) return;
    const s = state.clock.elapsedTime;
    if (second.current) second.current.rotation.z = -((s % 60) / 60) * Math.PI * 2;
    if (minute.current) minute.current.rotation.z = -(((s / 60) % 60) / 60) * Math.PI * 2;
    if (hour.current) hour.current.rotation.z = -(((s / 3600) % 12) / 12) * Math.PI * 2;
  });
  return (
    <group position={[3.4, 3.85, -4.78]}>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.32, 0.05, 24]} /><meshStandardMaterial color="#f7f8f2" /></mesh>
      <mesh position={[0, 0, 0.035]}><torusGeometry args={[0.32, 0.02, 6, 24]} /><meshStandardMaterial color="#394b43" /></mesh>
      <group ref={hour} position={[0, 0, 0.05]}><mesh position={[0, 0.08, 0]}><boxGeometry args={[0.024, 0.17, 0.01]} /><meshBasicMaterial color="#16211c" /></mesh></group>
      <group ref={minute} position={[0, 0, 0.055]}><mesh position={[0, 0.11, 0]}><boxGeometry args={[0.015, 0.23, 0.01]} /><meshBasicMaterial color="#16211c" /></mesh></group>
      <group ref={second} position={[0, 0, 0.06]}><mesh position={[0, 0.12, 0]}><boxGeometry args={[0.008, 0.26, 0.008]} /><meshBasicMaterial color="#e46b24" /></mesh></group>
    </group>
  );
}

function ServerLeds({ paused, reducedMotion, theme }: { paused: boolean; reducedMotion: boolean; theme: LandingTheme }) {
  const refs = useRef<THREE.MeshStandardMaterial[]>([]);
  const base = theme === "night" ? 2.4 : 1.1;
  useFrame((state) => {
    if (paused || reducedMotion) return;
    const t = state.clock.elapsedTime;
    refs.current.forEach((m, i) => { if (m) m.emissiveIntensity = base + (Math.sin(t * 2.4 + i * 0.9) > 0.2 ? 1.0 : 0.15); });
  });
  const positions: [number, number, number, string][] = [];
  [-5.7, -4.65].forEach((x) => { for (let i = 0; i < 7; i++) positions.push([x + 0.22, 0.35 + i * 0.26, -2.33, i % 3 === 0 ? "#60a5fa" : "#34d399"]); });
  return <group>{positions.map((p, i) => <mesh key={i} position={[p[0], p[1], p[2]]}><boxGeometry args={[0.08, 0.04, 0.02]} /><meshStandardMaterial ref={(m) => { if (m) refs.current[i] = m; }} color={p[3]} emissive={p[3]} emissiveIntensity={base} /></mesh>)}</group>;
}

function ScreenPulse({ paused, reducedMotion, dark }: { paused: boolean; reducedMotion: boolean; dark: boolean }) {
  const ref = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state) => { if (!ref.current || paused || reducedMotion) return; ref.current.emissiveIntensity = (dark ? 0.36 : 0.16) + Math.sin(state.clock.elapsedTime * 1.4) * 0.05; });
  return <mesh position={[2.17, 2.27, -4.632]}><planeGeometry args={[3.1, 2.0]} /><meshStandardMaterial ref={ref} color="#132b45" emissive="#2563eb" emissiveIntensity={dark ? 0.36 : 0.16} transparent opacity={0.12} /></mesh>;
}

function MonitorGlow({ paused, reducedMotion, dark }: { paused: boolean; reducedMotion: boolean; dark: boolean }) {
  const refs = useRef<THREE.MeshStandardMaterial[]>([]);
  useFrame((state) => {
    if (paused || reducedMotion) return;
    const t = state.clock.elapsedTime;
    refs.current.forEach((m, i) => { if (m) m.emissiveIntensity = (dark ? 1.1 : 1.3) + Math.sin(t * 1.8 + i) * 0.08; });
  });
  const monitors: [number, number, number, number, number, string][] = [
    [-5.26, 1.08, 1.23, 0.74, 0.44, "#163d2b"],
    [-4.4, 1.1, 1.21, 0.82, 0.48, "#15324a"],
    [-3.54, 1.08, 1.23, 0.74, 0.44, "#163d2b"],
  ];
  return <group>{monitors.map((m, i) => <mesh key={i} position={[m[0], m[1], m[2]]}><planeGeometry args={[m[3], m[4]]} /><meshStandardMaterial ref={(mat) => { if (mat) refs.current[i] = mat; }} color={m[5]} emissive={m[5]} emissiveIntensity={dark ? 1.1 : 1.3} transparent opacity={0.18} /></mesh>)}</group>;
}

export function ContactLife({ paused, reducedMotion, theme }: { paused: boolean; reducedMotion: boolean; theme: LandingTheme }) {
  const dark = theme === "night";
  return (
    <group>
      <WallClock paused={paused} reducedMotion={reducedMotion} />
      <ServerLeds paused={paused} reducedMotion={reducedMotion} theme={theme} />
      <ScreenPulse paused={paused} reducedMotion={reducedMotion} dark={dark} />
      <MonitorGlow paused={paused} reducedMotion={reducedMotion} dark={dark} />
    </group>
  );
}
