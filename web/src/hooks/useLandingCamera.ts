import { useRef } from "react";
import type { MutableRefObject } from "react";
import { HOME_CAMERA, MISSION_CAMERA_TARGET, OVERVIEW_CAMERA_TARGET } from "../pages/landing/scene/core/landingProjection";

export type LandingCameraState = {
  yaw: number;
  pitch: number;
  zoom: number;
  targetX: number;
  targetZ: number;
};

export type LandingCameraRef = MutableRefObject<LandingCameraState>;

export function useLandingCamera(): { desired: LandingCameraRef } {
  const desired = useRef<LandingCameraState>({
    yaw: HOME_CAMERA.yaw,
    pitch: HOME_CAMERA.pitch,
    zoom: HOME_CAMERA.zoom,
    targetX: OVERVIEW_CAMERA_TARGET[0],
    targetZ: OVERVIEW_CAMERA_TARGET[1],
  });
  return { desired };
}

export function cameraTargetForWorld(world: "overview" | "mission"): readonly [number, number] {
  return world === "mission" ? MISSION_CAMERA_TARGET : OVERVIEW_CAMERA_TARGET;
}

