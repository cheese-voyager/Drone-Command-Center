import type { DroneStatus } from "../../types";
import type { Tone } from "../../components/av/StatusIndicator";
import { GPS_FIX_NAMES } from "../../utils/constants";
import { fmtMinutes } from "../../utils/format";

/** Kalimat ringkasan misi dari telemetri nyata. Bagian tanpa data dilewati, bukan diisi. */
export function missionSummary(status: DroneStatus | null, stale: boolean, age: string): string {
  if (!status) return "Belum ada telemetri dari drone. Buka status tautan di header untuk melihat penyebabnya.";

  const parts: string[] = [];
  if (stale) parts.push(`Data terakhir ${age}.`);
  parts.push(status.armed ? "Motor ARMED." : "Disarmed.");
  if (!status.connected) parts.push("Pixhawk tidak terhubung.");
  if (status.gps_fix !== null && status.gps_fix !== undefined) {
    const fix = GPS_FIX_NAMES[status.gps_fix] ?? `fix ${status.gps_fix}`;
    parts.push(status.satellites !== null && status.satellites !== undefined ? `GPS ${fix}, ${Math.round(status.satellites)} satelit.` : `GPS ${fix}.`);
  }
  const battery = status.battery;
  if (battery && Number.isFinite(battery.remaining_percent)) {
    const minutes = battery.estimated_minutes_left;
    parts.push(`Baterai ${Math.round(battery.remaining_percent)}%${minutes !== null && minutes !== undefined ? `, sekitar ${fmtMinutes(minutes)} terbang` : ""}.`);
  }
  if (status.seed && Number.isFinite(status.seed.remaining)) parts.push(`${status.seed.remaining} benih tersisa.`);
  return parts.join(" ");
}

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
