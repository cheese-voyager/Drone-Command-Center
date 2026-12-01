import { useSearchParams } from "react-router-dom";
import { useDroneStore } from "../store/droneStore";
import { useDropHistory } from "../hooks/useDropHistory";
import { Card } from "../components/ui/Card";
import { DropButton } from "../components/drop/DropButton";
import { DropConfigForm } from "../components/drop/DropConfigForm";
import { DropHistoryPanel } from "../components/drop/DropHistoryPanel";
import { SeedCounter } from "../components/seed/SeedCounter";
import { LiveDroneStrip } from "../components/telemetry/LiveDroneStrip";
import { PageHeader } from "../components/layout/PageHeader";

interface Check {
  label: string;
  detail: string;
  ok: boolean;
}

export function DropControlPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") === "riwayat" ? "riwayat" : "kontrol";
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const error = useDroneStore((state) => state.error);
  const status = useDroneStore((state) => state.status);
  const lastDrop = useDroneStore((state) => state.lastDrop);
  const drops = useDropHistory(lastDrop);

  const remaining = status?.seed?.remaining ?? null;
  const battery = status?.battery;
  const checks: Check[] = [
    { label: "Pixhawk terhubung", detail: status?.connected ? "Data MAVLink masuk" : "Belum ada data MAVLink", ok: status?.connected ?? false },
    { label: "GPS 3D fix", detail: status?.satellites != null ? `${Math.round(status.satellites)} satelit` : "Belum ada data GPS", ok: (status?.gps_fix ?? 0) >= 3 },
    { label: "Benih tersedia", detail: remaining !== null ? `${remaining} tersisa` : "Belum ada data benih", ok: (remaining ?? 0) > 0 },
    { label: "Baterai di atas batas aman", detail: battery ? `${battery.remaining_percent.toFixed(0)}% tersisa` : "Belum ada data baterai", ok: battery ? !battery.low : false },
  ];
  const readyCount = checks.filter((c) => c.ok).length;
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
    <div className="page-fit">
      {tab === "kontrol" && error ? <div className="banner banner-error">{error}</div> : null}
      {tab === "kontrol" && !backendOnline ? <div className="banner banner-warning">Backend offline. Drop tidak dapat dikirim.</div> : null}
      <PageHeader
        className="feature-page-head"
        eyebrow="Operasi payload"
        title="Drop benih"
        description={
          tab === "kontrol"
            ? "Atur thrust dan durasi, periksa kesiapan sistem, lalu jalankan drop dengan konfirmasi. Status akhir tetap ditentukan oleh backend."
            : "Tinjau ringkasan, sebaran titik, dan seluruh catatan drop yang tersimpan di browser."
        }
        detail={{ label: "Detail drop benih", to: "/detail/drop" }}
        meta={
          <div className="page-stats" aria-label="Ringkasan drop">
            <span>
              Kesiapan <b>{`${readyCount} / ${checks.length}`}</b>
            </span>
            <span>
              Titik drop <b>{drops.length}</b>
            </span>
            <span>
              Benih sisa <b>{remaining ?? "-"}</b>
            </span>
            <span>
              Drop terakhir{" "}
              <b>{latestDrop ? new Date(latestDrop.time * 1000).toLocaleTimeString("id-ID", { hour12: false }) : "-"}</b>
            </span>
          </div>
        }
        source="GET /drops · MQTT status · MQTT drop_event"
        legend={[
          { label: "Siap", tone: "ok" },
          { label: "Perlu cek", tone: "warn" },
          { label: "Titik drop", tone: "drop" },
        ]}
        actions={
          <div className="flex gap-2" role="tablist" aria-label="Drop benih">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "kontrol"}
              className={`btn btn-sm ${tab === "kontrol" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setTab("kontrol")}
            >
              Kontrol
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "riwayat"}
              className={`btn btn-sm ${tab === "riwayat" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setTab("riwayat")}
            >
              Riwayat
            </button>
          </div>
        }
      />

      <LiveDroneStrip />

      {tab === "kontrol" ? (
        <div className="fit-2col fit-drop-grid">
          <div className="fit-col">
            <DropConfigForm />
            <Card title="Kesiapan" meta={`${readyCount} / ${checks.length} siap`} className="fit-card">
              {checks.map((c) => (
                <div key={c.label} className="check-row">
                  <span className={`mark ${c.ok ? "ok" : "warn"}`} aria-hidden>
                    {c.ok ? "✓" : "!"}
                  </span>
                  <div className="grow">
                    {c.label}
                    <small>{c.detail}</small>
                  </div>
                  <span className={`badge ${c.ok ? "badge-ok" : "badge-warn"}`}>{c.ok ? "OK" : "Cek"}</span>
                </div>
              ))}
              <p className="hint" style={{ marginTop: "var(--space-3)" }}>
                Pemeriksaan di browser: koneksi Pixhawk, GPS 3D, baterai, dan stok benih. Backend saat ini memvalidasi koneksi drone, stok benih, dan ketersediaan aktuator; pemeriksaan GPS/baterai ini merupakan pengunci UI. Tetap ikuti prosedur keselamatan pilot.
              </p>
            </Card>
          </div>
          <div className="fit-col">
            <SeedCounter />
            <Card title="Eksekusi drop">
              <div className="flex between center gap-3">
                <DropButton />
                <span className="hint">{remaining === null ? "Benih belum terbaca" : `${remaining} benih tersisa`}</span>
              </div>
            </Card>
            <Card title="Drop terakhir" meta={latestDrop ? `${drops.length} total` : undefined} className="fit-card grow">
              {latestDrop ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)", minHeight: "100%" }}>
                  <dl className="kv">
                    <dt>Waktu</dt>
                    <dd>{new Date(latestDrop.time * 1000).toLocaleTimeString("id-ID", { hour12: false })}</dd>
                    <dt>Thrust</dt>
                    <dd>{latestDrop.thrust}%</dd>
                    <dt>Durasi</dt>
                    <dd>{latestDrop.duration} s</dd>
                    <dt>Koordinat</dt>
                    <dd>
                      {latestDrop.lat === null || latestDrop.lon === null
                        ? "-"
                        : `${latestDrop.lat.toFixed(6)}, ${latestDrop.lon.toFixed(6)}`}
                    </dd>
                  </dl>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: "auto", alignSelf: "flex-start" }}
                    onClick={() => setTab("riwayat")}
                  >
                    Lihat riwayat lengkap
                  </button>
                </div>
              ) : (
                <div className="empty">Belum ada drop. Drop pertama akan muncul di sini.</div>
              )}
            </Card>
          </div>
        </div>
      ) : (
        <DropHistoryPanel drops={drops} />
      )}
    </div>
  );
}
