import { Link } from "react-router-dom";
import { DropButton } from "../components/drop/DropButton";
import { useDropHistory } from "../hooks/useDropHistory";
import { useDroneStore } from "../store/droneStore";
import { OverviewAlert } from "./overview/OverviewAlert";
import { BottomBand, HeroCards, HeroMap } from "./overview/widgets";
import "../styles/pages/overview.css";

/**
 * Overview. Zona atas: peta live sebagai latar, kartu pilihan dari Pengaturan melayang di atasnya.
 * Zona bawah: output motor, selalu tampil.
 * Header aplikasi (status tautan, ARMED, Stop darurat) tetap di atas halaman ini.
 */
export function DashboardPage() {
  // Dimuat sekali di sini; peta membaca titik drop dari store.
  useDropHistory(useDroneStore((s) => s.lastDrop));

  return (
    <div className="av-page ov">
      <header className="av-pagehead ov-head">
        <div className="av-pagehead__title">
          <h1 className="av-heading">Overview</h1>
        </div>
        <nav className="av-pagehead__actions ov-actions" aria-label="Kontrol cepat">
          <DropButton />
          <Link className="av-btn av-btn--secondary" to="/drop">
            Atur drop
          </Link>
          <Link className="av-btn av-btn--secondary" to="/thruster">
            Tes motor
          </Link>
        </nav>
      </header>

      <OverviewAlert />

      <section className="ov-hero" aria-label="Peta dan ringkasan drone">
        <HeroMap />
        <HeroCards />
      </section>

      <BottomBand />
    </div>
  );
}
