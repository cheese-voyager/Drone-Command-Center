import type { DroneStatus } from "../../types";

export interface ReadinessCheck {
  key: "pixhawk" | "gps" | "seed" | "battery";
  label: string;
  detail: string;
  /** null = belum ada data, bukan "gagal". */
  ok: boolean | null;
}

/** Empat cek kesiapan dari telemetri. Ringkasan saja: backend tetap memvalidasi saat drop. */
export function dropReadiness(status: DroneStatus | null): ReadinessCheck[] {
  const remaining = status?.seed?.remaining ?? null;
  const battery = status?.battery ?? null;
  return [
    {
      key: "pixhawk",
      label: "Pixhawk terhubung",
      detail: !status ? "Belum ada telemetri" : status.connected ? "Data MAVLink masuk" : "Belum ada data MAVLink",
      ok: status ? status.connected : null,
    },
    {
      key: "gps",
      label: "GPS 3D fix",
      detail: status?.satellites != null ? `${Math.round(status.satellites)} satelit` : "Belum ada data GPS",
      ok: status?.gps_fix == null ? null : status.gps_fix >= 3,
    },
    {
      key: "seed",
      label: "Benih tersedia",
      detail: remaining !== null ? `${remaining} tersisa` : "Belum ada data benih",
      ok: remaining === null ? null : remaining > 0,
    },
    {
      key: "battery",
      label: "Baterai di atas batas aman",
      detail: battery ? `${Math.round(battery.remaining_percent)}% tersisa` : "Belum ada data baterai",
      ok: battery ? !battery.low : null,
    },
  ];
}
