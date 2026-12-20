import type { ReactNode } from "react";
import { CardIcon, type CardIconName } from "./CardIcon";

/** Kepala kartu yang sama di semua halaman: ikon (opsional), judul, keterangan sumber, lalu status atau aksi di kanan. */
export function CardHead({ id, title, sub, icon, children }: { id: string; title: string; sub?: ReactNode; icon?: CardIconName; children?: ReactNode }) {
  return (
    <header className="av-card__head">
      {icon ? <CardIcon name={icon} size={18} /> : null}
      <div className="av-card__titles">
        <h2 id={id}>{title}</h2>
        {sub ? <p className="av-caption av-num">{sub}</p> : null}
      </div>
      {children}
    </header>
  );
}
