import { Component, type ReactNode, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SceneFallback } from "../../landing/scene/core/SceneFallback";
import { LAB_THEMES, type LabThemePreset } from "../lab/labTheme";
import type { LandingTheme } from "../../landing/scene/theme";
import { ContactRoom } from "./ContactRoom";

type ContactSceneProps = { paused: boolean; reducedMotion: boolean; theme: LandingTheme; label?: string };
type BoundaryState = { hasError: boolean };

class ContactErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() { return this.state.hasError ? this.props.fallback : this.props.children; }
}

function ContactCeilingLights({ preset }: { preset: LabThemePreset }) {
  if (!preset.lightsOn) return null;
  return (
    <group>
      {[-3.2, 0, 3.2].map((x, index) => (
        <pointLight
          key={x}
          position={[x, 4.35, index === 1 ? 0.2 : -0.8]}
          intensity={preset.lampIntensity}
          distance={16}
          decay={2}
          color={preset.lampColor}
        />
      ))}
    </group>
  );
}

function Cloud({ position, scale = 1, speed = 0.08, phase = 0, paused, reducedMotion }: { position: [number, number, number]; scale?: number; speed?: number; phase?: number; paused: boolean; reducedMotion: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current || paused || reducedMotion) return;
    ref.current.position.x = position[0] + Math.sin(state.clock.elapsedTime * speed + phase) * 1.4;
  });
  return (
    <group ref={ref} position={position} scale={scale}>
      <mesh castShadow><sphereGeometry args={[0.9, 12, 12]} /><meshStandardMaterial color="#ffffff" roughness={1} /></mesh>
      <mesh position={[0.85, -0.1, 0]} castShadow><sphereGeometry args={[0.72, 12, 12]} /><meshStandardMaterial color="#f8fbff" roughness={1} /></mesh>
      <mesh position={[-0.85, -0.12, 0.1]} castShadow><sphereGeometry args={[0.68, 12, 12]} /><meshStandardMaterial color="#f8fbff" roughness={1} /></mesh>
      <mesh position={[0.25, 0.35, -0.05]} castShadow><sphereGeometry args={[0.58, 12, 12]} /><meshStandardMaterial color="#ffffff" roughness={1} /></mesh>
    </group>
  );
}

function SkyObjects({ theme, paused, reducedMotion }: { theme: LandingTheme; paused: boolean; reducedMotion: boolean }) {
  const sunRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!sunRef.current || paused || reducedMotion) return;
    sunRef.current.rotation.z = state.clock.elapsedTime * 0.08;
  });
  return (
    <group>
      {theme === "night" ? (
        <group position={[10, 10.5, -18]}>
          <mesh><sphereGeometry args={[1.25, 24, 24]} /><meshStandardMaterial color="#f4f7ff" emissive="#dbeafe" emissiveIntensity={1.2} /></mesh>
          <mesh position={[0.35, 0.15, 0.9]}><sphereGeometry args={[1.05, 24, 24]} /><meshBasicMaterial color="#12243a" /></mesh>
          <pointLight position={[0, 0, 2]} intensity={0.8} distance={30} color="#dbeafe" />
          {[[ -4,2.5,-2],[ -8,4,-4],[ -1,5,-3],[ 3,3.5,-5],[ -6,1,-6]].map((p,i)=>(
            <mesh key={i} position={p as [number,number,number]}><sphereGeometry args={[0.08,8,8]} /><meshBasicMaterial color="#ffffff" /></mesh>
          ))}
        </group>
      ) : (
        <group position={[16, 11, -18]}>
          <mesh ref={sunRef}><circleGeometry args={[1.7, 32]} /><meshBasicMaterial color={theme === "sunset" ? "#ffbf69" : "#fde68a"} /></mesh>
          <mesh position={[0, 0, -0.1]}><circleGeometry args={[2.5, 32]} /><meshBasicMaterial color={theme === "sunset" ? "#fb923c" : "#fde68a"} transparent opacity={0.18} /></mesh>
          <pointLight position={[0, 0, 2]} intensity={theme === "sunset" ? 1.2 : 1.6} distance={40} color={theme === "sunset" ? "#fdba74" : "#fff7cc"} />
        </group>
      )}
      <Cloud position={[-8, 8.5, -14]} scale={1.2} speed={0.06} phase={0} paused={paused} reducedMotion={reducedMotion} />
      <Cloud position={[-2, 7.8, -16]} scale={0.9} speed={0.07} phase={1.4} paused={paused} reducedMotion={reducedMotion} />
      <Cloud position={[5, 9.2, -15]} scale={1.1} speed={0.05} phase={2.2} paused={paused} reducedMotion={reducedMotion} />
    </group>
  );
}

export function ContactScene({ paused, reducedMotion, theme, label = "Kontak" }: ContactSceneProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const preset = LAB_THEMES[theme];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setActiveId(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <ContactErrorBoundary fallback={<SceneFallback label={label} />}>
      <Canvas
        shadows={!reducedMotion}
        dpr={[1, 1.5]}
        frameloop={paused ? "never" : "always"}
        camera={{ position: [-19.5, 12, 19.5], fov: 32, near: 0.1, far: 120 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        style={{ width: "100%", height: "100%" }}
        onCreated={({ camera }) => {
          camera.lookAt(0.8, 0.9, -0.2);
          camera.updateProjectionMatrix();
        }}
        onPointerMissed={() => { setHoveredId(null); setActiveId(null); }}
      >
        <color attach="background" args={[preset.background]} />
        <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />
        <ambientLight intensity={preset.ambient.intensity} color={preset.ambient.color} />
        <directionalLight
          castShadow
          position={preset.sun.position}
          intensity={preset.sun.intensity}
          color={preset.sun.color}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />
        <directionalLight position={preset.fill.position} intensity={preset.fill.intensity} color={preset.fill.color} />
        <SkyObjects theme={theme} paused={paused} reducedMotion={reducedMotion} />
        <ContactCeilingLights preset={preset} />
        <group position={[0.2, -1.45, 0]}>
          <ContactRoom
            theme={theme}
            paused={paused}
            reducedMotion={reducedMotion}
            hoveredId={hoveredId}
            activeId={activeId}
            onHover={setHoveredId}
            onSelect={(id) => setActiveId((cur) => (cur === id ? null : id))}
          />
        </group>
      </Canvas>
    </ContactErrorBoundary>
  );
}
