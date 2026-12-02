import type { FlightLogSession } from "../../store/flightLogStore";
import type { DropRecord } from "../../types";

/** Periode yang diminta proposal: 1, 3, 7, 14, 30 hari. */
export const PERIODS = [1, 3, 7, 14, 30] as const;
export type PeriodDays = (typeof PERIODS)[number];

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export interface SeriesStats {
  count: number;
  avg: number | null;
  min: number | null;
  max: number | null;
}

export interface Bucket {
  start: number;
  label: string;
  drops: number;
  flightSeconds: number;
  alt: SeriesStats;
}

export interface PeriodSummary {
  from: number;
  to: number;
  sessions: number;
  flightSeconds: number;
  drops: number;
  alt: SeriesStats;
  speed: SeriesStats;
  /** Waktu data terbaru (ms) dari sesi atau drop, null bila tidak ada data di periode. */
  lastUpdate: number | null;
  buckets: Bucket[];
}

export function statsOf(values: (number | null | undefined)[]): SeriesStats {
  const finite = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (finite.length === 0) return { count: 0, avg: null, min: null, max: null };
  return {
    count: finite.length,
    avg: finite.reduce((sum, v) => sum + v, 0) / finite.length,
    min: Math.min(...finite),
    max: Math.max(...finite),
  };
}

/** Detik terbang sesi yang jatuh di dalam jendela [from, to). */
function overlapSeconds(session: FlightLogSession, from: number, to: number) {
  const start = Math.max(session.startedAt, from);
  const end = Math.min(session.endedAt, to);
  return end > start ? (end - start) / 1000 : 0;
}

function bucketLabel(start: number, hourly: boolean) {
  const d = new Date(start);
  return hourly
    ? d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false })
    : d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

/**
 * Ringkasan periode dari data nyata yang tersedia: sesi terbang browser ini dan
 * drop tersimpan di backend. Periode 1 hari dibagi per jam, selebihnya per hari.
 */
export function summarizePeriod(sessions: FlightLogSession[], drops: DropRecord[], days: PeriodDays, now: number = Date.now()): PeriodSummary {
  const to = now;
  const from = now - days * DAY_MS;
  const hourly = days === 1;
  const size = hourly ? HOUR_MS : DAY_MS;
  const count = hourly ? 24 : days;

  const inSessions = sessions.filter((s) => overlapSeconds(s, from, to) > 0);
  const points = inSessions.flatMap((s) => s.points.filter((p) => p.time >= from && p.time < to));
  const inDrops = drops.filter((d) => d.time * 1000 >= from && d.time * 1000 < to);

  const buckets: Bucket[] = Array.from({ length: count }, (_, i) => {
    const start = from + i * size;
    const end = start + size;
    return {
      start,
      label: bucketLabel(start, hourly),
      drops: inDrops.filter((d) => d.time * 1000 >= start && d.time * 1000 < end).length,
      flightSeconds: inSessions.reduce((sum, s) => sum + overlapSeconds(s, start, end), 0),
      alt: statsOf(points.filter((p) => p.time >= start && p.time < end).map((p) => p.alt)),
    };
  });

  const latest = [...inSessions.map((s) => Math.min(s.endedAt, to)), ...inDrops.map((d) => d.time * 1000)];

  return {
    from,
    to,
    sessions: inSessions.length,
    flightSeconds: inSessions.reduce((sum, s) => sum + overlapSeconds(s, from, to), 0),
    drops: inDrops.length,
    alt: statsOf(points.map((p) => p.alt)),
    speed: statsOf(points.map((p) => p.speed)),
    lastUpdate: latest.length > 0 ? Math.max(...latest) : null,
    buckets,
  };
}
