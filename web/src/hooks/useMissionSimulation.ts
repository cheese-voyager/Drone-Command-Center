import { useEffect, useState } from "react";

export type MissionTelemetry = {
  battery: number;
  altitude: number;
  speed: number;
  wind: number;
  seeds: number;
  progress: number;
  signal: number;
};

const TICK_MS = 900;

export function useMissionSimulation(paused: boolean): MissionTelemetry {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setTick((value) => value + 1), TICK_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const time = tick * 0.18;

  return {
    battery: Math.round(84 - (tick % 90) * 0.18),
    altitude: Number((42 + Math.sin(time) * 3.2).toFixed(1)),
    speed: Number((5.4 + Math.sin(time * 0.7) * 0.4).toFixed(1)),
    wind: Number((2.1 + Math.cos(time * 0.5) * 0.6).toFixed(1)),
    seeds: 1280 + (tick % 90) * 6,
    progress: 38 + (tick % 62),
    signal: 94 + Math.round(Math.sin(time * 0.9) * 3),
  };
}
