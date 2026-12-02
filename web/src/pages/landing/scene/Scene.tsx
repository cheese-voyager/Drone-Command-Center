import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import type { LandingCameraRef } from "../../../hooks/useLandingCamera";
import { cameraTargetForWorld } from "../../../hooks/useLandingCamera";
import { Atmosphere } from "./shared/Atmosphere";
import { CameraRig } from "./core/CameraRig";
import { TransitionDrone } from "./entities/Drone";
import { SkyBackdrop } from "./shared/SkyBackdrop";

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
  cameraDesired: LandingCameraRef;
  workers: WorkerData[];
  selectedWorkerId: string | null;
  hoveredWorkerId: string | null;
  callTarget: CallTarget | null;
  onWorkerHover: (id: string | null) => void;
  onWorkerSelect: (worker: WorkerData, position: [number, number]) => void;
};

export function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.95} color="#fff6e3" />
      <hemisphereLight args={["#bfe7ff", "#4f7f52", 0.85]} />
      <directionalLight
        castShadow
        position={[12, 18, 10]}
        intensity={1.6}
        color="#fff3d6"
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />
      <directionalLight position={[-12, 10, -10]} intensity={0.55} color="#bcdcf0" />
      <directionalLight position={[-8, 6, 14]} intensity={0.3} color="#f6a35c" />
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
  cameraDesired,
  workers,
  selectedWorkerId,
  hoveredWorkerId,
  callTarget,
  onWorkerHover,
  onWorkerSelect,
}: SceneProps) {
  const target = useRef<readonly [number, number]>(cameraTargetForWorld(activeWorld));
  target.current = cameraTargetForWorld(activeWorld);
  const overviewPos = useRef<[number, number, number]>(OVERVIEW_START);
  const missionPos = useRef<[number, number, number]>(MISSION_START);
  const fromPos = transitionFrom === "overview" ? overviewPos.current : missionPos.current;
  const toPos = transitionTo === "overview" ? OVERVIEW_START : MISSION_START;
  const droneVisible = transitionPhase === "idle";

  return (
    <>
      <color attach="background" args={["#d8ebf3"]} />
      <fog attach="fog" args={["#e5f1d6", 42, 110]} />
      <SceneLighting />
      <SkyBackdrop paused={paused} reducedMotion={reducedMotion} />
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
        <MissionWorld paused={paused} reducedMotion={reducedMotion} droneVisible={droneVisible} dronePosRef={missionPos} />
      )}
      {transitionPhase === "flying" && !reducedMotion && (
        <TransitionDrone
          progressRef={transitionProgress}
          from={fromPos}
          to={toPos}
          fromLab={transitionFromLab}
          onSwap={onTransitionMid}
          onDone={onTransitionEnd}
        />
      )}
      <Atmosphere paused={paused} />
    </>
  );
}


