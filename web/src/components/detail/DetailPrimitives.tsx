import type { ReactNode } from "react";

export interface DetailMetricItem {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
}

/** Daftar metrik. className lama "grid-2"/"grid-3"/"grid-4" dibaca sebagai jumlah kolom. */
export function DetailMetrics({ items, className = "grid-4" }: { items: DetailMetricItem[]; className?: string }) {
  const cols = className.match(/grid-(\d)/)?.[1] ?? "4";
  return (
    <dl className={`av-metrics av-metrics--${cols}`}>
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd className="av-num">{item.value}</dd>
          {item.sub ? <dd className="av-metrics__sub">{item.sub}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

export function DetailBar({
  value,
  max = 100,
  tone = "",
}: {
  value: number | null;
  max?: number;
  tone?: "" | "ok" | "warn" | "error";
}) {
  const safeMax = max > 0 ? max : 1;
  const percent = value === null || !Number.isFinite(value) ? 0 : Math.max(0, Math.min(100, (value / safeMax) * 100));
  return (
    <span className="av-meter" data-tone={tone || undefined} aria-hidden>
      <span style={{ width: `${percent}%` }} />
    </span>
  );
}

export function DetailEmpty({ children }: { children: ReactNode }) {
  return <p className="av-empty">{children}</p>;
}
