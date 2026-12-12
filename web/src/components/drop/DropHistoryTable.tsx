import { exportDropsExcel, exportDropsPdf } from "../../utils/reports";
import { fmtDateTime } from "../../utils/format";
import type { DropRecord } from "../../types";

interface DropHistoryTableProps {
  drops: DropRecord[];
}

export function DropHistoryTable({ drops }: DropHistoryTableProps) {
  if (drops.length === 0) {
    return <p className="av-empty">Belum ada drop.</p>;
  }

  return (
    <div className="av-tablewrap">
      <div className="av-tablewrap__head">
        <span className="av-caption">{drops.length} titik drop tercatat</span>
        <div className="av-tablewrap__actions">
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportDropsPdf(drops)}>
            Ekspor PDF
          </button>
          <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => exportDropsExcel(drops)}>
            Ekspor Excel
          </button>
        </div>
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
            {drops.map((drop) => (
              <tr key={drop.time}>
                <td className="av-num">{fmtDateTime(drop.time)}</td>
                <td className="av-num">{drop.lat === null ? "-" : drop.lat.toFixed(6)}</td>
                <td className="av-num">{drop.lon === null ? "-" : drop.lon.toFixed(6)}</td>
                <td className="av-num">{drop.thrust}%</td>
                <td className="av-num">{drop.duration} s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
