import { useCallback, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";

export const MISSION_PHASES = ["PETAKAN", "MUAT", "TERBANG", "DROP", "LAPORAN"] as const;
export const PHASE_DURATION = 6;

export type MissionPhase = (typeof MISSION_PHASES)[number];
export type MissionPlaybackState = { elapsed: number; index: number; progress: number };
export type MissionPlaybackRef = MutableRefObject<MissionPlaybackState>;

export function useMissionPlayback() {
  const [index, setIndex] = useState(0);
  const playback = useRef<MissionPlaybackState>({ elapsed: 0, index: 0, progress: 0 });

  const advance = useCallback((delta: number) => {
    playback.current.elapsed += delta;
    const cycles = playback.current.elapsed / PHASE_DURATION;
    const next = Math.floor(cycles) % MISSION_PHASES.length;
    playback.current.progress = cycles % 1;
    if (next !== playback.current.index) {
      playback.current.index = next;
      setIndex(next);
    }
  }, []);

  const jumpTo = useCallback((next: number) => {
    const safe = ((next % MISSION_PHASES.length) + MISSION_PHASES.length) % MISSION_PHASES.length;
    playback.current.index = safe;
    playback.current.elapsed = safe * PHASE_DURATION;
    playback.current.progress = 0;
    setIndex(safe);
  }, []);

  const phase = MISSION_PHASES[index];
  return useMemo(() => ({ index, phase, playback, advance, jumpTo }), [index, phase, advance, jumpTo]);
}
