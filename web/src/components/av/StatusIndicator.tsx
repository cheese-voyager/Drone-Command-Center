/** ok = aman/online, warn = waspada, danger = bahaya/error, offline = tidak ada data, info = netral. */
export type Tone = "ok" | "warn" | "danger" | "offline" | "info";

export function StatusIndicator({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span className="av-status" data-tone={tone}>
      <i className="av-status__dot" aria-hidden />
      {label}
    </span>
  );
}
