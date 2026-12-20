import { useMemo } from "react";
import { usePager } from "../ui/Pager";
import { fmtDateTime } from "../../utils/format";
import type { DropRecord } from "../../types";

interface DropHistoryTableProps {
  drops: DropRecord[];
}

export function DropHistoryTable({ drops }: DropHistoryTableProps) {
  const newest = useMemo(() => [...drops].reverse(), [drops]);
  const { rows, pager } = usePager(newest, 4,"titik drop");
  if (drops.length === 0) {
    return <p className="av-empty">Belum ada drop.</p>;
  }

  return (
    <div className="av-tablewrap">
      <div className="av-tablewrap__head">
        <span className="av-caption">{drops.length} titik drop tercatat</span>
        {pager}
      </div>
      <div className="av-tablewrap__scroll">
        <table className="av-table">
          <thead>
            <tr>
              <th scope="col">Waktu</th>
              <th scope="col">Lat</th>
              <th scope="col">Lon</th>
              <th scope="col">Thrust</th>
              <th scope="col">Durasi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((drop) => (
              <tr key={drop.time}>
                <td data-label="Waktu" className="av-num">{fmtDateTime(drop.time)}</td>
                <td data-label="Lat" className="av-num">{drop.lat === null ? "-" : drop.lat.toFixed(6)}</td>
                <td data-label="Lon" className="av-num">{drop.lon === null ? "-" : drop.lon.toFixed(6)}</td>
                <td data-label="Thrust" className="av-num">{drop.thrust}%</td>
                <td data-label="Durasi" className="av-num">{drop.duration} s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
