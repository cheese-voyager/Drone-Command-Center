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
