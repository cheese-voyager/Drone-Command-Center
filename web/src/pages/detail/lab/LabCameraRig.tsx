import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { WorkshopMember } from "../../../data/workshopTeam";

export function LabCameraRig({
  selected,
  paused,
  reducedMotion,
}: {
  selected: WorkshopMember | null;
  paused: boolean;
  reducedMotion: boolean;
}) {
  const camera = useThree((state) => state.camera);
  const intro = useRef(0);
  const desiredPosition = useRef(new THREE.Vector3());
  const desiredLook = useRef(new THREE.Vector3());
  const currentLook = useRef(new THREE.Vector3(0, 0.5, 0));

  useFrame((_, delta) => {
    if (paused || reducedMotion) {
      camera.position.set(12, 11, 14);
      currentLook.current.set(0, 0.5, 0);
      camera.lookAt(currentLook.current);
      return;
    }

    intro.current = Math.min(1, intro.current + delta / 1.8);
    const progress = THREE.MathUtils.smoothstep(intro.current, 0, 1);
    const baseX = THREE.MathUtils.lerp(7, 12, progress);
    const baseY = THREE.MathUtils.lerp(17, 11, progress);
    const baseZ = THREE.MathUtils.lerp(22, 14, progress);

    if (selected) {
      desiredPosition.current.set(selected.position[0] + 7, 8.4, selected.position[1] + 9);
      desiredLook.current.set(selected.position[0], 1, selected.position[1]);
    } else {
      desiredPosition.current.set(baseX, baseY, baseZ);
      desiredLook.current.set(0, 0.5, 0);
    }

    camera.position.lerp(desiredPosition.current, Math.min(1, delta * 2.4));
    currentLook.current.lerp(desiredLook.current, Math.min(1, delta * 3));
    camera.lookAt(currentLook.current);
  });

  return null;
}

