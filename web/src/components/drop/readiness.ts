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

/**
 * B5: alasan tombol drop dinonaktifkan, atau null bila boleh dikirim.
 * Diblokir saat telemetri tidak ada, Pixhawk terputus, atau ada cek kesiapan yang tidak diketahui.
 * Cek yang diketahui gagal (mis. GPS belum 3D) tidak memblokir: backend tetap menolak bila tidak aman.
 */
export function dropBlockReason(status: DroneStatus | null): string | null {
  if (!status) return "Kesiapan tidak diketahui: belum ada telemetri.";
  if (!status.connected) return "Pixhawk terputus.";
  const unknown = dropReadiness(status).filter((c) => c.ok === null);
  if (unknown.length > 0) return `Kesiapan tidak diketahui: ${unknown.map((c) => c.label.toLowerCase()).join(", ")}.`;
  return null;
}

export const PREFLIGHT_PENDING = "Preflight belum selesai.";

/** Semua kunci tombol drop dari state store: kesiapan drone, telemetri segar, lalu preflight. */
export function dropGate(state: { status: DroneStatus | null; stale: boolean; preflightDone: boolean }): string | null {
  const reason = dropBlockReason(state.status);
  if (reason) return reason;
  if (state.stale) return "Telemetri basi: kondisi drone terkini tidak diketahui.";
  return state.preflightDone ? null : PREFLIGHT_PENDING;
}
