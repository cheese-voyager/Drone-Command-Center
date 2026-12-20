import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import type { LandingCameraRef } from "../../../hooks/useLandingCamera";
import { cameraTargetForWorld } from "../../../hooks/useLandingCamera";
import { Atmosphere } from "./shared/Atmosphere";
import { CameraRig } from "./core/CameraRig";
import { TransitionDrone } from "./entities/Drone";
import { SkyBackdrop } from "./shared/SkyBackdrop";
import { LANDING_THEMES, type LandingTheme, type LandingThemePreset } from "./theme";

const OVERVIEW_START: [number, number, number] = [-8.2, 3.2, -5.6];
const MISSION_START: [number, number, number] = [-6, 2.8, -3];
import { MissionWorld } from "./worlds/mission/MissionWorld";
import { OverviewWorld } from "./worlds/overview/OverviewWorld";
import type { CallTarget, WorkerData } from "./shared/workersData";

export type LandingWorld = "overview" | "mission";
export type TransitionPhase = "idle" | "flying";

type SceneProps = {
  activeWorld: LandingWorld;
  transitionPhase: TransitionPhase;
  transitionFrom: LandingWorld;
  transitionTo: LandingWorld;
  transitionProgress: MutableRefObject<number>;
  transitionFromLab: boolean;
  onTransitionMid: () => void;
  onTransitionEnd: () => void;
  paused: boolean;
  reducedMotion: boolean;
  theme: LandingTheme;
  cameraDesired: LandingCameraRef;
  workers: WorkerData[];
  selectedWorkerId: string | null;
  hoveredWorkerId: string | null;
  callTarget: CallTarget | null;
  onWorkerHover: (id: string | null) => void;
  onWorkerSelect: (worker: WorkerData, position: [number, number]) => void;
};

export function SceneLighting({ preset }: { preset: LandingThemePreset }) {
  return (
    <>
      <ambientLight intensity={preset.ambient.intensity} color={preset.ambient.color} />
      <hemisphereLight args={[preset.hemi.sky, preset.hemi.ground, preset.hemi.intensity]} />
      <directionalLight
        castShadow
        position={preset.sun.position}
        intensity={preset.sun.intensity}
        color={preset.sun.color}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />
      <directionalLight position={preset.fill.position} intensity={preset.fill.intensity} color={preset.fill.color} />
      <directionalLight position={preset.accent.position} intensity={preset.accent.intensity} color={preset.accent.color} />
    </>
  );
}

function TransitionController({
  phase,
  progressRef,
  reducedMotion,
  onMid,
  onEnd,
}: {
  phase: TransitionPhase;
  progressRef: MutableRefObject<number>;
  reducedMotion: boolean;
  onMid: () => void;
  onEnd: () => void;
}) {
  useFrame((_, delta) => {
    if (phase === "idle") return;
    if (reducedMotion) {
      progressRef.current = 1;
      onMid();
      onEnd();
      return;
    }
    progressRef.current = Math.min(1, progressRef.current + delta * 0.9);
  });
  return null;
}

export function Scene({
  activeWorld,
  transitionPhase,
  transitionFrom,
  transitionTo,
  transitionProgress,
  transitionFromLab,
  onTransitionMid,
  onTransitionEnd,
  paused,
  reducedMotion,
  theme,
  cameraDesired,
  workers,
  selectedWorkerId,
  hoveredWorkerId,
  callTarget,
  onWorkerHover,
  onWorkerSelect,
}: SceneProps) {
  const preset = LANDING_THEMES[theme];
  const target = useRef<readonly [number, number]>(cameraTargetForWorld(activeWorld));
  target.current = cameraTargetForWorld(activeWorld);
  const overviewPos = useRef<[number, number, number]>(OVERVIEW_START);
  const missionPos = useRef<[number, number, number]>(MISSION_START);
  const fromPos = transitionFrom === "overview" ? overviewPos.current : missionPos.current;
  const toPos = transitionTo === "overview" ? OVERVIEW_START : MISSION_START;
  const droneVisible = transitionPhase === "idle";

  return (
    <>
      <color attach="background" args={[preset.background]} />
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />
      <SceneLighting preset={preset} />
      <SkyBackdrop paused={paused} reducedMotion={reducedMotion} preset={preset} />
      <CameraRig desired={cameraDesired} target={target} reducedMotion={reducedMotion} />
      <TransitionController
        phase={transitionPhase}
        progressRef={transitionProgress}
        reducedMotion={reducedMotion}
        onMid={onTransitionMid}
        onEnd={onTransitionEnd}
      />
      {activeWorld === "overview" && (
        <OverviewWorld
          paused={paused}
          reducedMotion={reducedMotion}
          preset={preset}
          workers={workers}
          selectedWorkerId={selectedWorkerId}
          hoveredWorkerId={hoveredWorkerId}
          callTarget={callTarget}
          onWorkerHover={onWorkerHover}
          onWorkerSelect={onWorkerSelect}
          droneVisible={droneVisible}
          dronePosRef={overviewPos}
        />
      )}
      {activeWorld === "mission" && (
        <MissionWorld
          paused={paused}
          reducedMotion={reducedMotion}
          preset={preset}
          droneVisible={droneVisible}
          dronePosRef={missionPos}
        />
      )}
      {transitionPhase === "flying" && !reducedMotion && (
        <TransitionDrone
          progressRef={transitionProgress}
          from={fromPos}
          to={toPos}
          fromLab={transitionFromLab}
          onSwap={onTransitionMid}
          onDone={onTransitionEnd}
          droneLight={preset.droneLight}
        />
      )}
      <Atmosphere paused={paused} preset={preset} />
    </>
  );
}


