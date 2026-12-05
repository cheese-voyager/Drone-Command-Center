import { useState } from "react";
import { useLive } from "../app/live";
import type { DemoClient } from "../api/demo";
import { Banner, Field, Panel, Stat, Stats } from "../components/ui/kit";

interface MavDebug {
  connection?: string;
  connected?: boolean;
  has_link?: boolean;
  messages?: unknown;
}

export default function SettingsPage() {
  const { conn, setConn, client, status, backendOnline, stale, error, connecting } = useLive();
  const [draft, setDraft] = useState(conn);
  const [diag, setDiag] = useState<MavDebug | null>(null);
  const [diagErr, setDiagErr] = useState<string | null>(null);
  const [armed, setArmed] = useState<boolean | null>(null);
  const info = client?.info;
  const demoClient = conn.demo ? (client as DemoClient | null) : null;
  const changed = JSON.stringify(draft) !== JSON.stringify(conn);

  async function loadDiag() {
    setDiagErr(null);
    try {
      const r = await fetch(`${conn.apiUrl.replace(/\/$/, "")}/debug/mavlink`);
      if (!r.ok) throw new Error(`Backend menjawab ${r.status}`);
      setDiag(await r.json());
    } catch (e) {
      setDiag(null);
      setDiagErr((e as Error).message);
    }
  }

  return (
    <div className="stack">
      <div className="page-grid-2">
        <Panel title="Koneksi ke backend" hue="system">
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              setConn(draft);
            }}
          >
            <Field label="Alamat backend" hint="Contoh: http://192.168.4.1:8000 (Raspberry Pi) atau http://localhost:8000">
              <input value={draft.apiUrl} onChange={(e) => setDraft({ ...draft, apiUrl: e.target.value })} spellCheck={false} />
            </Field>
            <div className="form-row">
              <Field label="Username MQTT" hint="Kosongkan di mode laptop">
                <input value={draft.username} onChange={(e) => setDraft({ ...draft, username: e.target.value })} autoComplete="off" />
              </Field>
              <Field label="Password MQTT">
                <input type="password" value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} autoComplete="off" />
              </Field>
            </div>
            <label className="check">
              <input type="checkbox" checked={draft.demo} onChange={(e) => setDraft({ ...draft, demo: e.target.checked })} />
              Mode demo (data tiruan, tanpa drone)
            </label>
            <div className="btn-row">
              <button type="submit" className="btn primary" disabled={!changed}>
                Terapkan dan sambung ulang
              </button>
              {!changed && <span className="note">Tidak ada perubahan</span>}
            </div>
            <p className="note">Password disimpan di browser ini dan terbaca oleh siapa pun yang memakai browser yang sama. Pakai dashboard hanya di jaringan drone.</p>
          </form>
        </Panel>

        <Panel title="Status sambungan" hue="system">
          <Stats>
            <Stat label="Dashboard ke backend" value={connecting ? "Menyambung" : error ? "Gagal" : client ? "Tersambung" : "Putus"} />
            <Stat label="Backend" value={backendOnline ? (stale ? "Data basi" : "Online") : "Offline"} />
            <Stat label="Pixhawk" value={status ? (status.connected ? "Terhubung" : "Tidak terhubung") : "—"} />
          </Stats>
          {error && (
            <div style={{ marginTop: 14 }}>
              <Banner tone="bad">
                {error}. Cek alamat backend, pastikan broker Mosquitto jalan (port WebSocket 9001), dan halaman tidak dibuka lewat https.
              </Banner>
            </div>
          )}
          {demoClient && (
            <div style={{ marginTop: 14 }} className="btn-row">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  demoClient.demo.toggleArm();
                  setArmed(demoClient.demo.isArmed());
                }}
              >
                Demo: {(armed ?? demoClient.demo.isArmed()) ? "Disarm drone" : "Arm drone"}
              </button>
              <span className="note">Untuk mencoba tes motor (hanya boleh saat disarm)</span>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Broker MQTT" hue="system" tag={info ? (info.connected ? "Backend tersambung ke broker" : "Backend belum tersambung ke broker") : undefined}>
        {!info ? (
          <p className="note">Informasi broker muncul setelah dashboard tersambung ke backend.</p>
        ) : (
          <div className="stack">
            <Stats>
              <Stat label="Host broker" value={info.host} />
              <Stat label="Port MQTT" value={String(info.port)} />
              <Stat label="Port WebSocket" value={String(info.ws_port)} />
              <Stat label="Perintah dari MQTT" value={info.commands_enabled ? "Aktif" : "Dimatikan"} />
              <Stat label="Topik dasar" value={info.base_topic} />
            </Stats>
            {!info.commands_enabled && <Banner tone="warn">Perintah MQTT dimatikan di backend. Tombol drop, tes, dan STOP tidak akan bekerja.</Banner>}
            <div className="table-wrap">
              <table className="t">
                <thead>
                  <tr>
                    <th>Fungsi</th>
                    <th>Topik</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Backend online", info.topics.online],
                    ["Status", info.topics.status],
                    ["Event drop", info.topics.drop_event],
                    ["Balasan perintah", info.topics.response],
                    ...Object.entries(info.topics.commands).map(([k, v]) => [`Perintah ${k}`, v]),
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Panel>

      <Panel title="Diagnostik MAVLink" hue="system" tag={<button type="button" className="btn" onClick={loadDiag} disabled={conn.demo}>Ambil dari backend</button>}>
        {conn.demo ? (
          <p className="note">Tidak tersedia di mode demo.</p>
        ) : diagErr ? (
          <Banner tone="bad">Gagal mengambil diagnostik: {diagErr}</Banner>
        ) : diag ? (
          <div className="stack">
            <Stats>
              <Stat label="Koneksi" value={diag.connection ?? "—"} />
              <Stat label="Terhubung" value={diag.connected ? "Ya" : "Tidak"} />
              <Stat label="Ada link" value={diag.has_link ? "Ya" : "Tidak"} />
            </Stats>
            <pre className="raw">{JSON.stringify(diag.messages, null, 2)}</pre>
          </div>
        ) : (
          <p className="note">Daftar pesan MAVLink yang sudah masuk, jumlahnya, dan seberapa baru. Berguna kalau posisi atau tegangan tidak muncul.</p>
        )}
      </Panel>

      <Panel title="Data mentah" hue="system" tag="Sama dengan GET /status">
        <pre className="raw">{status ? JSON.stringify(status, null, 2) : "Belum ada data."}</pre>
      </Panel>
    </div>
  );
}
