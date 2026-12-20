import { useState } from "react";
import { Link } from "react-router-dom";
import { DropButton } from "../components/drop/DropButton";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { useToast } from "../components/ui/Toast";
import { useDropHistory } from "../hooks/useDropHistory";
import { useDroneStore } from "../store/droneStore";
import { useOverviewWidgets } from "../store/overviewWidgetsStore";
import { OverviewAlert, StatusStrip } from "./overview/StatusStrip";
import { WidgetGrid } from "./overview/WidgetGrid";
import "../styles/pages/overview.css";

/**
 * Overview: dashboard widget. Header aplikasi (status tautan, ARMED, Stop darurat) tetap di atas;
 * halaman ini hanya membawa judul, aksi cepat, empat kartu KPI, dan grid widget. Peta dan drone 3D adalah
 * widget seperti yang lain: bisa dipindah, diubah ukuran, dan disembunyikan. Data kosong ditangani di
 * dalam widget masing-masing.
 */
export function DashboardPage() {
  // Dimuat sekali di sini; widget peta, benih, dan drop membaca hasilnya dari store.
  useDropHistory(useDroneStore((s) => s.lastDrop));
  const customizable = useOverviewWidgets((s) => s.customizable);
  const resetLayout = useOverviewWidgets((s) => s.reset);
  const [editingRequested, setEditing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const { push } = useToast();
  // Fitur dimatikan dari Pengaturan saat sedang mengatur: keluar dari mode atur.
  const editing = editingRequested && customizable;

  return (
    <div
      className="av-page ov"
      data-editing={editing || undefined}
      onKeyDown={(event) => {
        // Event dari dialog portal ikut menggelembung lewat React; hanya Escape dari dalam halaman yang dihitung.
        if (editing && event.key === "Escape" && event.currentTarget.contains(event.target as Node)) setEditing(false);
      }}
    >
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
          {customizable && !editing ? (
            <button type="button" className="av-btn av-btn--ghost" onClick={() => setEditing(true)}>
              Atur widget
            </button>
          ) : null}
        </nav>
      </header>

      <OverviewAlert />

      {editing ? (
        // Menempel di atas area gulir supaya Selesai selalu terjangkau selama menyusun.
        <div className="ov-editbar" role="region" aria-label="Atur widget">
          <p>
            <strong>Atur widget</strong>
            <span className="av-caption"> Seret atau tekan panah untuk memindah.</span>
          </p>
          <button type="button" className="av-btn av-btn--ghost av-btn--sm" onClick={() => setConfirmReset(true)}>
            Reset default
          </button>
          <button type="button" className="av-btn av-btn--primary av-btn--sm" onClick={() => setEditing(false)}>
            Selesai
          </button>
        </div>
      ) : null}

      <StatusStrip />
      <WidgetGrid editing={editing} />

      <ConfirmDialog
        open={confirmReset}
        title="Kembalikan susunan default?"
        message="Urutan, ukuran, dan widget yang disembunyikan kembali ke susunan awal. Data telemetri tidak terpengaruh."
        confirmLabel="Reset susunan"
        danger={false}
        onConfirm={() => {
          resetLayout();
          setConfirmReset(false);
          push("Susunan widget kembali ke default.", "info");
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
