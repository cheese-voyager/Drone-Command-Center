import { Kpi } from "../../components/av/Kpi";
import { useLinkSnapshot } from "../../components/layout/LinkStatus";
import { useDroneStore } from "../../store/droneStore";
import { GPS_FIX_NAMES } from "../../utils/constants";
import { fmtMinutes, fmtNumber } from "../../utils/format";
import { assessDrone } from "../../utils/interpret";
import { batteryTone, gpsTone } from "./overviewText";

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

/** Empat kartu yang dibaca lebih dulu: GPS, baterai, ketinggian, dan kondisi keseluruhan. */
export function StatusStrip() {
  const status = useDroneStore((s) => s.status);
  const stale = useDroneStore((s) => s.stale);
  const assessment = assessDrone(status, useLinkSnapshot());
  const fix = status?.gps_fix ?? null;
  const battery = status?.battery ?? null;
  const percent = battery && Number.isFinite(battery.remaining_percent) ? battery.remaining_percent : null;
  const alt = status?.alt ?? null;
  return (
    <section className="av-kpis" aria-label="Ringkasan drone">
      <Kpi
        icon="gps"
        label="Status GPS"
        value={fix === null ? null : GPS_FIX_NAMES[fix] ?? `fix ${fix}`}
        empty="Tidak diketahui"
        tone={gpsTone(fix)}
        status={status?.satellites != null ? `${Math.round(status.satellites)} satelit` : undefined}
      />
      <Kpi
        icon="battery"
        label="Baterai"
        value={percent === null ? null : String(Math.round(percent))}
        unit="%"
        tone={batteryTone(battery)}
        progress={percent}
        status={battery?.estimated_minutes_left != null ? `Sisa ${fmtMinutes(battery.estimated_minutes_left)}` : undefined}
      />
      <Kpi
        icon="altitude"
        label="Ketinggian"
        value={alt === null ? null : fmtNumber(alt)}
        unit="m"
        tone={alt === null ? "offline" : stale ? "warn" : "ok"}
        status={alt !== null && stale ? "Nilai terakhir" : undefined}
      />
      <div role="status" aria-label="Kondisi keseluruhan drone">
        <Kpi icon="health" label="Kondisi drone" value={assessment.headline} tone={assessment.tone} note={assessment.tone === "ok" ? undefined : assessment.summary} />
      </div>
    </section>
  );
}
