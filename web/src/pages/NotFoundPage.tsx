import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="av-notfound">
      <p className="av-label">404</p>
      <h1 className="av-heading">Halaman tidak ditemukan</h1>
      <p className="av-caption">Alamat ini tidak ada di dashboard. Gunakan navigasi di atas atau kembali ke Overview.</p>
      <Link className="av-btn av-btn--primary" to="/dashboard">
        Kembali ke Overview
      </Link>
    </section>
  );
}
