import { Html } from "@react-three/drei";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { LandingTheme } from "../../landing/scene/theme";
import { useLandingI18n } from "../../../i18n/useLandingI18n";
import { ContactHotspot } from "./ContactHotspot";
import { ContactLife } from "./ContactLife";

const PALETTE: Record<LandingTheme, { floorA: string; floorB: string; wall: string; wallAccent: string; glass: string; frame: string; desk: string; accent: string; screen: string; panelA: string; panelB: string; badgeBg: string; badgeText: string; badgeBorder: string }> = {
  day: {
    floorA: "#f4f6f2", floorB: "#e9efe8", wall: "#e8ede6", wallAccent: "#dde5dc", glass: "#d4e6ef", frame: "#7f948a", desk: "#8b7258",
    accent: "#f59e0b", screen: "#101826", panelA: "#132033", panelB: "#16324f", badgeBg: "rgba(248,252,255,.94)", badgeText: "#163047", badgeBorder: "rgba(22,48,71,.18)",
  },
  sunset: {
    floorA: "#efe6da", floorB: "#e2d4c4", wall: "#ddd0c1", wallAccent: "#d2c3b2", glass: "#d8c9bf", frame: "#8a8278", desk: "#7f654f",
    accent: "#f59e0b", screen: "#101826", panelA: "#132033", panelB: "#16324f", badgeBg: "rgba(255,247,237,.94)", badgeText: "#2d3748", badgeBorder: "rgba(45,55,72,.18)",
  },
  night: {
    floorA: "#dce5df", floorB: "#cedad2", wall: "#c6d3cc", wallAccent: "#b8c8bf", glass: "#9bb8c8", frame: "#6f827a", desk: "#72604d",
    accent: "#fbbf24", screen: "#0b1220", panelA: "#0f1d30", panelB: "#132b45", badgeBg: "rgba(12,20,30,.84)", badgeText: "#f8fafc", badgeBorder: "rgba(255,255,255,.18)",
  },
};

type BadgeIcon = "signal" | "location" | "instagram" | "link" | "wa";

function BadgeGlyph({ icon }: { icon: BadgeIcon }) {
  const common = { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (icon === "location") return <svg {...common}><path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>;
  if (icon === "signal") return <svg {...common}><path d="M5 19v-4M10 19V9M15 19V5M20 19v-8"/></svg>;
  if (icon === "instagram") return <svg {...common}><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3.5"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>;
  if (icon === "link") return <svg {...common}><path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1L11.3 4.6"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 1 0 7.1 7.1l1.7-1.7"/></svg>;
  return <svg {...common}><path d="M20 11.5a8 8 0 0 1-11.9 7L4 20l1.6-4A8 8 0 1 1 20 11.5Z"/><path d="M9.3 9.2c.2-.4.4-.4.6-.4h.5c.1 0 .3 0 .4.3l.7 1.7c.1.1.1.3 0 .5l-.3.4c-.1.1-.2.3 0 .5.2.4.9 1.4 2.1 2 .3.2.5.1.6 0l.5-.6c.1-.2.3-.2.5-.1l1.6.8c.2.1.3.2.3.3v.5c0 .3-.2.8-.7 1-.5.3-1.2.4-2.5 0-1.3-.5-3-1.9-3.9-3.3-.8-1.4-.8-2.5-.6-3.1Z" fill="currentColor" stroke="none"/></svg>;
}

type BadgeProps = { id: string; position: [number, number, number]; theme: LandingTheme; icon: BadgeIcon; label: string; detail: string; href?: string; reducedMotion: boolean; hoveredId: string | null; activeId: string | null; onHover: (id: string | null) => void; onSelect: (id: string) => void };
function Badge({ id, position, theme, icon, label, detail, href, reducedMotion, hoveredId, activeId, onHover, onSelect }: BadgeProps) {
  const p = PALETTE[theme];
  const active = activeId === id;
  const hovered = hoveredId === id;
  return (
    <Html position={position} center distanceFactor={18} style={{ pointerEvents: "auto" }}>
      <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
        <button
          type="button"
          aria-label={label}
          onPointerEnter={() => onHover(id)}
          onPointerLeave={() => onHover(null)}
          onFocus={() => onHover(id)}
          onBlur={() => onHover(null)}
          onClick={() => onSelect(id)}
          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, background: active ? "#f59e0b" : p.badgeBg, color: active ? "#111827" : p.badgeText, border: `1px solid ${active ? "#f59e0b" : p.badgeBorder}`, borderRadius: 999, backdropFilter: "blur(6px)", boxShadow: active ? "0 10px 24px rgba(245,158,11,.35)" : "0 6px 18px rgba(0,0,0,.12)", transform: reducedMotion ? undefined : hovered || active ? "scale(1.06)" : "scale(1)", transition: reducedMotion ? "none" : "all .16s ease", cursor: "pointer" }}
        >
          <BadgeGlyph icon={icon} />
        </button>
        {(hovered || active) && (
          <div style={{ position: "absolute", bottom: "calc(100% + 10px)", left: "50%", transform: "translateX(-50%)", minWidth: 160, maxWidth: 210, padding: "9px 11px", borderRadius: 12, background: "rgba(12,20,30,.92)", border: "1px solid rgba(203,213,225,.28)", color: "#f1f5f9", boxShadow: "0 14px 30px rgba(0,0,0,.28)", backdropFilter: "blur(10px)", fontFamily: "Inter, system-ui, sans-serif", textAlign: "left", zIndex: 40 }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.3, color: "#4ade80", marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 11, lineHeight: 1.45, color: "#e2e8f0", marginBottom: href ? 8 : 0 }}>{detail}</div>
            {href && active && <a href={href} target="_blank" rel="noreferrer" style={{ display: "inline-flex", padding: "5px 8px", borderRadius: 8, background: "rgba(74,222,128,.14)", border: "1px solid rgba(74,222,128,.35)", color: "#86efac", fontSize: 11, fontWeight: 700, textDecoration: "none" }}>Buka</a>}
          </div>
        )}
      </div>
    </Html>
  );
}

function ServerRack({ position, theme }: { position: [number, number, number]; theme: LandingTheme }) {
  const dark = theme === "night";
  return (
    <group position={position}>
      <mesh position={[0, 1.15, 0]} castShadow><boxGeometry args={[0.95, 2.3, 0.72]} /><meshStandardMaterial color="#1f2937" roughness={0.6} /></mesh>
      <mesh position={[0, 1.15, 0.365]}><boxGeometry args={[0.82, 2.1, 0.02]} /><meshStandardMaterial color="#111827" /></mesh>
      {Array.from({ length: 6 }).map((_, i) => (
        <mesh key={i} position={[0, 0.45 + i * 0.33, 0.37]}><boxGeometry args={[0.72, 0.015, 0.01]} /><meshStandardMaterial color="#334155" /></mesh>
      ))}
      {!dark ? null : <pointLight position={[0.4, 1.2, 0.7]} intensity={0.25} distance={2.2} color="#60a5fa" />}
    </group>
  );
}

function Monitor({ position, args = [1.1, 0.65, 0.06] as [number, number, number], color = "#15324a" }: { position: [number, number, number]; args?: [number, number, number]; color?: string }) {
  return (
    <group position={position}>
      <mesh castShadow><boxGeometry args={args} /><meshStandardMaterial color="#111827" roughness={0.45} /></mesh>
      <mesh position={[0, 0, args[2] / 2 + 0.01]}><planeGeometry args={[args[0] - 0.08, args[1] - 0.08]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} /></mesh>
    </group>
  );
}

function Person({ position, body = "#334155", accent = "#f59e0b", sitting = false, paused = false, reducedMotion = false, seed = 0 }: { position: [number, number, number]; body?: string; accent?: string; sitting?: boolean; paused?: boolean; reducedMotion?: boolean; seed?: number }) {
  const y = sitting ? -0.2 : 0;
  const head = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (paused || reducedMotion) return;
    const t = state.clock.elapsedTime + seed;
    if (head.current) { head.current.rotation.y = Math.sin(t * 0.7) * 0.08; head.current.rotation.x = Math.sin(t * 0.45) * 0.03; }
    if (torso.current) { torso.current.position.y = 0.42 + y + Math.sin(t * 1.2) * 0.008; }
  });
  return (
    <group position={position}>
      <mesh ref={torso} position={[0, 0.42 + y, 0]} castShadow><capsuleGeometry args={[0.17, sitting ? 0.32 : 0.48, 4, 8]} /><meshStandardMaterial color={body} /></mesh>
      <group ref={head} position={[0, 0.92 + y, 0]}>
        <mesh castShadow><sphereGeometry args={[0.15, 12, 12]} /><meshStandardMaterial color="#d6b08a" /></mesh>
      </group>
      <mesh position={[0, 0.52 + y, 0.11]}><boxGeometry args={[0.2, 0.18, 0.08]} /><meshStandardMaterial color={accent} /></mesh>
      {sitting && <mesh position={[0, 0.12, 0.05]} castShadow><boxGeometry args={[0.34, 0.12, 0.34]} /><meshStandardMaterial color="#1f2937" /></mesh>}
    </group>
  );
}

function Plant({ position, theme }: { position: [number, number, number]; theme: LandingTheme }) {
  const dark = theme === "night";
  const leaf = dark ? "#2f6b45" : "#4d8b57";
  const leaf2 = dark ? "#347a52" : "#5b9963";
  return (
    <group position={position}>
      <mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.24, 0.18, 0.4, 12]} /><meshStandardMaterial color="#6b7280" roughness={0.85} /></mesh>
      <mesh position={[0, 0.44, 0]} castShadow><sphereGeometry args={[0.27, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#374151" /></mesh>
      <mesh position={[0, 0.64, 0]} castShadow><icosahedronGeometry args={[0.28, 0]} /><meshStandardMaterial color={leaf} roughness={0.95} /></mesh>
      <mesh position={[0.14, 0.76, 0.05]} castShadow><icosahedronGeometry args={[0.18, 0]} /><meshStandardMaterial color={leaf2} roughness={0.95} /></mesh>
      <mesh position={[-0.12, 0.74, -0.04]} castShadow><icosahedronGeometry args={[0.16, 0]} /><meshStandardMaterial color={leaf2} roughness={0.95} /></mesh>
    </group>
  );
}

function LoungeSet({ position, theme }: { position: [number, number, number]; theme: LandingTheme }) {
  const dark = theme === "night";
  const sofa = dark ? "#3f4b57" : "#566575";
  const sofaBack = dark ? "#4b5968" : "#657789";
  return (
    <group position={position}>
      <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[2.7, 0.4, 0.95]} /><meshStandardMaterial color={sofa} /></mesh>
      <mesh position={[-0.95, 0.2, 0.55]} castShadow><boxGeometry args={[0.8, 0.4, 0.95]} /><meshStandardMaterial color={sofa} /></mesh>
      <mesh position={[0.95, 0.2, 0.55]} castShadow><boxGeometry args={[0.8, 0.4, 0.95]} /><meshStandardMaterial color={sofa} /></mesh>
      <mesh position={[0, 0.48, -0.34]} castShadow><boxGeometry args={[2.7, 0.52, 0.26]} /><meshStandardMaterial color={sofaBack} /></mesh>
      <mesh position={[-1.22, 0.48, 0.36]} castShadow><boxGeometry args={[0.26, 0.52, 1.34]} /><meshStandardMaterial color={sofaBack} /></mesh>
      <mesh position={[1.22, 0.48, 0.36]} castShadow><boxGeometry args={[0.26, 0.52, 1.34]} /><meshStandardMaterial color={sofaBack} /></mesh>
      <mesh position={[0, 0.3, 0.52]} castShadow><cylinderGeometry args={[0.52, 0.52, 0.08, 28]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
      <mesh position={[0, 0.345, 0.52]} castShadow rotation={[0.1, 0, 0]}><boxGeometry args={[0.34, 0.02, 0.24]} /><meshStandardMaterial color="#111827" /></mesh>
      <mesh position={[0.18, 0.35, 0.6]} castShadow rotation={[0, -0.25, 0]}><boxGeometry args={[0.16, 0.015, 0.22]} /><meshStandardMaterial color="#e5e7eb" /></mesh>
    </group>
  );
}

function ContactExterior({ theme }: { theme: LandingTheme }) {
  const dark = theme === "night";
  const ground = dark ? "#55675c" : "#8ca082";
  const ground2 = dark ? "#4d5f54" : "#819479";
  const path = dark ? "#59665f" : "#9ca9a2";
  return (
    <group>
      <mesh receiveShadow position={[0, -0.34, 0]}><boxGeometry args={[34, 0.3, 24]} /><meshStandardMaterial color={dark ? "#66786f" : "#9aa9a1"} roughness={0.96} /></mesh>
      <mesh receiveShadow position={[0, -0.205, 0]}><boxGeometry args={[20.5, 0.03, 14.5]} /><meshStandardMaterial color={dark ? "#3f4c45" : "#7a877f"} roughness={0.9} /></mesh>
      {[[0, -7.0, 20.4, 0.18],[0,7.0,20.4,0.18],[-10.15,0,0.18,14.2],[10.15,0,0.18,14.2]].map(([x,z,w,d],i)=>(
        <mesh key={`tape-${i}`} receiveShadow position={[x,-0.18,z]}><boxGeometry args={[w,0.02,d]} /><meshStandardMaterial color={i<2?"#d7b23a":"#c79f2c"} roughness={0.8} /></mesh>
      ))}
      {[[0, -7.15, 20.6, 0.12],[0,7.15,20.6,0.12],[-10.3,0,0.12,14.4],[10.3,0,0.12,14.4]].map(([x,z,w,d],i)=>(
        <mesh key={`stripe-${i}`} position={[x,-0.175,z]}><boxGeometry args={[w,0.012,d]} /><meshStandardMaterial color="#394b43" roughness={0.9} /></mesh>
      ))}
      <mesh receiveShadow position={[-14.2, -0.2, -1.5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[12, 20]} /><meshStandardMaterial color={ground} roughness={1} /></mesh>
      <mesh receiveShadow position={[0, -0.2, -12.2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[40, 10]} /><meshStandardMaterial color={ground2} roughness={1} /></mesh>
      <mesh receiveShadow position={[-13.4, -0.19, -9.8]} rotation={[-Math.PI / 2, 0, 0.18]}><planeGeometry args={[7.5, 3]} /><meshStandardMaterial color={path} roughness={0.95} /></mesh>
      <mesh receiveShadow position={[-12.6, -0.19, -4.2]} rotation={[-Math.PI / 2, 0, -0.08]}><planeGeometry args={[3.2, 5.2]} /><meshStandardMaterial color={dark ? "#66746c" : "#a8b4ad"} roughness={0.95} /></mesh>
      {[[-14.5,-8.2,1.0],[-16,-5.0,0.85],[-13.2,-13.0,1.15],[-8.8,-12.8,0.95],[5.8,-13.4,1.1]].map(([x,z,s],i)=>(
        <group key={`tree-${i}`} position={[x,-0.22,z]} scale={[s,s,s]}>
          <mesh castShadow position={[0,0.8,0]}><cylinderGeometry args={[0.12,0.16,1.6,6]} /><meshStandardMaterial color="#7a6244" flatShading /></mesh>
          <mesh castShadow position={[0,1.9,0]}><coneGeometry args={[0.9,1.8,7]} /><meshStandardMaterial color={i%2===0?"#5f8f58":"#4f8250"} flatShading /></mesh>
          <mesh castShadow position={[0,2.8,0]}><coneGeometry args={[0.65,1.3,7]} /><meshStandardMaterial color={i%2===0?"#6aa062":"#588f58"} flatShading /></mesh>
        </group>
      ))}
      {[[-11.5,-6.5],[-13.2,-2.0],[-6.0,-12.0],[2.5,-12.6],[11.2,-11.0]].map(([x,z],i)=>(
        <mesh key={`bush-${i}`} castShadow position={[x,0.02,z]}><sphereGeometry args={[0.42+(i%3)*0.1,7,6]} /><meshStandardMaterial color={i%2===0?"#739f63":"#5f8f58"} flatShading /></mesh>
      ))}
      {/* exterior details */}
      <group position={[-8.5, -0.16, 4.5]}>
        <mesh castShadow position={[0, 0.45, 0]}><boxGeometry args={[1.8, 0.9, 0.8]} /><meshStandardMaterial color={dark ? "#475569" : "#94a3b8"} /></mesh>
        <mesh position={[0, 0.92, 0]}><boxGeometry args={[1.9, 0.08, 0.9]} /><meshStandardMaterial color="#64748b" /></mesh>
      </group>
      <group position={[8.8, -0.16, 3.8]}>
        <mesh castShadow position={[0, 1.1, 0]}><cylinderGeometry args={[0.08, 0.1, 2.2, 8]} /><meshStandardMaterial color="#64748b" /></mesh>
        <mesh position={[0, 2.15, 0.25]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.22, 0.28, 0.18, 12]} /><meshStandardMaterial color="#94a3b8" /></mesh>
        <mesh position={[0, 2.15, 0.42]}><sphereGeometry args={[0.08, 10, 10]} /><meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={dark ? 1.8 : 0.2} /></mesh>
        {dark && <pointLight position={[0, 2.0, 0.5]} intensity={0.9} distance={6} color="#fde68a" />}
      </group>
      <group position={[4.2, -0.18, 6.2]} rotation={[0, -0.2, 0]}>
        <mesh receiveShadow position={[0, 0.03, 0]}><boxGeometry args={[2.4, 0.06, 0.9]} /><meshStandardMaterial color={dark ? "#64748b" : "#b8c5b8"} /></mesh>
        <mesh castShadow position={[-0.9, 0.35, 0]}><boxGeometry args={[0.08, 0.7, 0.7]} /><meshStandardMaterial color="#475569" /></mesh>
        <mesh castShadow position={[0.9, 0.35, 0]}><boxGeometry args={[0.08, 0.7, 0.7]} /><meshStandardMaterial color="#475569" /></mesh>
      </group>
      <mesh position={[0, 1.5, -17]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[48, 12]} /><meshBasicMaterial color={dark ? "#274763" : "#c6d1c8"} transparent opacity={dark ? 0.3 : 0.45} /></mesh>
    </group>
  );
}

type Props = { theme: LandingTheme; paused: boolean; reducedMotion: boolean; hoveredId: string | null; activeId: string | null; onHover: (id: string | null) => void; onSelect: (id: string) => void };
export function ContactRoom({ theme, paused, reducedMotion, hoveredId, activeId, onHover, onSelect }: Props) {
  const p = PALETTE[theme];
  const dark = theme === "night";
  const { t } = useLandingI18n();
  const hs = t.scene.contact.hotspots;
  const hotspot = (id: keyof typeof hs, position: [number,number,number], cardPosition: [number,number,number], size: [number,number,number]) => (
    <ContactHotspot id={id} label={hs[id].label} detail={hs[id].detail} position={position} cardPosition={cardPosition} size={size} hoveredId={hoveredId} activeId={activeId} paused={paused} reducedMotion={reducedMotion} onHover={onHover} onSelect={onSelect} />
  );
  return (
    <group position={[0, -0.05, 0]}>
      <ContactExterior theme={theme} />
      <mesh receiveShadow position={[0, -0.06, 0]}><boxGeometry args={[14.8, 0.12, 10.6]} /><meshStandardMaterial color={p.wallAccent} roughness={0.88} /></mesh>
      {(() => {
        const tiles: [number, number, number, string][] = [];
        const size = 1.1; const gap = 0.06; const cols = 12; const rows = 8;
        const sx = -((cols - 1) * (size + gap)) / 2; const sz = -((rows - 1) * (size + gap)) / 2;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) tiles.push([sx + c * (size + gap), 0.012, sz + r * (size + gap), (r + c) % 4 === 0 ? p.floorB : p.floorA]);
        return tiles.map((t, i) => <mesh key={`tile-${i}`} receiveShadow position={[t[0], t[1], t[2]]}><boxGeometry args={[size, 0.03, size]} /><meshStandardMaterial color={t[3]} roughness={0.72} /></mesh>);
      })()}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.55, 0.032, 1.3]}><planeGeometry args={[0.22, 6.4]} /><meshStandardMaterial color={p.accent} emissive={p.accent} emissiveIntensity={dark ? 0.22 : 0.08} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.3, 0.032, 1.3]}><planeGeometry args={[0.12, 6.4]} /><meshStandardMaterial color="#374151" /></mesh>

      <mesh position={[0, 2.25, -4.95]} castShadow receiveShadow><boxGeometry args={[14.6, 4.5, 0.38]} /><meshStandardMaterial color={p.wall} roughness={0.84} /></mesh>

      <mesh position={[7.05, 2.25, 0.2]}><boxGeometry args={[0.12, 4.5, 9.8]} /><meshStandardMaterial color={p.glass} transparent opacity={dark ? 0.16 : 0.12} roughness={0.08} metalness={0.1} /></mesh>
      {[-4.4, -1.4, 1.6, 4.6].map((z) => (<mesh key={z} position={[7.0, 2.25, z]} castShadow><boxGeometry args={[0.18, 4.5, 0.16]} /><meshStandardMaterial color={p.frame} /></mesh>))}
      {[0.45, 4.05].map((y) => (<mesh key={y} position={[7.0, y, 0.2]} castShadow><boxGeometry args={[0.18, 0.14, 9.8]} /><meshStandardMaterial color={p.frame} /></mesh>))}

      <group position={[0.35, 2.35, -4.72]}>
        <mesh castShadow><boxGeometry args={[7.4, 2.75, 0.14]} /><meshStandardMaterial color={p.screen} /></mesh>
        <mesh position={[0, 1.12, 0.08]}><boxGeometry args={[7.2, 0.34, 0.02]} /><meshStandardMaterial color="#0b1220" /></mesh>
        <Html position={[0, 1.12, 0.1]} center distanceFactor={18} style={{ pointerEvents: "none" }}>
          <div style={{ color: "#f8fafc", fontSize: 11, fontWeight: 800, letterSpacing: 1.8 }}>KONTEN &amp; KONTAK</div>
        </Html>
        <group position={[-1.82, -0.08, 0.085]}>
          <mesh><planeGeometry args={[3.1, 2.0]} /><meshStandardMaterial color={p.panelA} emissive={p.panelA} emissiveIntensity={dark ? 0.45 : 0.2} /></mesh>
          <Html position={[0, 0.05, 0.02]} center distanceFactor={16} style={{ pointerEvents: "none" }}>
            <div style={{ display: "grid", placeItems: "center", gap: 6, color: "#eaf4ff", fontFamily: "Inter, system-ui, sans-serif" }}>
              <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: 0.5 }}>Astra Versa</div>
              <div style={{ fontSize: 9, opacity: 0.72, letterSpacing: 1.2, textTransform: "uppercase" }}>Command Center</div>
            </div>
          </Html>
        </group>
        <group position={[1.82, -0.08, 0.085]}>
          <mesh><planeGeometry args={[3.1, 2.0]} /><meshStandardMaterial color={p.panelB} emissive="#2563eb" emissiveIntensity={dark ? 0.32 : 0.12} /></mesh>
          <Html position={[0, 0, 0.02]} center distanceFactor={16} style={{ pointerEvents: "none" }}>
            <div style={{ width: 150, height: 92, position: "relative", border: "1px solid rgba(255,255,255,.18)", borderRadius: 10, background: "linear-gradient(180deg, rgba(24,58,92,.55), rgba(12,28,48,.3))", color: "#eaf4ff", fontFamily: "Inter, system-ui, sans-serif" }}>
              <div style={{ position: "absolute", inset: 10, border: "1px dashed rgba(255,255,255,.18)", borderRadius: 8 }} />
              <div style={{ position: "absolute", left: 18, top: 48, width: 8, height: 8, borderRadius: 99, background: "#f59e0b", boxShadow: "0 0 0 4px rgba(245,158,11,.18)" }} />
              <div style={{ position: "absolute", left: 32, top: 44, fontSize: 10, fontWeight: 700 }}>Bandung</div>
              <div style={{ position: "absolute", right: 10, bottom: 8, fontSize: 8, opacity: 0.7 }}>West Java</div>
            </div>
          </Html>
        </group>
      </group>

      <ServerRack position={[-5.7, 0, -2.7]} theme={theme} />
      <ServerRack position={[-4.65, 0, -2.7]} theme={theme} />
      <mesh position={[-5.18, 2.75, -2.7]} castShadow><cylinderGeometry args={[0.04, 0.04, 1.2, 8]} /><meshStandardMaterial color="#9ca3af" /></mesh>
      <mesh position={[-5.18, 3.42, -2.7]}><sphereGeometry args={[0.18, 10, 10]} /><meshStandardMaterial color="#d1d5db" /></mesh>
      {hotspot("server", [-5.18, 1.2, -2.7], [-5.7, 3.0, -1.5], [2.2, 2.6, 1.2])}

      <group position={[-4.4, 0, 1.45]}>
        <mesh position={[0, 0.55, 0]} castShadow><boxGeometry args={[3.0, 0.12, 1.15]} /><meshStandardMaterial color="#475569" /></mesh>
        <mesh position={[0, 0.28, 0]} castShadow><boxGeometry args={[2.5, 0.56, 0.85]} /><meshStandardMaterial color="#334155" /></mesh>
        <Monitor position={[-0.86, 1.08, -0.22]} args={[0.82, 0.52, 0.05]} color="#163d2b" />
        <Monitor position={[0, 1.1, -0.24]} args={[0.9, 0.56, 0.05]} color="#15324a" />
        <Monitor position={[0.86, 1.08, -0.22]} args={[0.82, 0.52, 0.05]} color="#163d2b" />
        <Person position={[0, 0.02, 0.5]} body="#374151" accent="#60a5fa" sitting paused={paused} reducedMotion={reducedMotion} seed={1} />
      </group>
      {hotspot("workstation", [-4.4, 0.9, 1.45], [-5.5, 2.35, 1.45], [3.2, 2.0, 1.6])}

      <LoungeSet position={[0.7, 0, 0.15]} theme={theme} />
      <Person position={[0.15, 0.45, 0.0]} body="#475569" accent="#f97316" sitting paused={paused} reducedMotion={reducedMotion} seed={2} />
      <Person position={[1.15, 0.45, 0.0]} body="#334155" accent="#34d399" sitting paused={paused} reducedMotion={reducedMotion} seed={3} />

      <LoungeSet position={[1.25, 0, 3.0]} theme={theme} />
      <Person position={[0.75, 0.45, 2.85]} body="#1f2937" accent="#60a5fa" sitting paused={paused} reducedMotion={reducedMotion} seed={4} />
      <Person position={[1.7, 0.45, 2.85]} body="#475569" accent="#f59e0b" sitting paused={paused} reducedMotion={reducedMotion} seed={5} />
      {hotspot("lounge", [1.0, 0.7, 1.6], [-0.8, 2.35, 1.8], [4.2, 1.8, 4.8])}

      <group position={[5.35, 0, 1.85]}>
        <mesh position={[0, 0.58, 0]} castShadow><boxGeometry args={[1.9, 1.16, 0.86]} /><meshStandardMaterial color={p.desk} /></mesh>
        <mesh position={[-0.32, 1.22, -0.18]} castShadow><boxGeometry args={[0.72, 0.46, 0.06]} /><meshStandardMaterial color="#111827" /></mesh>
        <mesh position={[-0.32, 1.22, -0.14]}><planeGeometry args={[0.6, 0.34]} /><meshStandardMaterial color="#1d4ed8" emissive="#1d4ed8" emissiveIntensity={dark ? 0.75 : 0.25} /></mesh>
        <mesh position={[0.38, 1.12, -0.02]} castShadow rotation={[0, -0.2, 0]}><boxGeometry args={[0.28, 0.02, 0.38]} /><meshStandardMaterial color="#f3f4f6" /></mesh>
        <mesh position={[0.46, 1.12, 0.08]} castShadow rotation={[0, 0.15, 0]}><boxGeometry args={[0.22, 0.018, 0.3]} /><meshStandardMaterial color="#e5e7eb" /></mesh>
        <Person position={[0.1, 0, -0.82]} body="#334155" accent="#f59e0b" paused={paused} reducedMotion={reducedMotion} seed={6} />
      </group>
      {hotspot("reception", [5.35, 0.9, 1.85], [4.5, 2.45, 2.4], [2.2, 2.0, 1.8])}

      <Plant position={[-6.2, 0, 4.2]} theme={theme} />
      <Plant position={[6.2, 0, -4.2]} theme={theme} />
      <Plant position={[2.6, 0, -3.9]} theme={theme} />
      <Plant position={[6.2, 0, 4.2]} theme={theme} />

      {/* interior details */}
      <group position={[2.2, 0, -4.55]}>
        <mesh position={[0, 2.2, 0]} castShadow><boxGeometry args={[1.2, 0.7, 0.06]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        <mesh position={[0, 2.2, 0.04]}><planeGeometry args={[1.05, 0.55]} /><meshStandardMaterial color="#dbeafe" emissive="#93c5fd" emissiveIntensity={dark ? 0.25 : 0.08} /></mesh>
      </group>
      <group position={[-1.8, 0.02, 2.3]}>
        <mesh castShadow position={[0, 0.35, 0]}><cylinderGeometry args={[0.32, 0.32, 0.7, 16]} /><meshStandardMaterial color="#94a3b8" roughness={0.7} /></mesh>
        <mesh castShadow position={[0, 0.72, 0]}><cylinderGeometry args={[0.34, 0.34, 0.04, 16]} /><meshStandardMaterial color="#64748b" /></mesh>
      </group>
      <group position={[5.8, 0.02, -1.2]}>
        <mesh castShadow position={[0, 0.22, 0]}><boxGeometry args={[0.9, 0.44, 0.45]} /><meshStandardMaterial color={p.frame} /></mesh>
        <mesh position={[0, 0.46, 0]}><boxGeometry args={[0.82, 0.04, 0.38]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
      </group>
      <mesh position={[0.35, 0.04, -2.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[2.8, 1.6]} /><meshStandardMaterial color={dark ? "#334155" : "#cbd5e1"} roughness={0.95} />
      </mesh>

      {hotspot("screen", [0.35, 2.35, -4.72], [0.2, 4.45, -3.6], [7.6, 3.0, 0.8])}
      <Badge id="badge-signal" theme={theme} reducedMotion={reducedMotion} position={[-4.8, 4.25, -2.5]} icon="signal" label="Signal" detail="Jaringan lab aktif dan terkoneksi." hoveredId={hoveredId} activeId={activeId} onHover={onHover} onSelect={onSelect} />
      <Badge id="badge-location" theme={theme} reducedMotion={reducedMotion} position={[-6.1, 3.15, -0.8]} icon="location" label="Lokasi" detail="Lihat lokasi Lab I-WILL di peta." href="https://maps.google.com/?q=Lab+I-WILL+Itenas+Bandung" hoveredId={hoveredId} activeId={activeId} onHover={onHover} onSelect={onSelect} />
      <Badge id="badge-instagram" theme={theme} reducedMotion={reducedMotion} position={[2.3, 3.95, -4.25]} icon="instagram" label="Instagram" detail="Buka profil Astra Versa di Instagram." href="https://www.instagram.com/astraversa_?utm_source=ig_web_button_share_sheet&evlk=ZDNlZDc0MzIxNw==" hoveredId={hoveredId} activeId={activeId} onHover={onHover} onSelect={onSelect} />
      <Badge id="badge-link" theme={theme} reducedMotion={reducedMotion} position={[3.1, 3.95, -4.25]} icon="link" label="Website" detail="Kunjungi website Astra Versa." href="https://astraversa.rzkydktech.web.id" hoveredId={hoveredId} activeId={activeId} onHover={onHover} onSelect={onSelect} />
      <Badge id="badge-wa1" theme={theme} reducedMotion={reducedMotion} position={[2.15, 1.95, -0.2]} icon="wa" label="WhatsApp" detail="Hubungi tim lewat WhatsApp." href="https://wa.me/62895339900904" hoveredId={hoveredId} activeId={activeId} onHover={onHover} onSelect={onSelect} />
      <Badge id="badge-wa2" theme={theme} reducedMotion={reducedMotion} position={[5.8, 2.35, 1.0]} icon="wa" label="WhatsApp" detail="Hubungi tim lewat WhatsApp." href="https://wa.me/62895339900904" hoveredId={hoveredId} activeId={activeId} onHover={onHover} onSelect={onSelect} />

      {(() => {
        const glow = dark ? 3.2 : theme === "sunset" ? 1.4 : 0.45;
        const intensity = dark ? 3.4 : theme === "sunset" ? 1.6 : 0.55;
        const lampColor = "#fff3cf";
        const fixtures: [number, number, number, number, number][] = [
          [-3.5, 4.42, -1.8, 1.6, 0.22],
          [0, 4.42, -1.8, 1.8, 0.22],
          [3.5, 4.42, -1.8, 1.6, 0.22],
          [-3.0, 4.42, 2.0, 1.5, 0.22],
          [1.0, 4.42, 2.2, 1.7, 0.22],
          [4.8, 4.42, 1.6, 1.2, 0.2],
        ];
        return (
          <group>
            {fixtures.map(([x, y, z, w, d], i) => (
              <group key={`lamp-${i}`} position={[x, y, z]}>
                <mesh castShadow><boxGeometry args={[w, 0.08, d]} /><meshStandardMaterial color="#d1d5db" /></mesh>
                <mesh position={[0, -0.045, 0]}><boxGeometry args={[w - 0.08, 0.03, d - 0.06]} /><meshStandardMaterial color="#fff8e1" emissive={lampColor} emissiveIntensity={glow} /></mesh>
                <pointLight position={[0, -0.35, 0]} intensity={intensity} color={lampColor} distance={16} decay={2} />
              </group>
            ))}
            <pointLight position={[0, 3.2, 0.5]} intensity={dark ? 1.6 : 0.6} color="#fff7db" distance={18} decay={2} />
          </group>
        );
      })()}

      {!reducedMotion && <pointLight position={[3.2, 3.3, -3.8]} intensity={dark ? 0.8 : 0.25} color="#7dd3fc" distance={6} />}
      <ContactLife paused={paused} reducedMotion={reducedMotion} theme={theme} />
      <pointLight position={[-4.4, 1.2, 1.4]} intensity={dark ? 0.45 : 0.18} color="#93c5fd" distance={4.5} />
    </group>
  );
}
