import { useState } from "react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { useToast } from "../ui/Toast";
import { useDroneStore } from "../../store/droneStore";
import { CommandError } from "../../api/droneMqtt";
import type { BatteryConfig } from "../../types";

export function BatteryForm() {
  const [capacityMah, setCapacityMah] = useState("10000");
  const [cells, setCells] = useState("6");
  const [minSafePercent, setMinSafePercent] = useState("25");
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const send = useDroneStore((state) => state.send);
  const mqttConnected = useDroneStore((state) => state.mqttConnected);
  const { push } = useToast();
  const capacityValue = Number(capacityMah);
  const cellsValue = Number(cells);
  const safeValue = Number(minSafePercent);
  const valid = Number.isInteger(capacityValue) && capacityValue > 0
    && Number.isInteger(cellsValue) && cellsValue >= 1 && cellsValue <= 14
    && Number.isInteger(safeValue) && safeValue >= 0 && safeValue <= 100;

  const save = async () => {
    if (!valid || !mqttConnected) return;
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
    <div className="card card-pad">
      <div className="section-title">Ganti Baterai</div>
      <Input
        label="Kapasitas (mAh)"
        type="number"
        value={capacityMah}
        onChange={(e) => setCapacityMah(e.target.value)}
      />
      <Input
        label="Jumlah cell (S)"
        type="number"
        value={cells}
        onChange={(e) => setCells(e.target.value)}
      />
      <Input
        label="Batas sisa aman (%)"
        type="number"
        value={minSafePercent}
        onChange={(e) => setMinSafePercent(e.target.value)}
      />
      {!valid ? <span className="field-error">Kapasitas harus bilangan bulat positif, cell 1–14, dan batas aman 0–100%.</span> : null}
      {!mqttConnected ? <p className="hint">Hubungkan MQTT sebelum mengirim konfigurasi baterai.</p> : null}
      {error ? <span className="field-error" style={{ marginBottom: "var(--space-3)" }}>{error}</span> : null}
      <Button variant="primary" onClick={() => void save()} loading={busy} disabled={!valid || !mqttConnected}>
        Simpan baterai
      </Button>
    </div>
  );
}
