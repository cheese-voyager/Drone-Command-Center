import { useSettingsStore } from "../../store/settingsStore";
import { StatusIndicator } from "../av/StatusIndicator";

/** Penanda tetap di semua halaman selama mode simulasi aktif, termasuk peringatan bahwa Stop darurat tidak nyata. */
export function SimulationBanner() {
  const dummyMode = useSettingsStore((s) => s.dummyMode);
  const setDummyMode = useSettingsStore((s) => s.setDummyMode);
  if (!dummyMode) return null;
  return (
    <div className="av-simbar" role="status">
      <StatusIndicator tone="warn" label="Mode simulasi" />
      <span>Data drone dan kamera buatan. Perintah, termasuk Stop darurat, tidak dikirim ke drone.</span>
      <button type="button" className="av-btn av-btn--secondary av-btn--sm" onClick={() => setDummyMode(false)}>
        Kembali ke drone nyata
      </button>
    </div>
  );
}
