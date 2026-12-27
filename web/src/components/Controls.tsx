import { useState } from "react";
import type { DroneClient, DroneStatus } from "../api/droneMqtt";
import { errorMessage } from "../lib/errors";

type Tab = "drop" | "siap" | "tes" | "kamera";

const TARGETS: { label: string; value: string; motor: boolean }[] = [
  { label: "Thruster penebar", value: "seeder", motor: false },
  { label: "Motor 1", value: "motor_1", motor: true },
  { label: "Motor 2", value: "motor_2", motor: true },
  { label: "Motor 3", value: "motor_3", motor: true },
  { label: "Motor 4", value: "motor_4", motor: true },
  { label: "Semua motor berurutan", value: "all_motors", motor: true },
];

export function Controls({
  client,
  status,
  apiUrl,
}: {
  client: DroneClient | null;
  status: DroneStatus | null;
  apiUrl: string;
}) {
  const [tab, setTab] = useState<Tab>("drop");
  const [thrust, setThrust] = useState(60);
  const [duration, setDuration] = useState(1.5);
  const [loaded, setLoaded] = useState(200);
  const [capacity, setCapacity] = useState(16000);
  const [cells, setCells] = useState(6);
  const [minSafe, setMinSafe] = useState(25);
  const [target, setTarget] = useState("seeder");
  const [testThrust, setTestThrust] = useState(20);
  const [testDuration, setTestDuration] = useState(2);
  const [propsOff, setPropsOff] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [videoBroken, setVideoBroken] = useState(false);
  const [message, setMessage] = useState("");
  const [working, setWorking] = useState(false);

  const motorTarget = TARGETS.find((t) => t.value === target)?.motor ?? false;
  const thrustMax = motorTarget ? 30 : 100;
  const base = apiUrl.trim().replace(/\/$/, "");

  async function run(label: string, action: () => Promise<unknown>) {
    if (!client) {
      setMessage("Belum tersambung ke broker");
      return;
    }
    setWorking(true);
    setMessage("");
    try {
      await action();
      setMessage(`${label}: berhasil`);
    } catch (e) {
      setMessage(`${label}: ${errorMessage(e)}`);
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="panel controls">
      <div className="tabs" role="tablist">
        {(
          [
            ["drop", "Drop"],
            ["siap", "Persiapan"],
            ["tes", "Tes"],
            ["kamera", "Kamera"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "on" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "drop" && (
        <div className="form">
          <p className="hint">
            Benih sisa {status ? `${status.seed.remaining} / ${status.seed.loaded}` : "—"}
          </p>
          <label>
            Thrust {thrust}%
            <input
              type="range"
              min={0}
              max={100}
              value={thrust}
              onChange={(e) => setThrust(Number(e.target.value))}
            />
          </label>
          <label>
            Durasi (detik, maks 10)
            <input
              type="number"
              min={0.1}
              max={10}
              step={0.1}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            />
          </label>
          <div className="row">
            <button
              type="button"
              disabled={working || !client}
              onClick={() =>
                run("Simpan", () =>
                  client!.send("drop-config", { thrust_percent: thrust, duration_s: duration }),
                )
              }
            >
              Simpan pengaturan
            </button>
            <button
              type="button"
              className="primary"
              disabled={working || !client || !status?.connected}
              onClick={() => run("Drop", () => client!.send("drop"))}
            >
              Drop benih
            </button>
          </div>
        </div>
      )}

      {tab === "siap" && (
        <div className="form">
          <h3>Baterai baru</h3>
          <div className="row three">
            <label>
              Kapasitas (mAh)
              <input
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
              />
            </label>
            <label>
              Cell (S)
              <input
                type="number"
                min={1}
                max={14}
                value={cells}
                onChange={(e) => setCells(Number(e.target.value))}
              />
            </label>
            <label>
              Batas aman (%)
              <input
                type="number"
                min={0}
                max={100}
                value={minSafe}
                onChange={(e) => setMinSafe(Number(e.target.value))}
              />
            </label>
          </div>
          <button
            type="button"
            disabled={working || !client}
            onClick={() =>
              run("Baterai", () =>
                client!.send("battery", {
                  capacity_mah: capacity,
                  cells,
                  min_safe_percent: minSafe,
                }),
              )
            }
          >
            Simpan baterai
          </button>

          <h3>Isi benih</h3>
          <label>
            Jumlah dimuat
            <input
              type="number"
              min={0}
              value={loaded}
              onChange={(e) => setLoaded(Number(e.target.value))}
            />
          </label>
          <button
            type="button"
            disabled={working || !client}
            onClick={() => run("Benih", () => client!.send("seed-load", { loaded }))}
          >
            Simpan benih
          </button>
        </div>
      )}

      {tab === "tes" && (
        <div className="form">
          <p className="hint">
            Tes di darat. Lepas baling-baling. Motor hanya saat disarm, thrust maksimal 30%.
          </p>
          <label>
            Target
            <select value={target} onChange={(e) => setTarget(e.target.value)}>
              {TARGETS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Thrust {testThrust}% (maks {thrustMax})
            <input
              type="range"
              min={0}
              max={thrustMax}
              value={Math.min(testThrust, thrustMax)}
              onChange={(e) => setTestThrust(Number(e.target.value))}
            />
          </label>
          <label>
            Durasi tiap putaran (detik)
            <input
              type="number"
              min={0.1}
              max={10}
              step={0.1}
              value={testDuration}
              onChange={(e) => setTestDuration(Number(e.target.value))}
            />
          </label>
          {motorTarget && (
            <label className="check">
              <input
                type="checkbox"
                checked={propsOff}
                onChange={(e) => setPropsOff(e.target.checked)}
              />
              Baling-baling sudah dilepas
            </label>
          )}
          <button
            type="button"
            className="primary"
            disabled={working || !client || (motorTarget && !propsOff)}
            onClick={() =>
              run("Tes", () =>
                client!.send("thruster-test", {
                  target,
                  thrust_percent: Math.min(testThrust, thrustMax),
                  duration_s: testDuration,
                }),
              )
            }
          >
            Jalankan tes
          </button>
        </div>
      )}

      {tab === "kamera" && (
        <div className="form">
          <p className="hint">Satu proses saja yang boleh membuka kamera. Alamat: {base || "—"}/video</p>
          {!showVideo ? (
            <button type="button" onClick={() => { setVideoBroken(false); setShowVideo(true); }}>
              Tampilkan kamera
            </button>
          ) : videoBroken ? (
            <p className="form-error">Kamera tidak tersedia (backend menjawab gagal atau tidak terjangkau).</p>
          ) : (
            <img
              className="camera"
              src={`${base}/video`}
              alt="Pratinjau kamera drone"
              onError={() => setVideoBroken(true)}
            />
          )}
          {showVideo && (
            <button type="button" className="ghost" onClick={() => setShowVideo(false)}>
              Tutup kamera
            </button>
          )}
        </div>
      )}

      {message && <p className={message.includes("berhasil") ? "ok-msg" : "form-error"}>{message}</p>}
    </section>
  );
}
