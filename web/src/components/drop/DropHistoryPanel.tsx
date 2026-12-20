import { useState } from "react";
import { CardHead } from "../av/CardHead";
import { MetricGrid } from "../av/MetricGrid";
import { BarChart } from "../charts/BarChart";
import { ExportButtons } from "../ui/ExportButtons";
import { DropHistoryTable } from "./DropHistoryTable";
import { exportDrops } from "../../utils/reports";
import { dropBucketsByDay, dropBucketsByHour, summarizeDrops } from "../../utils/dropStats";
import { fmtDuration } from "../../utils/format";
import type { DropRecord } from "../../types";

interface DropHistoryPanelProps {
  drops: DropRecord[];
}

/** Riwayat drop: ringkasan, sebaran, dan tabel titik drop dengan ekspor, sebaris. */
export function DropHistoryPanel({ drops }: DropHistoryPanelProps) {
  const summary = summarizeDrops(drops);
  const [bucketMode, setBucketMode] = useState<"hour" | "day">("hour");
  const buckets = bucketMode === "hour" ? dropBucketsByHour(drops) : dropBucketsByDay(drops);

  return (
    <section className="av-history" aria-label="Riwayat drop">
        <section className="av-card av-history__sum" aria-labelledby="dh-summary">
          <CardHead id="dh-summary" title="Ringkasan drop" />
          <MetricGrid
            columns={2}
            items={[
              { label: "Total drop", value: summary.count, digits: 0 },
              { label: "Berkoordinat", value: summary.located, digits: 0 },
              { label: "Rata-rata thrust", value: summary.avg_thrust, unit: "%", digits: 0 },
              { label: "Total durasi", value: fmtDuration(summary.total_duration_s) },
            ]}
          />
        </section>
        <section className="av-card av-history__spread" aria-labelledby="dh-spread">
          <CardHead id="dh-spread" title="Sebaran drop">
            <div className="av-segmented" role="group" aria-label="Pengelompokan">
              <button type="button" aria-pressed={bucketMode === "hour"} onClick={() => setBucketMode("hour")}>
                Per jam
              </button>
              <button type="button" aria-pressed={bucketMode === "day"} onClick={() => setBucketMode("day")}>
                Per hari
              </button>
            </div>
          </CardHead>
          <BarChart
            data={buckets.map((bucket) => ({ label: bucket.label, value: bucket.value, color: "var(--av-chart-3)" }))}
            height="100%"
            emptyText="Belum ada drop"
          />
        </section>
      <section className="av-card av-history__table" aria-labelledby="dh-points">
        <CardHead id="dh-points" title="Titik drop">
          {drops.length > 0 ? <ExportButtons onExport={(format) => exportDrops[format](drops)} /> : null}
        </CardHead>
        <DropHistoryTable drops={drops} />
      </section>
    </section>
  );
}
