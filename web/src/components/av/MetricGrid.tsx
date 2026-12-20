import type { CSSProperties, ReactNode } from "react";
import { StatusIndicator, type Tone } from "./StatusIndicator";

export interface Metric {
  label: string;
  /** null, undefined, atau bukan angka = belum ada telemetri: tampil "-" tanpa satuan, bukan nol. */
  value: number | string | null | undefined;
  unit?: string;
  digits?: number;
  sub?: ReactNode;
  tone?: Extract<Tone, "ok" | "warn" | "danger">;
  /** Melebar dua kolom, untuk nilai panjang seperti koordinat. */
  wide?: boolean;
}

/**
 * Grid label dan angka bergaris halus, selebar kartu. Baris membagi tinggi kartu sama rata, jadi kartu sebaris
 * tetap sejajar tanpa ruang kosong di bawahnya. `columns` boleh berupa pola CSS bila isi kolom tidak sama lebar.
 */
export function MetricGrid({ items, columns = 3, label }: { items: Metric[]; columns?: number | string; label?: string }) {
  const template = typeof columns === "number" ? `repeat(${columns}, minmax(0, 1fr))` : columns;
  return (
    <dl className="av-metrics" aria-label={label} style={{ "--av-cols": template } as CSSProperties}>
      {items.map(({ label: name, value, unit, digits = 1, sub, tone, wide }) => {
        const empty = value === null || value === undefined || (typeof value === "number" && !Number.isFinite(value));
        return (
          <div key={name} data-empty={empty || undefined} data-tone={empty ? undefined : tone} data-wide={wide || undefined}>
            <dt>{name}</dt>
            <dd className="av-num">
              {empty ? "-" : typeof value === "number" ? value.toFixed(digits) : value}
              {!empty && unit ? <span className="av-metrics__unit">{unit === "°" || unit === "%" ? unit : ` ${unit}`}</span> : null}
              {sub ? <span className="av-metrics__sub">{sub}</span> : null}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export interface StatusRow {
  label: string;
  value: ReactNode;
  /** Dengan tone: titik status dan teks. Tanpa tone: nilai biasa. */
  tone?: Tone;
  title?: string;
}

/** Nama di kiri, status atau nilai sejajar di kanan. */
export function StatusList({ rows }: { rows: StatusRow[] }) {
  return (
    <dl className="av-list">
      {rows.map(({ label, value, tone, title }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="av-num" title={title}>
            {tone ? <StatusIndicator tone={tone} label={String(value)} /> : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
