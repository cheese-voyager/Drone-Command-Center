import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDroneStore } from "../store/droneStore";
import { useDropHistory } from "../hooks/useDropHistory";
import { DropButton, type DropCommandEvent } from "../components/drop/DropButton";
import { DropConfigForm } from "../components/drop/DropConfigForm";
import { DropHistoryPanel } from "../components/drop/DropHistoryPanel";
import { DetailLink } from "../components/detail/DetailLink";
import { LazyDroneViewer } from "../components/drone3d/LazyDroneViewer";
import { StatusIndicator } from "../components/av/StatusIndicator";
import { ERROR_TEXT } from "../utils/constants";
import { fmtClock, fmtInt } from "../utils/format";
import { seedRatio } from "./overview/overviewText";
import { dropReadiness } from "./drop/readiness";
import "../styles/pages/drop.css";

const SEED_PARTS = ["seedMagazine", "rotaryChamber", "seedBalls"] as const;

function CommandStatus({ command, backendOnline }: { command: DropCommandEvent | null; backendOnline: boolean }) {
  if (command?.state === "pending") return <StatusIndicator tone="info" label="Menunggu balasan backend" />;
  if (command?.state === "ok") {
    const r = command.record;
    return <StatusIndicator tone="ok" label={`Dikonfirmasi backend ${fmtClock(r.time)}: thrust ${r.thrust}%, durasi ${r.duration} s`} />;
  }
  if (command?.state === "error") return <StatusIndicator tone="danger" label={`Ditolak: ${ERROR_TEXT[command.code] ?? command.code}`} />;
  if (!backendOnline) return <StatusIndicator tone="offline" label="Backend offline. Drop tidak dapat dikirim." />;
  return <span className="av-caption">Belum ada perintah drop di sesi ini.</span>;
}

export function DropControlPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") === "riwayat" ? "riwayat" : "kontrol";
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

  const setTab = (next: "kontrol" | "riwayat") => {
    const params = new URLSearchParams(searchParams);
    if (next === "riwayat") {
      params.set("tab", "riwayat");
    } else {
      params.delete("tab");
    }
    setSearchParams(params, { replace: true });
  };

  return (
    <div className="dc">
      <header className="dc-head">
        <div className="dc-head__title">
          <p className="av-label">Misi · payload</p>
          <h1 className="av-heading">Drop benih</h1>
        </div>
        <div className="av-segmented" role="tablist" aria-label="Drop benih">
          <button type="button" role="tab" aria-selected={tab === "kontrol"} onClick={() => setTab("kontrol")}>
            Kontrol
          </button>
          <button type="button" role="tab" aria-selected={tab === "riwayat"} onClick={() => setTab("riwayat")}>
            Riwayat
          </button>
        </div>
        <DetailLink to="/detail/drop" label="Buka detail drop benih" />
      </header>

      {tab === "riwayat" ? (
        <DropHistoryPanel drops={drops} />
      ) : (
        <div className="dc-bench">
          <section className="dc-ready" aria-labelledby="dc-ready-title">
            <header className="dc-colhead">
              <h2 id="dc-ready-title" className="av-label">
                Kesiapan
              </h2>
              <span className="av-num dc-ready__count">
                {readyCount}/{checks.length}
              </span>
            </header>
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
            <p className="av-caption">Ringkasan dari telemetri. Backend tetap menolak drop jika kondisinya tidak aman.</p>

            <div className="dc-last">
              <h2 className="av-label">Drop terakhir</h2>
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
                  <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={() => setTab("riwayat")}>
                    Lihat {drops.length} drop di riwayat
                  </button>
                </>
              ) : (
                <p className="av-caption">Belum ada drop. Drop pertama yang dikonfirmasi backend muncul di sini.</p>
              )}
            </div>
          </section>

          <section className="dc-stage" data-state={status ? "live" : "offline"} aria-labelledby="dc-stage-title">
            <header className="dc-stage__head">
              <h2 id="dc-stage-title" className="av-label">
                Rotary chamber
              </h2>
              <div className="av-segmented" role="group" aria-label="Tampilan housing">
                <button type="button" aria-pressed={transparent} onClick={() => setTransparent(true)}>
                  Transparan
                </button>
                <button type="button" aria-pressed={!transparent} onClick={() => setTransparent(false)}>
                  Tertutup
                </button>
              </div>
            </header>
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
              <p className="av-caption">
                Bola pada model adalah ilustrasi rasio sisa, bukan posisi benih: perangkat tidak memiliki sensor posisi benih.
              </p>
            </footer>
          </section>

          <section className="dc-control" aria-labelledby="dc-config-title">
            <h2 id="dc-config-title" className="av-label">
              Pengaturan drop
            </h2>
            <DropConfigForm />

            <div className="dc-exec" aria-labelledby="dc-exec-title">
              <h2 id="dc-exec-title" className="av-label">
                Eksekusi
              </h2>
              <div className="dc-exec__status" aria-live="polite">
                <CommandStatus command={command} backendOnline={backendOnline} />
              </div>
              {error ? <p className="av-field__error">{error}</p> : null}
              {pending > 0 ? <StatusIndicator tone="warn" label={`${pending} cek kesiapan belum terpenuhi`} /> : null}
              <DropButton onCommand={setCommand} />
              <p className="av-caption">Dialog konfirmasi selalu muncul. Hasil akhir ditentukan backend.</p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
