import { fmtNumber } from "../../utils/format";
import { Card } from "../ui/Card";
import { DetailMetrics } from "../detail/DetailPrimitives";

interface ImuAttitudeProps {
  pitch: number | null;
  roll: number | null;
  yaw: number | null;
}

export function ImuAttitude({ pitch, roll, yaw }: ImuAttitudeProps) {
  const deg = (v: number | null, d = 1) => (v === null ? "-" : `${fmtNumber(v, d)}°`);
  return (
    <Card title="Orientasi (IMU)">
      <DetailMetrics
        className="grid-3"
        items={[
          { label: "Pitch", value: deg(pitch) },
          { label: "Roll", value: deg(roll) },
          { label: "Yaw", value: deg(yaw, 0) },
        ]}
      />
    </Card>
  );
}
