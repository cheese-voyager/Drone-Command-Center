import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { MutableRefObject } from "react";
import type { LandingCameraRef, LandingCameraState } from "../../../../hooks/useLandingCamera";

type CameraRigProps = {
  desired: LandingCameraRef;
  target: MutableRefObject<readonly [number, number]>;
  reducedMotion: boolean;
};

export function CameraRig({ desired, target, reducedMotion }: CameraRigProps) {
  const camera = useThree((state) => state.camera as THREE.OrthographicCamera);
  const current = useRef<LandingCameraState>({ ...desired.current });

  useFrame((_, delta) => {
    const factor = reducedMotion ? 1 : Math.min(1, delta * 5.5);
    const next = current.current;
    const d = desired.current;
    const [tx, tz] = target.current;

    next.yaw = THREE.MathUtils.lerp(next.yaw, d.yaw, factor);
    next.pitch = THREE.MathUtils.lerp(next.pitch, d.pitch, factor);
    next.zoom = THREE.MathUtils.lerp(next.zoom, d.zoom, factor);
    next.targetX = THREE.MathUtils.lerp(next.targetX, tx, factor);
    next.targetZ = THREE.MathUtils.lerp(next.targetZ, tz, factor);

    const distance = 36;
    const horizontal = Math.cos(next.pitch) * distance;
    camera.position.set(
      next.targetX + Math.sin(next.yaw) * horizontal,
      Math.sin(next.pitch) * distance,
      next.targetZ + Math.cos(next.yaw) * horizontal,
    );
    camera.lookAt(next.targetX, 0, next.targetZ);
    camera.zoom = next.zoom;
    camera.updateProjectionMatrix();
  });

  return null;
}

