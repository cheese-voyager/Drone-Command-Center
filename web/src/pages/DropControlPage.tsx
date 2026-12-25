import { useState } from "react";
import { DropperTabs } from "./DropperTabs";
import { useDroneStore } from "../store/droneStore";
import { useSettingsStore } from "../store/settingsStore";
import { useDropHistory } from "../hooks/useDropHistory";
import { DropButton, type DropCommandEvent } from "../components/drop/DropButton";
import { DropConfigForm } from "../components/drop/DropConfigForm";
import { DropHistoryPanel } from "../components/drop/DropHistoryPanel";
import { LazyDroneViewer } from "../components/drone3d/LazyDroneViewer";
import { CardHead } from "../components/av/CardHead";
import { Insight } from "../components/av/Insight";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { ERROR_TEXT } from "../utils/constants";
import { fmtClock, fmtInt } from "../utils/format";
import { seedRatio } from "./overview/overviewText";
import { dropReadiness } from "../components/drop/readiness";
import { interpretDropReadiness, interpretSeed } from "../utils/interpret";
import "../styles/pages/drop.css";

const SEED_PARTS = ["seedMagazine", "rotaryChamber", "seedBalls"] as const;

function CommandStatus({ command, backendOnline }: { command: DropCommandEvent | null; backendOnline: boolean }) {
  const dummyMode = useSettingsStore((state) => state.dummyMode);
  if (command?.state === "pending") return <StatusIndicator tone="info" label="Menunggu balasan backend" />;
  if (command?.state === "ok") {
    const r = command.record;
    return <StatusIndicator tone="ok" label={`${dummyMode ? "Simulasi, tidak ada benih dilepas" : "Dikonfirmasi backend"} ${fmtClock(r.time)}: thrust ${r.thrust}%, durasi ${r.duration} s`} />;
  }
  if (command?.state === "error") return <StatusIndicator tone="danger" label={`Ditolak: ${ERROR_TEXT[command.code] ?? command.code}`} />;
  if (!backendOnline) return <StatusIndicator tone="offline" label="Backend offline. Drop tidak dapat dikirim." />;
  return <span className="av-caption">Belum ada pengiriman.</span>;
}

export function DropControlPage() {
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const error = useDroneStore((state) => state.error);
  const status = useDroneStore((state) => state.status);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const drops = useDropHistory(lastDrop);
  const [command, setCommand] = useState<DropCommandEvent | null>(null);
  const [transparent, setTransparent] = useState(true);

  const checks = dropReadiness(status);
  const readyCount = checks.filter((c) => c.ok === true).length;
  const pending = checks.length - readyCount;
  const seed = status?.seed ?? null;
  const latestDrop = drops.length > 0 ? drops[drops.length - 1] : null;

  return (
    <div className="av-page dc">
      <header className="av-pagehead">
        <div className="av-pagehead__title">
          <h1 className="av-heading">Drop benih</h1>
          <DropperTabs />
        </div>
      </header>

      <div className="dc-bench">
        <section className="av-card dc-ready" aria-labelledby="dc-ready-title">
          <CardHead id="dc-ready-title" title="Kesiapan">
            <span className="av-num dc-ready__count">
              {readyCount}/{checks.length}
            </span>
          </CardHead>
          <ol className="av-segments" aria-hidden>
            {checks.map((c) => (
              <li key={c.key} data-state={c.ok === true ? "done" : c.ok === false ? "warn" : undefined} />
            ))}
          </ol>
          <ul className="dc-checks">
            {checks.map((c) => (
              <li key={c.key}>
                <StatusIndicator tone={c.ok === true ? "ok" : c.ok === false ? "warn" : "offline"} label={c.label} />
                <span className="av-caption">{c.detail}</span>
              </li>
            ))}
          </ul>
          <Insight insight={interpretDropReadiness(status)} compact />
          <p className="av-caption">Backend tetap menolak drop jika kondisi tidak aman.</p>

          <div className="dc-last">
            <h3>Drop terakhir</h3>
            {latestDrop ? (
              <>
                <dl className="dc-pairs">
                  <div>
                    <dt>Waktu</dt>
                    <dd className="av-num">{fmtClock(latestDrop.time)}</dd>
                  </div>
                  <div>
                    <dt>Thrust</dt>
                    <dd className="av-num">{latestDrop.thrust}%</dd>
                  </div>
                  <div>
                    <dt>Durasi</dt>
                    <dd className="av-num">{latestDrop.duration} s</dd>
                  </div>
                  <div>
                    <dt>Koordinat</dt>
                    <dd className="av-num">{latestDrop.lat === null || latestDrop.lon === null ? "-" : `${latestDrop.lat.toFixed(6)}, ${latestDrop.lon.toFixed(6)}`}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="av-caption">Belum ada drop.</p>
            )}
          </div>
        </section>

        <section className="av-card dc-stage" data-state={status ? "live" : "offline"} aria-labelledby="dc-stage-title">
          <CardHead id="dc-stage-title" title="Rotary chamber" sub="Rasio sisa, bukan posisi benih">
            <div className="av-segmented" role="group" aria-label="Tampilan housing">
              <button type="button" aria-pressed={transparent} onClick={() => setTransparent(true)}>
                Transparan
              </button>
              <button type="button" aria-pressed={!transparent} onClick={() => setTransparent(false)}>
                Tertutup
              </button>
            </div>
          </CardHead>
          <div className="dc-stage__model">
            <LazyDroneViewer mode={transparent ? "chamber-transparent" : "chamber"} focusParts={[...SEED_PARTS]} seedFill={status ? seedRatio(seed) : null} />
          </div>
          <footer className="dc-stage__foot">
            <dl className="dc-seed">
              <div>
                <dt>Tersisa</dt>
                <dd className="av-num">{fmtInt(seed?.remaining)}</dd>
              </div>
              <div>
                <dt>Dimuat</dt>
                <dd className="av-num">{fmtInt(seed?.loaded)}</dd>
              </div>
              <div>
                <dt>Ditebar</dt>
                <dd className="av-num">{fmtInt(seed?.dropped)}</dd>
              </div>
            </dl>
            <Insight insight={interpretSeed(seed)} compact />
          </footer>
        </section>

        <div className="dc-control">
          <section className="av-card dc-exec" aria-labelledby="dc-exec-title">
            <CardHead id="dc-exec-title" title="Eksekusi" />
            <div className="dc-exec__status" aria-live="polite">
              <CommandStatus command={command} backendOnline={backendOnline} />
            </div>
            {error ? <p className="av-field__error">{error}</p> : null}
            {pending > 0 ? <StatusIndicator tone="warn" label={`${pending} cek kesiapan belum terpenuhi`} /> : null}
            <DropButton onCommand={setCommand} />
          </section>

          <section className="av-card dc-config" aria-labelledby="dc-config-title">
            <CardHead id="dc-config-title" title="Pengaturan drop" />
            <DropConfigForm />
          </section>
        </div>
      </div>

      <DropHistoryPanel drops={drops} />
    </div>
  );
}
