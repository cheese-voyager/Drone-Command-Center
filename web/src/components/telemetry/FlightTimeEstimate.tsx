import { fmtMinutes } from "../../utils/format";
import { Card } from "../ui/Card";

interface FlightTimeEstimateProps {
  minutes: number | null;
}

export function FlightTimeEstimate({ minutes }: FlightTimeEstimateProps) {
  return (
    <Card title="Estimasi terbang">
      <div className="metric">
        <span className="metric-value small">{fmtMinutes(minutes)}</span>
        <span className="metric-sub">Berdasarkan arus rata-rata</span>
      </div>
    </Card>
  );
}
