import { useLinkSnapshot } from "../../components/layout/LinkStatus";
import { useDroneStore } from "../../store/droneStore";
import { assessDrone } from "../../utils/interpret";

/** Satu baris peringatan: galat koneksi, atau tindakan paling mendesak. Saat semua normal tidak memakan ruang. */
export function OverviewAlert() {
  const error = useDroneStore((s) => s.error);
  const { tone, actions } = assessDrone(useDroneStore((s) => s.status), useLinkSnapshot());
  if (error) {
    return (
      <p className="ov-alert" data-tone="danger" role="alert">
        Koneksi ke backend gagal: {error}
      </p>
    );
  }
  if (tone === "ok" || tone === "info") return null;
  return (
    <p className="ov-alert" data-tone={tone} role="status">
      {actions[0]}
    </p>
  );
}
