import { useState } from "react";
import { Button } from "../ui/Button";
import { useToast } from "../ui/Toast";
import { useDroneStore } from "../../store/droneStore";
import { CommandError } from "../../api/droneMqtt";
import { ERROR_TEXT } from "../../utils/constants";
import type { SeedConfig } from "../../types";

/** Perintah MQTT "seed-load". Backend mengganti jumlah dimuat dan mereset hitungan ditebar. */
export function SeedLoadForm() {
  const [loaded, setLoaded] = useState("200");
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const send = useDroneStore((state) => state.send);
  const { push } = useToast();

  const save = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await send<SeedConfig>("seed-load", { loaded: Number(loaded) });
      push("Benih dimuat.", "ok");
    } catch (e) {
      const commandError = e as CommandError;
      setError(commandError.code ?? "seed_load_failed");
      push(`Gagal memuat benih: ${commandError.code ?? ""}`, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="av-form">
      <div className="av-field">
        <label className="av-field__label" htmlFor="seed-loaded">
          Jumlah benih dimuat
        </label>
        <input id="seed-loaded" className="av-input" type="number" min={0} inputMode="numeric" value={loaded} onChange={(e) => setLoaded(e.target.value)} aria-invalid={error ? true : undefined} />
        <span className="av-field__hint">Memuat ulang mengganti jumlah dimuat dan mereset hitungan ditebar.</span>
      </div>
      {error ? <p className="av-field__error">{ERROR_TEXT[error] ?? error}</p> : null}
      <Button variant="primary" onClick={() => void save()} loading={busy}>
        Muat benih
      </Button>
    </div>
  );
}
