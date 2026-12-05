import { useState } from "react";
import { useLive } from "../app/live";
import { LineChart } from "../components/charts/LineChart";
import { Banner, Meter, NumberField, Panel, Stat, Stats } from "../components/ui/kit";
import { num } from "../lib/format";

function minutesText(m: number | null | undefined) {
  if (m == null) return "—";
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} j ${Math.round(m % 60)} mnt` : `${Math.round(m)} mnt`;
}

export default function BatteryPage() {
  const { status, history, run, client } = useLive();
  const b = status?.battery;
  const [capacity, setCapacity] = useState(b?.capacity_mah ?? 10000);
  const [cells, setCells] = useState(6);
  const [minSafe, setMinSafe] = useState(25);
  const [fresh, setFresh] = useState(false);
  const [busy, setBusy] = useState(false);

  const pct = b?.remaining_percent ?? null;
  const tone = b == null ? "var(--ink-3)" : b.low ? "var(--bad)" : pct! < 50 ? "var(--warn)" : "var(--ok)";
  const perCell = status?.voltage != null && cells > 0 ? status.voltage / cells : null;
  const times = history.map((h) => h.t);

  async function save() {
    setBusy(true);
    await run("Baterai baru", "battery", { capacity_mah: capacity, cells, min_safe_percent: minSafe });
    setFresh(false);
    setBusy(false);
  }

  return (
    <div className="stack">
      {b?.low && (
        <Banner tone="bad">
          <b>Baterai di bawah batas aman.</b> Sisa {Math.round(b.remaining_percent)}%. Pendaratkan drone sekarang.
        </Banner>
      )}
      {status && status.voltage == null && (
        <Banner tone="info">
          Pixhawk belum mengirim tegangan dan arus. Cek power module dan parameter <code>BATT_MONITOR</code>. Hitungan sisa baterai bergantung pada arus ini.
        </Banner>
      )}

      <div className="grid cols-3" style={{ gridTemplateColumns: "minmax(0,1.1fr) minmax(0,1fr) minmax(0,1fr)" }}>
        <Panel title="Sisa daya" hue="battery" tag={b?.low ? "Rendah" : undefined}>
          <div className="hero-num" style={{ color: tone }}>
            {pct == null ? "—" : Math.round(pct)}
            {pct != null && <small>%</small>}
          </div>
          <div style={{ margin: "16px 0 10px" }}>
            <Meter value={pct} hue={tone} mark={minSafe} />
          </div>
          <p className="note">Garis tegak menandai batas aman {minSafe}%</p>
        </Panel>

        <Panel title="Pemakaian" hue="battery">
          <Stats>
            <Stat label="Terpakai" value={num(b?.used_mah, 0)} unit="mAh" />
            <Stat label="Tersisa" value={num(b?.remaining_mah, 0)} unit="mAh" />
            <Stat label="Kapasitas" value={num(b?.capacity_mah, 0)} unit="mAh" />
          </Stats>
        </Panel>

        <Panel title="Waktu terbang" hue="battery">
          <Stats>
            <Stat label="Estimasi sisa" value={minutesText(b?.estimated_minutes_left)} />
            <Stat label="Arus rata-rata" value={num(b?.avg_current, 1)} unit="A" />
          </Stats>
          {b && b.estimated_minutes_left == null && (
            <p className="note" style={{ marginTop: 10 }}>Estimasi muncul setelah arus rata-rata di atas 0,5 A.</p>
          )}
        </Panel>
      </div>

      <div className="grid cols-2">
        <Panel title="Tegangan" hue="battery" tag={num(status?.voltage, 2, "V")}>
          <LineChart times={times} digits={2} series={[{ name: "Tegangan", color: "#e39a1b", unit: "V", values: history.map((h) => h.volt) }]} />
          <div style={{ marginTop: 14 }}>
            <Stat label={`Per cell (perkiraan, ${cells}S)`} value={num(perCell, 2)} unit="V" />
          </div>
        </Panel>
        <Panel title="Arus" hue="battery" tag={num(status?.current, 1, "A")}>
          <LineChart times={times} series={[{ name: "Arus", color: "#c4570f", unit: "A", values: history.map((h) => h.amp) }]} />
        </Panel>
        <Panel title="Persentase" hue="battery" className="span-2">
          <LineChart
            times={times}
            min={0}
            max={100}
            digits={0}
            band={{ value: minSafe, label: `batas aman ${minSafe}%` }}
            series={[{ name: "Sisa", color: "#3aa05a", unit: "%", values: history.map((h) => h.pct) }]}
          />
        </Panel>
      </div>

      <Panel title="Ganti baterai" hue="battery">
        <div className="stack">
          <p className="note" style={{ maxWidth: "70ch" }}>
            Isi ini setiap memasang baterai baru. Menyimpan akan mengulang hitungan mAh terpakai dari nol, jadi lakukan saat baterai penuh.
          </p>
          <div className="form-row">
            <NumberField label="Kapasitas (mAh)" value={capacity} onChange={setCapacity} min={1} step={100} />
            <NumberField label="Jumlah cell (S)" value={cells} onChange={setCells} min={1} max={14} />
            <NumberField label="Batas aman (%)" value={minSafe} onChange={setMinSafe} min={0} max={100} />
          </div>
          <label className="check">
            <input type="checkbox" checked={fresh} onChange={(e) => setFresh(e.target.checked)} />
            Baterai baru sudah terpasang dan terisi penuh
          </label>
          <div className="btn-row">
            <button
              type="button"
              className="btn primary"
              style={{ ["--hue" as string]: "var(--battery)" }}
              disabled={!client || busy || !fresh || !(capacity > 0) || !(cells >= 1) || !(minSafe >= 0)}
              onClick={save}
            >
              Simpan dan reset hitungan
            </button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
