import type { DroneStatus } from "../../types";
import type { Tone } from "../../components/av/StatusIndicator";

/** Nada baterai: merah saat low atau di bawah 25%, kuning di bawah 50%. */
export function batteryTone(battery: DroneStatus["battery"] | null | undefined): Tone {
  if (!battery || !Number.isFinite(battery.remaining_percent)) return "offline";
  if (battery.low || battery.remaining_percent < 25) return "danger";
  if (battery.remaining_percent < 50) return "warn";
  return "ok";
}

/** Nada GPS: 3D fix ke atas aman, di bawahnya waspada. */
export function gpsTone(fix: number | null | undefined): Tone {
  if (fix === null || fix === undefined) return "offline";
  return fix >= 3 ? "ok" : "warn";
}

/** Rasio isi seed untuk model 3D. null bila data tidak ada atau belum dimuat. */
export function seedRatio(seed: DroneStatus["seed"] | null | undefined): number | null {
  if (!seed || !Number.isFinite(seed.loaded) || seed.loaded <= 0 || !Number.isFinite(seed.remaining)) return null;
  return Math.max(0, Math.min(1, seed.remaining / seed.loaded));
}
