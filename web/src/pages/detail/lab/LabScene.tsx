import { Canvas } from "@react-three/fiber";
import { WORKSHOP_TEAM, type WorkshopMember } from "../../../data/workshopTeam";
import type { LandingTheme } from "../../landing/scene/theme";
import { AssemblyBay } from "./AssemblyBay";
import { DeveloperBay } from "./DeveloperBay";
import { DocumentationBay } from "./DocumentationBay";
import { FabricationCorner } from "./FabricationCorner";
import { LabCameraRig } from "./LabCameraRig";
import { LabExterior } from "./LabExterior";
import { LabRoom } from "./LabRoom";
import { LAB_THEMES, type LabThemePreset } from "./labTheme";
import { Technician } from "./Technician";
import { Workbench } from "./Workbench";
import { WorkshopDrone } from "./WorkshopDrone";

type LabSceneProps = {
  selected: WorkshopMember | null;
  hoveredId: string | null;
  paused: boolean;
  reducedMotion: boolean;
  theme: LandingTheme;
  hint: string;
  detailBadge: string;
  onHover: (id: string | null) => void;
  onSelect: (member: WorkshopMember) => void;
};

function LabCeilingLights({ preset }: { preset: LabThemePreset }) {
  if (!preset.lightsOn) return null;

  return (
    <group>
      {[-8, 0, 8].map((x, index) => (
        <pointLight
          key={x}
          position={[x, 4.62, index === 1 ? 1.8 : -1.4]}
          intensity={preset.lampIntensity}
          distance={18}
          decay={2}
          color={preset.lampColor}
        />
      ))}
    </group>
  );
}

export function LabScene({
  selected,
  hoveredId,
  paused,
  reducedMotion,
  theme,
  hint,
  detailBadge,
  onHover,
  onSelect,
}: LabSceneProps) {
  const preset = LAB_THEMES[theme];

  return (
    <div className="lab-canvas" data-testid="lab-canvas">
      <Canvas
        shadows
        dpr={[1, 2]}
        frameloop={paused ? "never" : "always"}
        camera={{ position: [15, 13, 19], fov: 38, near: 0.1, far: 240 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[preset.background]} />
        <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />
        <ambientLight intensity={preset.ambient.intensity} color={preset.ambient.color} />
        <directionalLight
          castShadow
          position={preset.sun.position}
          intensity={preset.sun.intensity}
          color={preset.sun.color}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-24}
          shadow-camera-right={24}
          shadow-camera-top={22}
          shadow-camera-bottom={-22}
        />
        <directionalLight
          position={preset.fill.position}
          intensity={preset.fill.intensity}
          color={preset.fill.color}
        />
        <LabCeilingLights preset={preset} />
        <LabCameraRig selected={selected} paused={paused} reducedMotion={reducedMotion} />
        <LabExterior horizon={preset.horizon} />
        <LabRoom paused={paused} reducedMotion={reducedMotion} />
        <AssemblyBay paused={paused} reducedMotion={reducedMotion} />
        <FabricationCorner paused={paused} reducedMotion={reducedMotion} />
        <DeveloperBay paused={paused} reducedMotion={reducedMotion} />
        <DocumentationBay paused={paused} reducedMotion={reducedMotion} />
        <Workbench
          position={[0, -2.0]}
          facing={0}
          variant={3}
          paused={paused}
          reducedMotion={reducedMotion}
        />
        <group position={[-2.2, 0.03, 3.0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.52, 0.62, 28]} />
            <meshBasicMaterial color="#e6a817" transparent opacity={0.45} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
            <ringGeometry args={[0.18, 0.22, 24]} />
            <meshBasicMaterial color="#f7f8f2" transparent opacity={0.35} />
          </mesh>
        </group>
        <WorkshopDrone
          variant="assembly"
          position={[-2.2, 0.62, 3.0]}
          paused={paused}
          reducedMotion={reducedMotion}
        />
        <group position={[3.4, 0.03, 3.0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.52, 0.62, 28]} />
            <meshBasicMaterial color="#e6a817" transparent opacity={0.45} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
            <ringGeometry args={[0.18, 0.22, 24]} />
            <meshBasicMaterial color="#f7f8f2" transparent opacity={0.35} />
          </mesh>
        </group>
        <WorkshopDrone
          variant="assembly"
          position={[3.4, 0.62, 3.0]}
          paused={paused}
          reducedMotion={reducedMotion}
        />
        {WORKSHOP_TEAM.map((member) => (
          <Technician
            key={`technician-${member.id}`}
            member={member}
            hovered={hoveredId === member.id}
            selected={selected?.id === member.id}
            paused={paused}
            reducedMotion={reducedMotion}
            hint={hint}
            detailBadge={detailBadge}
            onHover={onHover}
            onSelect={onSelect}
          />
        ))}
      </Canvas>
    </div>
  );
}

