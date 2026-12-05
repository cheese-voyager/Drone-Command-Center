import { Link } from "react-router-dom";
import { useLive } from "../app/live";
import { Panel, Stat, Stats } from "../components/ui/kit";
import { clock, num } from "../lib/format";

export default function DropHistoryPage() {
  const { drops } = useLive();
  const sorted = [...drops].sort((a, b) => b.time - a.time);
  const withPos = drops.filter((d) => d.lat != null && d.lon != null).length;
  const avgThrust = drops.length ? drops.reduce((a, d) => a + d.thrust, 0) / drops.length : null;

  return (
    <div className="stack">
      <Panel title="Ringkasan" hue="seed">
        <Stats>
          <Stat label="Total drop tercatat" value={String(drops.length)} />
          <Stat label="Punya titik GPS" value={String(withPos)} />
          <Stat label="Rata-rata thrust" value={num(avgThrust, 0)} unit="%" />
        </Stats>
        <p className="note" style={{ marginTop: 12 }}>
          Riwayat disimpan di backend (<code>drops.json</code>) dan tidak hilang saat backend dihidupkan ulang. Lihat sebarannya di{" "}
          <Link to="/peta">peta</Link>.
        </p>
      </Panel>

      <Panel title="Semua drop" hue="seed" tag="Terbaru di atas">
        {sorted.length === 0 ? (
          <p className="note">Belum ada drop. Titik akan muncul di sini begitu drop pertama dijalankan.</p>
        ) : (
          <div className="table-wrap" style={{ maxHeight: 520 }}>
            <table className="t">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th className="num">Lintang</th>
                  <th className="num">Bujur</th>
                  <th className="num">Thrust</th>
                  <th className="num">Durasi</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((d) => (
                  <tr key={d.time}>
                    <td>{clock(d.time)}</td>
                    <td className="num">{num(d.lat, 6)}</td>
                    <td className="num">{num(d.lon, 6)}</td>
                    <td className="num">{d.thrust}%</td>
                    <td className="num">{d.duration} dtk</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
