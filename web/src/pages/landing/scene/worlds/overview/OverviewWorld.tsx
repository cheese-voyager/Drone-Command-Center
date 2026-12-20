import type { MutableRefObject } from "react";
import { GroundDetails } from "./GroundDetails";
import { Houses } from "./Houses";
import { Station } from "./Station";
import { Terrain } from "./Terrain";
import { Trees } from "./Trees";
import { TwinGrid } from "../../shared/TwinGrid";
import { Workers } from "../../entities/Workers";
import { WorldDrone } from "../../entities/Drone";
import { LightFixtures } from "../../shared/LightFixtures";
import type { LandingThemePreset } from "../../theme";
import type { CallTarget, WorkerData } from "../../shared/workersData";

type Props = {
  paused: boolean;
  reducedMotion: boolean;
  preset: LandingThemePreset;
  workers: WorkerData[];
  selectedWorkerId: string | null;
  hoveredWorkerId: string | null;
  callTarget: CallTarget | null;
  onWorkerHover: (id: string | null) => void;
  onWorkerSelect: (worker: WorkerData, position: [number, number]) => void;
  droneVisible: boolean;
  dronePosRef?: MutableRefObject<[number, number, number]>;
};

export function OverviewWorld({
  paused,
  reducedMotion,
  preset,
  workers,
  selectedWorkerId,
  hoveredWorkerId,
  callTarget,
  onWorkerHover,
  onWorkerSelect,
  droneVisible,
  dronePosRef,
}: Props) {
  return (
    <group>
      <TwinGrid paused={paused} />
      <Terrain />
      <Station />
      <Houses />
      <Trees />
      <GroundDetails />
      <LightFixtures preset={preset} />
      <Workers
        workers={workers}
        paused={paused}
        selectedWorkerId={selectedWorkerId}
        hoveredWorkerId={hoveredWorkerId}
        callTarget={callTarget}
        onHover={onWorkerHover}
        onSelect={onWorkerSelect}
      />
      <WorldDrone
        world="overview"
        paused={paused}
        reducedMotion={reducedMotion}
        visible={droneVisible}
        positionRef={dronePosRef}
        droneLight={preset.droneLight}
      />
    </group>
  );
}

