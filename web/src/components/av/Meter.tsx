import type { ReactNode } from "react";
import type { Tone } from "./StatusIndicator";

/** Bar 0 sampai 100. null = belum ada data: jalur kosong tanpa isian. Angkanya selalu tertulis di sampingnya. */
export function Meter({ value, tone }: { value: number | null; tone?: Tone }) {
  return (
    <span className="av-meter" data-tone={tone} aria-hidden>
      {value === null ? null : <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />}
    </span>
  );
}

/** Angka utama kartu dengan bar kapasitas di sampingnya. */
export function ProgressFigure({ value, unit, percent, tone, end }: { value: string; unit?: string; percent: number | null; tone?: Tone; end?: ReactNode }) {
  return (
    <div className="av-progress" data-tone={tone}>
      <p className="av-progress__value av-num">
        {value}
        {unit ? <span className="av-metrics__unit"> {unit}</span> : null}
      </p>
      <Meter value={percent} tone={tone} />
      {end ? <span className="av-progress__end av-num">{end}</span> : null}
    </div>
  );
}
