import type { Tone } from "../av/StatusIndicator";

export interface LinkSnapshot {
  error: string | null;
  connecting: boolean;
  /** Klien MQTT sudah dibuat (GET /mqtt berhasil). */
  client: boolean;
  backendOnline: boolean;
  hasStatus: boolean;
  pixhawk: boolean;
  armed: boolean;
  stale: boolean;
  lastStatusAt: number;
  /** Sumber data adalah simulasi: tidak ada tautan nyata yang boleh diklaim normal. */
  simulated?: boolean;
}

export interface LinkRow {
  key: "mqtt" | "backend" | "pixhawk" | "telemetry";
  label: string;
  tone: Tone;
  value: string;
}

export interface Summary {
  tone: Tone;
  label: string;
}

export function fmtAge(lastStatusAt: number, now: number): string {
  if (!lastStatusAt) return "belum pernah";
  const seconds = Math.max(0, Math.round((now - lastStatusAt) / 1000));
  if (seconds < 2) return "baru saja";
  if (seconds < 60) return `${seconds} dtk lalu`;
  return `${Math.floor(seconds / 60)} mnt lalu`;
}

/** Satu ringkasan untuk header. Urutan mengikuti tingkat keparahan. */
export function summarizeLinks(s: LinkSnapshot): Summary {
  if (s.simulated) return { tone: "info", label: "Simulasi" };
  if (s.error) return { tone: "danger", label: "Koneksi gagal" };
  if (!s.client && s.connecting) return { tone: "info", label: "Menghubungkan" };
  if (!s.client) return { tone: "offline", label: "Tidak terhubung" };
  if (!s.backendOnline) return { tone: "offline", label: "Backend offline" };
  if (!s.hasStatus) return { tone: "warn", label: "Menunggu telemetri" };
  if (!s.pixhawk) return { tone: "warn", label: "Pixhawk terputus" };
  if (s.stale) return { tone: "warn", label: "Telemetri basi" };
  return { tone: "ok", label: "Tautan normal" };
}

/** Rincian per tautan. Tanpa data = "tidak diketahui", bukan status palsu. */
export function linkRows(s: LinkSnapshot, now: number): LinkRow[] {
  const mqtt: LinkRow = s.error
    ? { key: "mqtt", label: "MQTT", tone: "danger", value: "Gagal terhubung" }
    : !s.client
      ? { key: "mqtt", label: "MQTT", tone: s.connecting ? "info" : "offline", value: s.connecting ? "Menghubungkan" : "Tidak terhubung" }
      : !s.hasStatus
        ? { key: "mqtt", label: "MQTT", tone: "warn", value: "Menunggu pesan" }
        : s.stale
          ? { key: "mqtt", label: "MQTT", tone: "warn", value: "Tidak ada pesan baru" }
          : { key: "mqtt", label: "MQTT", tone: "ok", value: "Menerima data" };

  const backend: LinkRow = !s.client
    ? { key: "backend", label: "Backend", tone: "offline", value: "Tidak diketahui" }
    : { key: "backend", label: "Backend", tone: s.backendOnline ? "ok" : "offline", value: s.backendOnline ? "Online" : "Offline" };

  const pixhawk: LinkRow = !s.hasStatus
    ? { key: "pixhawk", label: "Pixhawk", tone: "offline", value: "Tidak diketahui" }
    : { key: "pixhawk", label: "Pixhawk", tone: s.pixhawk ? "ok" : "warn", value: s.pixhawk ? "Terhubung" : "Terputus" };

  const age = fmtAge(s.lastStatusAt, now);
  const telemetry: LinkRow = !s.hasStatus
    ? { key: "telemetry", label: "Telemetri", tone: "offline", value: "Belum ada data" }
    : { key: "telemetry", label: "Telemetri", tone: s.stale ? "warn" : "ok", value: `${s.stale ? "Basi" : "Segar"}, ${age}` };

  const rows = [mqtt, backend, pixhawk, telemetry];
  return s.simulated ? rows.map((row) => ({ ...row, tone: "info", value: "Simulasi" })) : rows;
}

/** Status arm. Tanpa telemetri tidak boleh ditampilkan sebagai DISARMED. */
export function armState(s: Pick<LinkSnapshot, "hasStatus" | "armed">): Summary {
  if (!s.hasStatus) return { tone: "offline", label: "Arm tidak diketahui" };
  return s.armed ? { tone: "danger", label: "ARMED" } : { tone: "ok", label: "DISARMED" };
}
