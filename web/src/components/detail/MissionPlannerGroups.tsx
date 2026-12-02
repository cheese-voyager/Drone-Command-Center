import type { ReactNode } from "react";
import { Card } from "../ui/Card";
import { useDroneStore } from "../../store/droneStore";
import { GPS_FIX_NAMES } from "../../utils/constants";
import { fmtCoord, fmtNumber } from "../../utils/format";

function value(value: number | null | undefined, digits = 1, suffix = ""): string {
  return value === null || value === undefined || !Number.isFinite(value)
    ? "—"
    : `${fmtNumber(value, digits)}${suffix}`;
}

function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mp-kv">
      <span>{label}</span>
      <b>{children}</b>
    </div>
  );
}

function Section({ title, meta, children }: { title: string; meta?: string; children: ReactNode }) {
  return (
    <section className="mp-section">
      <div className="mp-section-head">
        <span className="mp-section-title">{title}</span>
        {meta ? <span className="badge">{meta}</span> : null}
      </div>
      {children}
    </section>
  );
}

export function MissionPlannerGroups() {
  const status = useDroneStore((state) => state.status);

  if (!status) {
    return (
      <Card title="Detail telemetri" meta="Kontrak data-gather" className="detail-mp-card">
        <div className="mp-empty">
          <b>Menunggu data flight controller</b>
          <span>Detail posisi, navigasi, daya, payload, dan motor akan muncul setelah status diterima.</span>
        </div>
      </Card>
    );
  }

  const gpsLabel = status.gps_fix === null
    ? "Belum tersedia"
    : GPS_FIX_NAMES[status.gps_fix] ?? `Fix ${status.gps_fix}`;
  const gpsTone = status.gps_fix === null || status.gps_fix < 2
    ? "badge-error"
    : status.gps_fix === 2
      ? "badge-warn"
      : "badge-ok";
  const battery = status.battery;
  const seed = status.seed;
  const motors = status.motors ?? [];

  return (
    <Card
      title="Detail telemetri"
      meta="Kontrak data-gather"
      className="detail-mp-card"
      actions={<span className={`badge ${status.connected ? "badge-ok" : "badge-warn"}`}>{status.connected ? "Pixhawk terhubung" : "Pixhawk terputus"}</span>}
    >
      <div className="mp-dashboard">
        <div className="mp-grid-2">
          <Section title="Status penerbangan" meta={status.mode ?? "Mode belum tersedia"}>
            <div className="mp-kpis">
              <KeyValue label="Koneksi flight controller">{status.connected ? "Terhubung" : "Terputus"}</KeyValue>
              <KeyValue label="Arm state">{status.armed ? "ARMED" : "DISARMED"}</KeyValue>
              <KeyValue label="Mode penerbangan">{status.mode ?? "—"}</KeyValue>
              <KeyValue label="Kecepatan">{value(status.speed, 2, " m/s")}</KeyValue>
              <KeyValue label="Ketinggian relatif">{value(status.alt, 1, " m")}</KeyValue>
              <KeyValue label="Kecepatan rata-rata">{value(status.avg_speed, 2, " m/s")}</KeyValue>
            </div>
          </Section>

          <Section title="GPS & posisi" meta={gpsLabel}>
            <div className="mp-kpis">
              <KeyValue label="Kualitas GPS"><span className={`badge ${gpsTone}`}>{gpsLabel}</span></KeyValue>
              <KeyValue label="Satelit">{value(status.satellites, 0)}</KeyValue>
              <KeyValue label="Latitude">{value(status.lat, 6)}</KeyValue>
              <KeyValue label="Longitude">{value(status.lon, 6)}</KeyValue>
              <KeyValue label="Koordinat">{fmtCoord(status.lat, status.lon)}</KeyValue>
              <KeyValue label="Heading / yaw">{value(status.yaw, 1, "°")}</KeyValue>
            </div>
          </Section>

          <Section title="Orientasi drone" meta="IMU">
            <div className="mp-kpis">
              <KeyValue label="Roll">{value(status.roll, 1, "°")}</KeyValue>
              <KeyValue label="Pitch">{value(status.pitch, 1, "°")}</KeyValue>
              <KeyValue label="Yaw">{value(status.yaw, 1, "°")}</KeyValue>
            </div>
          </Section>

          <Section title="Daya & baterai" meta={battery?.low ? "Baterai rendah" : "Baterai normal"}>
            <div className="mp-kpis">
              <KeyValue label="Sisa baterai">{value(battery?.remaining_percent, 0, "%")}</KeyValue>
              <KeyValue label="Sisa kapasitas">{value(battery?.remaining_mah, 0, " mAh")}</KeyValue>
              <KeyValue label="Kapasitas terpakai">{value(battery?.used_mah, 0, " mAh")}</KeyValue>
              <KeyValue label="Kapasitas total">{value(battery?.capacity_mah, 0, " mAh")}</KeyValue>
              <KeyValue label="Tegangan">{value(status.voltage, 2, " V")}</KeyValue>
              <KeyValue label="Arus">{value(status.current, 2, " A")}</KeyValue>
              <KeyValue label="Arus rata-rata">{value(battery?.avg_current, 2, " A")}</KeyValue>
              <KeyValue label="Estimasi waktu">{value(battery?.estimated_minutes_left, 0, " menit")}</KeyValue>
            </div>
          </Section>

          <Section title="Payload benih" meta={seed ? `${value(seed.remaining, 0)} tersisa` : "Belum tersedia"}>
            <div className="mp-kpis">
              <KeyValue label="Benih dimuat">{value(seed?.loaded, 0)}</KeyValue>
              <KeyValue label="Benih ditebar">{value(seed?.dropped, 0)}</KeyValue>
              <KeyValue label="Sisa benih">{value(seed?.remaining, 0)}</KeyValue>
            </div>
          </Section>

          <Section title="Motor penggerak" meta={`${motors.length} / 4 terbaca`}>
            {motors.length > 0 ? (
              <div className="mp-list">
                {motors.map((motor) => (
                  <div className="mp-row" key={motor.id}>
                    <span>Motor {motor.id}</span>
                    <b> {value(motor.percent, 0, "%")} · {value(motor.pwm, 0, " PWM")}</b>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mp-empty compact">
                <b>Data motor belum tersedia</b>
                <span>Backend belum menerima output motor dari flight controller.</span>
              </div>
            )}
          </Section>
        </div>

        <details className="mp-raw-toggle">
          <summary>Lihat payload mentah · DroneStatus</summary>
          <pre className="mp-raw">{JSON.stringify(status, null, 2)}</pre>
        </details>
        <p className="hint">
          Panel ini hanya menampilkan field yang disediakan kontrak status branch data-gather. Data waypoint, servo, failsafe rinci, dan diagnostik MAVLink lanjutan tidak diasumsikan tersedia pada endpoint ini.
        </p>
      </div>
    </Card>
  );
}
