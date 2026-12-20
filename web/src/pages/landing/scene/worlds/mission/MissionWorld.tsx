import type { MutableRefObject } from "react";
import { MissionLab } from "./DroneLabCanvas";
import { MissionCrew } from "./MissionCrew";
import { EdgeFrame } from "../../shared/EdgeFrame";
import { WorldDrone } from "../../entities/Drone";
import { LightFixtures, type LampPlacement } from "../../shared/LightFixtures";
import type { LandingThemePreset } from "../../theme";

const MISSION_LAMPS: LampPlacement[] = [
  { x: -4.7, z: -9.5, rotation: 0.2, y: -0.1 },
  { x: 4.7, z: -9.5, rotation: -0.2, y: -0.1 },
  { x: -4.7, z: 4.5, rotation: 0.6, y: -0.1 },
  { x: 4.7, z: 4.5, rotation: -0.6, y: -0.1 },
  { x: 13.8, z: 0.5, rotation: -1.4, y: -0.1 },
  { x: -13.8, z: 0.5, rotation: 1.4, y: -0.1 },
];

type Props = {
  paused: boolean;
  reducedMotion: boolean;
  preset: LandingThemePreset;
  droneVisible: boolean;
  dronePosRef?: MutableRefObject<[number, number, number]>;
};

export function MissionWorld({ paused, reducedMotion, preset, droneVisible, dronePosRef }: Props) {
  return (
    <group>
      <EdgeFrame width={40} depth={34} y={-0.2} />
      <MissionLab />
      <MissionCrew paused={paused} />
      <LightFixtures preset={preset} lamps={MISSION_LAMPS} />
      <WorldDrone
        world="mission"
        paused={paused}
        reducedMotion={reducedMotion}
        visible={droneVisible}
        positionRef={dronePosRef}
        droneLight={preset.droneLight}
      />
    </group>
  );
}

