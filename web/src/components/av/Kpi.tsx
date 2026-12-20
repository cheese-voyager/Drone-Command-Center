import type { ReactNode } from "react";
import { CardIcon, type CardIconName } from "./CardIcon";
import { Meter } from "./Meter";
import { StatusIndicator, type Tone } from "./StatusIndicator";

export interface KpiProps {
  icon: CardIconName;
  label: string;
  /** null = belum ada data: tampil `empty`, bukan nol. */
  value: string | null;
  unit?: string;
  empty?: string;
  tone?: Tone;
  /** Baris status di bawah angka: titik berwarna dan artinya. */
  status?: string;
  note?: ReactNode;
  /** 0 sampai 100: bar di bawah angka. Hanya untuk nilai yang punya batas atas. */
  progress?: number | null;
}

/** Kartu angka utama. Empat kartu sebaris memakai .av-kpis sehingga lebar dan tingginya sama. */
export function Kpi({ icon, label, value, unit, empty = "Belum ada data", tone, status, note, progress }: KpiProps) {
  return (
    <div className="av-card av-kpi" data-tone={tone} data-empty={value === null || undefined}>
      <span className="av-kpi__icon">
        <CardIcon name={icon} />
      </span>
      <div className="av-kpi__main">
        <span className="av-kpi__label">{label}</span>
        <p className="av-kpi__value av-num">
          {value ?? empty}
          {value !== null && unit ? <span className="av-kpi__unit">{unit}</span> : null}
        </p>
        {status ? <StatusIndicator tone={tone ?? "info"} label={status} /> : null}
        {note ? <span className="av-caption">{note}</span> : null}
      </div>
      {progress !== undefined ? <Meter value={progress} tone={tone} /> : null}
    </div>
  );
}
