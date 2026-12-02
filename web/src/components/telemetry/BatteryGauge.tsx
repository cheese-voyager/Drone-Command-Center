interface BatteryGaugeProps {
  percent: number;
  /** Dipertahankan untuk kompatibilitas pemanggil; ukuran kini mengikuti tipografi. */
  size?: number;
}

/** Sisa baterai: angka besar dan meter horizontal (tanpa gauge lingkaran dekoratif). */
export function BatteryGauge({ percent }: BatteryGaugeProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const tone = clamped < 25 ? "error" : clamped < 50 ? "warn" : "ok";
  return (
    <div className="av-gauge" data-tone={tone}>
      <span className="av-gauge__value av-num">{clamped.toFixed(0)}%</span>
      <span className="av-gauge__label av-caption">Sisa</span>
      <span className="av-meter" data-tone={tone} aria-hidden>
        <span style={{ width: `${clamped}%` }} />
      </span>
    </div>
  );
}
