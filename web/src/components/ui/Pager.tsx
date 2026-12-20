import { useState, type ReactNode } from "react";

/** Potongan baris untuk satu halaman tabel beserta kontrolnya; kontrol kosong bila semua baris muat. */
export function usePager<T>(rows: T[], size: number, noun: string): { rows: T[]; pager: ReactNode } {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  // Data bisa menyusut (riwayat dihapus, mode berganti) saat halaman terakhir terbuka.
  const current = Math.min(page, pages - 1);
  const from = current * size;
  const pager =
    pages > 1 ? (
      <div className="av-pager" role="group" aria-label={`Halaman ${noun}`}>
        <button type="button" className="av-btn av-btn--secondary av-btn--sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
          Sebelumnya
        </button>
        <span className="av-caption av-num" aria-live="polite">
          {from + 1}-{Math.min(rows.length, from + size)} dari {rows.length}
        </span>
        <button type="button" className="av-btn av-btn--secondary av-btn--sm" disabled={current === pages - 1} onClick={() => setPage(current + 1)}>
          Berikutnya
        </button>
      </div>
    ) : null;
  return { rows: rows.slice(from, from + size), pager };
}
