import { Link } from "react-router-dom";

/** Satu tombol "Detail" yang seragam di header kartu: membuka halaman detail layar penuh. */
export function DetailLink({ to, label = "Buka detail" }: { to: string; label?: string }) {
  return (
    <Link className="av-btn av-btn--ghost av-btn--sm av-detaillink" to={to} aria-label={label} title={label}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
      </svg>
      <span className="detail-label">Detail</span>
    </Link>
  );
}
