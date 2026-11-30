import type { DroneStatus } from "../api/droneMqtt";
import { gpsFixLabel, num } from "../lib/format";

export function Telemetry({ status, stale }: { status: DroneStatus | null; stale: boolean }) {
  const battery = status?.battery;
  const percent = battery ? Math.max(0, Math.min(100, battery.remaining_percent)) : 0;

  return (
    <section className={`panel telemetry ${stale ? "is-stale" : ""}`}>
      <header className="panel-head">
        <h2>Monitor</h2>
        {stale && <span className="chip warn">Angka ini sudah lama</span>}
      </header>

      {!status ? (
        <p className="empty">Menunggu status dari broker…</p>
      ) : (
        <div className="metric-grid">
          <article className={`card battery ${battery?.low ? "low" : ""}`}>
            <div
              className="ring"
              style={{ ["--p" as string]: `${percent}` }}
              aria-hidden
            >
              <strong>{num(battery?.remaining_percent, 0)}%</strong>
            </div>
            <div>
              <h3>Baterai {battery?.low ? "· rendah" : ""}</h3>
              <p>
                {num(battery?.remaining_mah, 0)} / {num(battery?.capacity_mah, 0)} mAh
              </p>
              <p>
                {num(status.voltage, 2, "V")} · {num(status.current, 2, "A")}
              </p>
              <p>
                Sisa terbang {num(battery?.estimated_minutes_left, 0, "mnt")}
                {battery?.avg_current != null ? ` · rata-rata ${num(battery.avg_current, 1, "A")}` : ""}
              </p>
            </div>
          </article>

          <article className="card">
            <h3>Benih</h3>
            <p className="big">{status.seed.remaining}</p>
            <p>
              sisa dari {status.seed.loaded} · sudah jatuh {status.seed.dropped}
            </p>
            <div className="bar">
              <span
                style={{
                  width: `${status.seed.loaded ? (status.seed.remaining / status.seed.loaded) * 100 : 0}%`,
                }}
              />
            </div>
          </article>

          <article className="card">
            <h3>Posisi</h3>
            <dl>
              <div>
                <dt>Lintang</dt>
                <dd>{num(status.lat, 6)}</dd>
              </div>
              <div>
                <dt>Bujur</dt>
                <dd>{num(status.lon, 6)}</dd>
              </div>
              <div>
                <dt>Ketinggian</dt>
                <dd>{num(status.alt, 1, "m")}</dd>
              </div>
              <div>
                <dt>Kecepatan</dt>
                <dd>{num(status.speed, 1, "m/s")}</dd>
              </div>
            </dl>
          </article>

          <article className="card attitude">
            <h3>Sikap</h3>
            <Horizon pitch={status.pitch} roll={status.roll} />
            <dl>
              <div>
                <dt>Pitch</dt>
                <dd>{num(status.pitch, 1, "°")}</dd>
              </div>
              <div>
                <dt>Roll</dt>
                <dd>{num(status.roll, 1, "°")}</dd>
              </div>
              <div>
                <dt>Yaw</dt>
                <dd>{num(status.yaw, 1, "°")}</dd>
              </div>
            </dl>
          </article>

          <article className="card">
            <h3>GPS</h3>
            <p className="big small">{gpsFixLabel(status.gps_fix)}</p>
            <p>{status.satellites == null ? "Satelit —" : `${status.satellites} satelit`}</p>
            <p>Kecepatan rata-rata {num(status.avg_speed, 1, "m/s")}</p>
          </article>

          <article className="card motors">
            <h3>Motor</h3>
            {status.motors?.length ? (
              <ul>
                {status.motors.map((m) => (
                  <li key={m.id}>
                    <span>M{m.id}</span>
                    <div className="bar">
                      <span style={{ width: `${Math.max(0, Math.min(100, m.percent))}%` }} />
                    </div>
                    <em>{num(m.percent, 0)}%</em>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty">Belum ada data motor</p>
            )}
          </article>
        </div>
      )}
    </section>
  );
}

function Horizon({ pitch, roll }: { pitch: number | null; roll: number | null }) {
  const offset = Math.max(-48, Math.min(48, -(pitch ?? 0) * 1.4));
  return (
    <div className="horizon-frame" aria-hidden>
      <div className="horizon" style={{ transform: `rotate(${-(roll ?? 0)}deg)` }}>
        <div className="horizon-fill" style={{ transform: `translateY(${offset}px)` }}>
          <div className="sky" />
          <div className="ground" />
        </div>
      </div>
      <div className="wings" />
    </div>
  );
}
