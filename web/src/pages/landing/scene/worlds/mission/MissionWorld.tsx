import type { MutableRefObject } from "react";
import { MissionLab } from "./DroneLabCanvas";
import { EdgeFrame } from "../../shared/EdgeFrame";
import { WorldDrone } from "../../entities/Drone";

type Props = {
  paused: boolean;
  reducedMotion: boolean;
  droneVisible: boolean;
  dronePosRef?: MutableRefObject<[number, number, number]>;
};

export function MissionWorld({ paused, reducedMotion, droneVisible, dronePosRef }: Props) {
  return (
    <group>
      <EdgeFrame width={40} depth={34} y={-0.2} />
      <MissionLab />
      <WorldDrone world="mission" paused={paused} reducedMotion={reducedMotion} visible={droneVisible} positionRef={dronePosRef} />
    </group>
  );
}

