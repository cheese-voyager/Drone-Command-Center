import { linkRows, type LinkSnapshot } from "../layout/linkHealth";
import { dropReadiness } from "../drop/readiness";
import type { DroneStatus } from "../../types";
import type { FlightRisk } from "../../utils/weather";

export interface PreflightCheck {
  key: string;
  label: string;
  detail: string;
  /** null = belum ada data. Untuk syarat wajib, tidak diketahui sama dengan belum terpenuhi. */
  ok: boolean | null;
  required: boolean;
}

/**
 * Pemeriksaan preflight: tautan, kesiapan drone, dan cuaca. Cuaca dan benih hanya anjuran: prakiraan
 * butuh internet yang sering tidak ada di jaringan drone, dan drone boleh terbang tanpa benih.
 */
export function preflightChecks(link: LinkSnapshot, status: DroneStatus | null, weather: FlightRisk | null): PreflightCheck[] {
  const value = Object.fromEntries(linkRows(link, Date.now()).map((row) => [row.key, row.value]));
  return [
    { key: "mqtt", label: "Koneksi MQTT", detail: value.mqtt, ok: link.client && !link.error, required: true },
    { key: "backend", label: "Backend online", detail: value.backend, ok: link.client ? link.backendOnline : null, required: true },
    { key: "telemetry", label: "Telemetri segar", detail: value.telemetry, ok: link.hasStatus ? !link.stale : null, required: true },
    ...dropReadiness(status).map((check) => ({ ...check, required: check.key !== "seed" })),
    {
      key: "weather",
      label: "Cuaca dalam batas operasi",
      detail: weather ? weather.reasons.join(", ") || "Tidak ada faktor risiko" : "Prakiraan BMKG belum tersedia",
      ok: weather ? weather.level === "ok" : null,
      required: false,
    },
  ];
}

export function preflightPassed(checks: PreflightCheck[]): boolean {
  return checks.every((check) => !check.required || check.ok === true);
}
