import { StatusIndicator } from "../../components/av/StatusIndicator";
import { useLinkSnapshot } from "../../components/layout/LinkStatus";
import { useDroneStore } from "../../store/droneStore";
import { assessDrone } from "../../utils/interpret";

/**
 * Ringkasan kondisi seluruh sistem: satu status, dan tindakan yang paling mendesak.
 * Operator cukup membaca ini untuk tahu apakah perlu bertindak, sebelum melihat widget.
 */
export function CommandBrief() {
  const status = useDroneStore((s) => s.status);
  const snapshot = useLinkSnapshot();
  const assessment = assessDrone(status, snapshot);
  return (
    <section className="ov-brief" data-tone={assessment.tone} aria-label="Kondisi keseluruhan drone" role="status">
      <StatusIndicator tone={assessment.tone} label={assessment.headline} />
      <ul className="ov-brief__actions">
        {assessment.actions.map((action) => (
          <li key={action} title={action}>
            {action}
          </li>
        ))}
      </ul>
    </section>
  );
}
