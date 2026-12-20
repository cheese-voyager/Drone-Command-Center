import type { Insight as InsightData } from "../../utils/interpret";
import { StatusIndicator } from "./StatusIndicator";

interface InsightProps {
  insight: InsightData;
  /** compact: hanya satu baris judul (untuk widget kecil); detail tetap ada sebagai title. */
  compact?: boolean;
}

/** Interpretasi kondisi: judul berwarna status dan arti/tindakan yang disarankan di bawahnya. */
export function Insight({ insight, compact = false }: InsightProps) {
  return (
    <div className="av-insight" data-tone={insight.tone} data-compact={compact || undefined} role="status" title={compact ? insight.detail : undefined}>
      <StatusIndicator tone={insight.tone} label={insight.headline} />
      <p className="av-insight__detail">{insight.detail}</p>
    </div>
  );
}
