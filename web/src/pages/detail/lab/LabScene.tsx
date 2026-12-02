import { Canvas } from "@react-three/fiber";
import { WORKSHOP_TEAM, type WorkshopMember } from "../../../data/workshopTeam";
import { AssemblyBay } from "./AssemblyBay";
import { DeveloperBay } from "./DeveloperBay";
import { FabricationCorner } from "./FabricationCorner";
import { LabCameraRig } from "./LabCameraRig";
import { LabExterior } from "./LabExterior";
import { LabRoom } from "./LabRoom";
import { Technician } from "./Technician";
import { Workbench } from "./Workbench";
import { WorkshopDrone } from "./WorkshopDrone";

type LabSceneProps = {
  selected: WorkshopMember | null;
  hoveredId: string | null;
  paused: boolean;
  reducedMotion: boolean;
  hint: string;
  onHover: (id: string | null) => void;
  onSelect: (member: WorkshopMember) => void;
};

export function LabScene({
  selected,
  hoveredId,
  paused,
  reducedMotion,
  hint,
  onHover,
  onSelect,
}: LabSceneProps) {
  return (
    <div className="lab-canvas" data-testid="lab-canvas">
      <Canvas
        shadows
        dpr={[1, 2]}
        frameloop={paused ? "never" : "always"}
        camera={{ position: [7, 17, 22], fov: 38, near: 0.1, far: 200 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#dde4dd"]} />
        <fog attach="fog" args={["#dde4dd", 28, 58]} />
        <ambientLight intensity={1.05} color="#fff6e6" />
        <directionalLight
          castShadow
          position={[12, 18, 10]}
          intensity={1.25}
          color="#fff2d6"
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={16}
          shadow-camera-bottom={-16}
        />
        <directionalLight position={[-10, 8, -8]} intensity={0.32} color="#cfe2e8" />
        <LabCameraRig selected={selected} paused={paused} reducedMotion={reducedMotion} />
        <LabExterior />
        <LabRoom paused={paused} reducedMotion={reducedMotion} />
        <AssemblyBay paused={paused} reducedMotion={reducedMotion} />
        <FabricationCorner paused={paused} reducedMotion={reducedMotion} />
        <DeveloperBay paused={paused} reducedMotion={reducedMotion} />
        <Workbench
          position={[0.8, -2.2]}
          facing={0}
          variant={3}
          paused={paused}
          reducedMotion={reducedMotion}
        />
        <WorkshopDrone
          variant="test"
          position={[3.2, 0.62, -4.3]}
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
            onHover={onHover}
            onSelect={onSelect}
          />
        ))}
      </Canvas>
    </div>
  );
}

