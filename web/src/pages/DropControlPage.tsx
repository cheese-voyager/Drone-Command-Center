import { useState } from "react";
import { Link } from "react-router-dom";
import { useLive } from "../app/live";
import { Banner, Field, Panel, Stat, Stats } from "../components/ui/kit";
import { clock, num } from "../lib/format";

export default function DropControlPage() {
  const { status, run, client, lastDrop, drops } = useLive();
  const [thrust, setThrust] = useState(70);
  const [duration, setDuration] = useState(1.5);
  const [busy, setBusy] = useState(false);

  const seed = status?.seed;
  const noSeeds = seed != null && seed.remaining < 1;
  const ready = !!client && !!status?.connected && !noSeeds;
  const last = lastDrop ?? drops[drops.length - 1] ?? null;

  async function save() {
    setBusy(true);
    await run("Simpan pengaturan", "drop-config", { thrust_percent: thrust, duration_s: duration });
    setBusy(false);
  }
  async function drop() {
    setBusy(true);
    await run("Drop benih", "drop");
    setBusy(false);
  }

  return (
    <div className="stack">
      {status && !status.connected && <Banner tone="bad">Pixhawk belum terhubung, jadi drop ditolak (posisi GPS dibutuhkan untuk mencatat titik).</Banner>}
      {noSeeds && (
        <Banner tone="bad">
          Benih tidak cukup. <Link to="/benih">Isi benih dulu</Link>.
        </Banner>
      )}

      <div className="page-grid-2">
        <Panel title="Jalankan drop" hue="seed" tag={seed ? `${seed.remaining} benih tersisa` : undefined}>
          <div className="stack">
            <p className="note" style={{ maxWidth: "58ch" }}>
              Satu tekanan menjatuhkan benih satu kali dengan pengaturan di sebelah, lalu mencatat posisi GPS saat itu. Tombol dimatikan selama menunggu balasan supaya tidak ter-klik dua kali.
            </p>
            <div className="btn-row">
              <button type="button" className="btn primary big" style={{ ["--hue" as string]: "var(--seed)" }} disabled={!ready || busy} onClick={drop}>
                {busy ? "Menunggu balasan…" : "Drop benih"}
              </button>
            </div>
            <div className="note">
              Drop terakhir: {last ? `${clock(last.time)} · thrust ${last.thrust}% · ${last.duration} dtk` : "belum ada"}
            </div>
          </div>
        </Panel>

        <Panel title="Pengaturan drop" hue="seed">
          <div className="stack">
            <Field label={`Thrust ${thrust}%`} hint="0–100%. Pada mode stepper, ini menjadi kecepatan putar (1–15 RPM)" hue="seed">
              <input type="range" min={0} max={100} value={thrust} onChange={(e) => setThrust(Number(e.target.value))} />
            </Field>
            <Field label={`Durasi ${duration} dtk`} hint="Maks 10 detik. Tidak dipakai pada mode stepper (satu putaran penuh)" hue="seed">
              <input type="range" min={0.1} max={10} step={0.1} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
            </Field>
            <div className="btn-row">
              <button type="button" className="btn" disabled={!client || busy} onClick={save}>
                Simpan pengaturan
              </button>
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Ringkasan" hue="seed">
        <Stats>
          <Stat label="Sisa benih" value={seed ? String(seed.remaining) : "—"} />
          <Stat label="Sudah di-drop" value={seed ? String(seed.dropped) : "—"} />
          <Stat label="Posisi drone" value={status?.lat != null ? `${num(status.lat, 5)}, ${num(status.lon, 5)}` : "—"} />
        </Stats>
      </Panel>
    </div>
  );
}
