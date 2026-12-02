import type { ReactNode } from "react";
import type { Tone } from "./StatusIndicator";

interface ReadoutProps {
  label: string;
  /** null/undefined = belum ada telemetri: tampil "-" tanpa satuan, bukan angka nol. */
  value: number | string | null | undefined;
  unit?: string;
  digits?: number;
  sub?: ReactNode;
  size?: "md" | "lg";
  tone?: Exclude<Tone, "info" | "offline">;
}

export function Readout({ label, value, unit, digits = 1, sub, size = "md", tone }: ReadoutProps) {
  const empty = value === null || value === undefined || (typeof value === "number" && !Number.isFinite(value));
  const text = empty ? "-" : typeof value === "number" ? value.toFixed(digits) : value;

  return (
    <div className={`av-readout${size === "lg" ? " av-readout--lg" : ""}`} data-empty={empty || undefined} data-tone={empty ? undefined : tone}>
      <span className="av-label">{label}</span>
      <span className="av-readout__value">
        {text}
        {!empty && unit ? <span className="av-readout__unit">{unit}</span> : null}
      </span>
      {sub ? <span className="av-readout__sub">{sub}</span> : null}
    </div>
  );
}
