import { useState } from "react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { useToast } from "../ui/Toast";
import { useDroneStore } from "../../store/droneStore";
import { CommandError } from "../../api/droneMqtt";
import { ERROR_TEXT } from "../../utils/constants";
import type { BatteryConfig } from "../../types";

/** Perintah MQTT "battery": menyimpan data paket baru dan mereset hitungan mAh terpakai. */
export function BatteryForm() {
  const [capacityMah, setCapacityMah] = useState("10000");
  const [cells, setCells] = useState("6");
  const [minSafePercent, setMinSafePercent] = useState("25");
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const send = useDroneStore((state) => state.send);
  const { push } = useToast();

  const save = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await send<BatteryConfig>("battery", {
        capacity_mah: Number(capacityMah),
        cells: Number(cells),
        min_safe_percent: Number(minSafePercent),
      });
      push("Baterai disimpan. Hitungan mAh terpakai di-reset.", "ok");
    } catch (e) {
      const commandError = e as CommandError;
      setError(commandError.code ?? "battery_save_failed");
      push(`Gagal menyimpan baterai: ${commandError.code ?? ""}`, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="av-form">
      <Input label="Kapasitas (mAh)" type="number" inputMode="numeric" value={capacityMah} onChange={(e) => setCapacityMah(e.target.value)} id="bat-capacity" />
      <div className="av-form__row">
        <Input label="Jumlah cell (S)" type="number" inputMode="numeric" value={cells} onChange={(e) => setCells(e.target.value)} id="bat-cells" />
        <Input label="Batas sisa aman (%)" type="number" inputMode="numeric" value={minSafePercent} onChange={(e) => setMinSafePercent(e.target.value)} id="bat-minsafe" />
      </div>
      {error ? <p className="av-field__error">{ERROR_TEXT[error] ?? error}</p> : null}
      <Button variant="primary" onClick={() => void save()} loading={busy}>
        Simpan dan reset hitungan
      </Button>
      <p className="av-caption">Menyimpan paket baru mereset mAh terpakai ke nol. Lakukan setiap mengganti baterai.</p>
    </div>
  );
}
