export type FlightPoint = readonly [number, number, number];

export type HomeCameraState = {
  yaw: number;
  pitch: number;
  zoom: number;
  targetX: number;
  targetZ: number;
};

export const HOME_CAMERA: HomeCameraState = {
  yaw: Math.PI / 4,
  pitch: Math.PI / 5.5,
  zoom: 32,
  targetX: 0,
  targetZ: 0,
};

export const OVERVIEW_CAMERA_TARGET: readonly [number, number] = [0.8, -0.6];
export const MISSION_CAMERA_TARGET: readonly [number, number] = [0, 0];

export function smoothUnitProgress(progress: number) {
  const clamped = Math.min(1, Math.max(0, progress));
  return clamped * clamped * (3 - 2 * clamped);
}
