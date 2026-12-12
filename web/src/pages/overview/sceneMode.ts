import { useEffect, useState } from "react";

/**
 * Siapa yang memegang pointer di panggung Overview. Dipasang sebagai data-scene di .ov.
 * - monitor: peta menerima seret, zoom, dan sentuh; model drone tembus pointer dengan kamera tetap.
 * - inspect: model menerima orbit, zoom, pan, dan klik komponen; peta dibekukan agar seretan tidak ganda.
 * Panel monitoring tetap bisa diseret di kedua mode karena berada di lapis paling atas.
 */
export type SceneMode = "monitor" | "inspect";

/** Mode panggung. `blocked` (mis. sedang mengatur widget) memaksa monitor supaya dua mode seret tidak aktif bersamaan. */
export function useSceneMode(blocked: boolean): [SceneMode, (scene: SceneMode) => void] {
  const [scene, setScene] = useState<SceneMode>("monitor");
  useEffect(() => {
    if (blocked) setScene("monitor");
  }, [blocked]);
  return [blocked ? "monitor" : scene, setScene];
}
