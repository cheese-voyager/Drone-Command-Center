import { useEffect, useId, useMemo, useRef, useState } from "react";

export interface Series {
  name: string;
  color: string;
  values: (number | null)[];
  unit?: string;
}

/** Grafik garis ringan (SVG). Titik null memutus garis, bukan jadi nol. */
export function LineChart({
  series,
  times,
  height = 190,
  min,
  max,
  digits = 1,
  band,
}: {
  series: Series[];
  times: number[];
  height?: number;
  min?: number;
  max?: number;
  digits?: number;
  /** garis batas, misalnya batas aman baterai */
  band?: { value: number; label: string };
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  const H = height;
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(240, Math.round(el.clientWidth))));
    ro.observe(el);
    setW(Math.max(240, Math.round(el.clientWidth)));
    return () => ro.disconnect();
  }, []);
  const pad = { l: 40, r: 10, t: 10, b: 22 };
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);

  const { lo, hi } = useMemo(() => {
    const all = series.flatMap((s) => s.values).filter((v): v is number => v != null);
    let a = min ?? (all.length ? Math.min(...all) : 0);
    let b = max ?? (all.length ? Math.max(...all) : 1);
    if (min == null && max == null && a === b) {
      a -= 1;
      b += 1;
    }
    if (min == null) a -= (b - a) * 0.08;
    if (max == null) b += (b - a) * 0.08;
    return { lo: a, hi: b };
  }, [series, min, max]);

  const n = times.length;
  const x = (i: number) => pad.l + (n <= 1 ? 0 : (i / (n - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo || 1)) * (H - pad.t - pad.b);

  const ticks = [0, 0.5, 1].map((f) => lo + (hi - lo) * f);
  const empty = series.every((s) => s.values.every((v) => v == null));

  function path(values: (number | null)[]) {
    let d = "";
    let pen = false;
    values.forEach((v, i) => {
      if (v == null) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  }

  const span = n > 1 ? (times[n - 1] - times[0]) / 1000 : 0;
  const hi_i = hover != null && hover < n ? hover : null;

  const dec = hi - lo < 0.6 ? 2 : hi - lo < 6 ? 1 : 0;

  return (
    <div ref={wrap}>
      <svg
        className="chart"
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={series.map((s) => s.name).join(", ")}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          if (n > 1) setHover(Math.max(0, Math.min(n - 1, Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1)))));
        }}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line-2)" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end">
              {t.toFixed(dec)}
            </text>
          </g>
        ))}
        {band && band.value > lo && band.value < hi && (
          <g>
            <line x1={pad.l} x2={W - pad.r} y1={y(band.value)} y2={y(band.value)} stroke="var(--bad)" strokeDasharray="5 4" />
            <text x={W - pad.r - 2} y={y(band.value) - 5} textAnchor="end" style={{ fill: "var(--bad)" }}>
              {band.label}
            </text>
          </g>
        )}
        {series.map((s, si) => (
          <g key={s.name}>
            {si === 0 && series.length === 1 && n > 1 && (
              <>
                <defs>
                  <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={s.color} stopOpacity=".22" />
                    <stop offset="1" stopColor={s.color} stopOpacity="0" />
                  </linearGradient>
                </defs>
                {!s.values.includes(null) && (
                  <path d={`${path(s.values)}L${x(n - 1)} ${H - pad.b}L${x(0)} ${H - pad.b}Z`} fill={`url(#${id}-g)`} />
                )}
              </>
            )}
            <path d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        ))}
        <text x={pad.l} y={H - 5}>
          {span > 0 ? `${Math.round(span)} dtk lalu` : ""}
        </text>
        <text x={W - pad.r} y={H - 5} textAnchor="end">
          sekarang
        </text>
        {hi_i != null && (
          <g>
            <line x1={x(hi_i)} x2={x(hi_i)} y1={pad.t} y2={H - pad.b} stroke="var(--ink-3)" strokeDasharray="3 3" />
            {series.map((s) => {
              const v = s.values[hi_i];
              return v == null ? null : <circle key={s.name} cx={x(hi_i)} cy={y(v)} r="4" fill="#fff" stroke={s.color} strokeWidth="2.2" />;
            })}
          </g>
        )}
        {empty && (
          <text x={W / 2} y={H / 2} textAnchor="middle" style={{ fontSize: 14 }}>
            Belum ada data
          </text>
        )}
      </svg>
      <div className="legend">
        {series.map((s) => {
          const v = hi_i != null ? s.values[hi_i] : s.values[s.values.length - 1];
          return (
            <span key={s.name}>
              <i style={{ background: s.color }} />
              {s.name}{" "}
              <b style={{ color: "var(--ink)" }}>
                {v == null ? "—" : `${v.toFixed(digits)}${s.unit ? ` ${s.unit}` : ""}`}
              </b>
            </span>
          );
        })}
      </div>
    </div>
  );
}
