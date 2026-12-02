import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDroneStore } from "../../store/droneStore";
import { StatusIndicator } from "../av/StatusIndicator";
import { ShellIcon } from "./shellIcons";
import { armState, linkRows, summarizeLinks, type LinkSnapshot } from "./linkHealth";

export function useLinkSnapshot(): LinkSnapshot {
  const error = useDroneStore((s) => s.error);
  const connecting = useDroneStore((s) => s.connecting);
  const client = useDroneStore((s) => s.client !== null);
  const backendOnline = useDroneStore((s) => s.backendOnline);
  const hasStatus = useDroneStore((s) => s.status !== null);
  const pixhawk = useDroneStore((s) => s.status?.connected ?? false);
  const armed = useDroneStore((s) => s.status?.armed ?? false);
  const stale = useDroneStore((s) => s.stale);
  const lastStatusAt = useDroneStore((s) => s.lastStatusAt);
  return { error, connecting, client, backendOnline, hasStatus, pixhawk, armed, stale, lastStatusAt };
}

export function ArmChip() {
  const snapshot = useLinkSnapshot();
  const arm = armState(snapshot);
  return (
    <span className="av-chip" data-tone={arm.tone} aria-live="polite">
      <StatusIndicator tone={arm.tone} label={arm.label} />
    </span>
  );
}

/**
 * Ringkasan tautan di header (progressive disclosure): satu status gabungan,
 * rincian MQTT, backend, Pixhawk, dan kesegaran telemetri dibuka lewat tombol.
 */
export function LinkStatus() {
  const snapshot = useLinkSnapshot();
  const summary = summarizeLinks(snapshot);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const error = useDroneStore((s) => s.error);

  useEffect(() => {
    if (!open) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div className="av-linkstatus" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="av-linkstatus__button"
        data-tone={summary.tone}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="av-sr-only">Status tautan: </span>
        <StatusIndicator tone={summary.tone} label={summary.label} />
        <ShellIcon name="caret" size={16} />
      </button>
      <div id={panelId} className="av-linkstatus__panel av-surface av-surface--raised" hidden={!open}>
        <dl className="av-linkstatus__rows">
          {linkRows(snapshot, now).map((row) => (
            <div key={row.key} className="av-linkstatus__row">
              <dt className="av-caption">{row.label}</dt>
              <dd>
                <StatusIndicator tone={row.tone} label={row.value} />
              </dd>
            </div>
          ))}
        </dl>
        {error ? <p className="av-field__error">{error}</p> : null}
        <Link className="av-btn av-btn--secondary av-btn--sm" to="/detail/status" onClick={() => setOpen(false)}>
          Buka status lengkap
        </Link>
      </div>
    </div>
  );
}
