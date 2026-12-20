import { Html } from "@react-three/drei";
import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = {
  id: string;
  label: string;
  detail: string;
  position: [number, number, number];
  cardPosition: [number, number, number];
  size?: [number, number, number];
  hoveredId: string | null;
  activeId: string | null;
  paused: boolean;
  reducedMotion: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
};

export function ContactHotspot({ id, label, detail, position, cardPosition, size = [1.2, 1.2, 1.2], hoveredId, activeId, paused, reducedMotion, onHover, onSelect }: Props) {
  const ring = useRef<THREE.Mesh>(null);
  const hovered = hoveredId === id;
  const active = activeId === id;
  const show = hovered || active;
  useEffect(() => () => { document.body.style.cursor = "auto"; }, []);
  useFrame((state) => {
    if (!ring.current) return;
    const t = state.clock.elapsedTime;
    const base = active ? 1.12 : hovered ? 1.06 : 1;
    const pulse = !paused && !reducedMotion && show ? 1 + Math.sin(t * 2.4) * 0.025 : 1;
    ring.current.scale.setScalar(base * pulse);
    const mat = ring.current.material as THREE.MeshBasicMaterial;
    mat.opacity = active ? 0.28 : hovered ? 0.18 : 0;
  });
  return (
    <group position={position}>
      <mesh
        onPointerOver={(e) => { e.stopPropagation(); onHover(id); document.body.style.cursor = "pointer"; }}
        onPointerOut={(e) => { e.stopPropagation(); onHover(null); document.body.style.cursor = "auto"; }}
        onClick={(e) => { e.stopPropagation(); onSelect(id); }}
      >
        <boxGeometry args={size} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, -size[1] / 2 + 0.02, 0]}>
        <ringGeometry args={[Math.max(size[0], size[2]) * 0.42, Math.max(size[0], size[2]) * 0.5, 32]} />
        <meshBasicMaterial color={active ? "#34d399" : "#7dd3fc"} transparent opacity={0} />
      </mesh>
      {show && (
        <Html position={cardPosition} center distanceFactor={16} zIndexRange={[30, 0]} style={{ pointerEvents: active ? "auto" : "none" }}>
          <div
            style={{ minWidth: 160, maxWidth: 210, padding: "9px 11px", borderRadius: 12, background: "rgba(12,20,30,.88)", border: "1px solid rgba(203,213,225,.28)", color: "#f1f5f9", backdropFilter: "blur(10px)", boxShadow: "0 12px 28px rgba(0,0,0,.28)", fontFamily: "Inter, system-ui, sans-serif" }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.4, color: "#34d399", marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 11, lineHeight: 1.45, color: "#c1ced9" }}>{detail}</div>
          </div>
        </Html>
      )}
    </group>
  );
}
