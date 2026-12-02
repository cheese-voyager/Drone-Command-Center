import { useState } from "react";
import { BarChart } from "../charts/BarChart";
import { DropHistoryTable } from "./DropHistoryTable";
import { dropBucketsByDay, dropBucketsByHour, summarizeDrops } from "../../utils/dropStats";
import { fmtDuration, fmtNumber } from "../../utils/format";
import type { DropRecord } from "../../types";

interface DropHistoryPanelProps {
  drops: DropRecord[];
}

/** Riwayat drop: ringkasan dan sebaran di kiri, tabel titik drop dengan ekspor di kanan. */
export function DropHistoryPanel({ drops }: DropHistoryPanelProps) {
  const summary = summarizeDrops(drops);
  const [bucketMode, setBucketMode] = useState<"hour" | "day">("hour");
  const buckets = bucketMode === "hour" ? dropBucketsByHour(drops) : dropBucketsByDay(drops);

  return (
    <div className="av-history">
      <div className="av-history__side">
        <section className="av-section" aria-labelledby="dh-summary">
          <h2 id="dh-summary" className="av-label av-section__title">
            Ringkasan drop
          </h2>
          <dl className="av-history__figures">
            <div>
              <dt>Total drop</dt>
              <dd className="av-num">{summary.count}</dd>
            </div>
            <div>
              <dt>Berkoordinat</dt>
              <dd className="av-num">{summary.located}</dd>
            </div>
            <div>
              <dt>Rata-rata thrust</dt>
              <dd className="av-num">{summary.avg_thrust === null ? "-" : `${fmtNumber(summary.avg_thrust, 0)}%`}</dd>
            </div>
            <div>
              <dt>Total durasi</dt>
              <dd className="av-num">{fmtDuration(summary.total_duration_s)}</dd>
            </div>
          </dl>
        </section>
        <section className="av-section" aria-labelledby="dh-spread">
          <header className="av-section__head">
            <h2 id="dh-spread" className="av-label av-section__title">
              Sebaran drop
            </h2>
            <div className="av-segmented" role="group" aria-label="Pengelompokan">
              <button type="button" aria-pressed={bucketMode === "hour"} onClick={() => setBucketMode("hour")}>
                Per jam
              </button>
              <button type="button" aria-pressed={bucketMode === "day"} onClick={() => setBucketMode("day")}>
                Per hari
              </button>
            </div>
          </header>
          <BarChart
            data={buckets.map((bucket) => ({ label: bucket.label, value: bucket.value, color: "var(--av-chart-3)" }))}
            height={180}
            emptyText="Belum ada drop"
          />
        </section>
      </div>
      <section className="av-section av-history__table" aria-labelledby="dh-points">
        <h2 id="dh-points" className="av-label av-section__title">
          Titik drop
        </h2>
        <DropHistoryTable drops={drops} />
      </section>
    </div>
  );
}
