import type { CSSProperties, ReactNode } from "react";

export function Panel({
  title,
  tag,
  hue,
  className = "",
  children,
}: {
  title?: string;
  tag?: ReactNode;
  hue?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`panel ${className}`} style={hue ? ({ "--hue": `var(--${hue})` } as CSSProperties) : undefined}>
      {title && (
        <header>
          <h2>{title}</h2>
          {tag != null && <span className="tag">{tag}</span>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  const na = value === "—";
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd className={na ? "na" : ""}>
        {value}
        {unit && !na && <small>{unit}</small>}
      </dd>
    </div>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <dl className="stats">{children}</dl>;
}

export function Meter({ value, hue = "var(--ok)", mark }: { value: number | null; hue?: string; mark?: number }) {
  const v = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div className="meter" style={{ "--hue": hue } as CSSProperties} role="meter" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${v}%` }} />
      {mark != null && <em style={{ left: `${mark}%` }} />}
    </div>
  );
}

export function Banner({ tone, children }: { tone: "warn" | "bad" | "info"; children: ReactNode }) {
  return <div className={`banner ${tone}`}>{children}</div>;
}

export function Field({
  label,
  hint,
  children,
  hue,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  hue?: string;
}) {
  return (
    <label className="field" style={hue ? ({ "--hue": `var(--${hue})` } as CSSProperties) : undefined}>
      {label}
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  hint,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <input
        type="number"
        inputMode="decimal"
        value={Number.isNaN(value) ? "" : value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
      />
    </Field>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="group">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
