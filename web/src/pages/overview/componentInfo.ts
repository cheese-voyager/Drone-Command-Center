import type { ArmMotor, PartPick } from "../../components/drone3d/inspect";
import type { DroneStatus, DropRecord } from "../../types";
import { fmtClock, fmtInt, fmtNumber } from "../../utils/format";
import { MOTOR_ARM, MOTOR_LAYOUT_VERIFIED, MOTOR_POSITION_LABEL } from "../thruster/motorLayout";
import { seedRatio } from "./overviewText";

/**
 * Isi panel komponen mode Inspect. Hanya data telemetri yang memang ada; bila komponen tidak punya sensor,
 * panel mengatakannya. Label sengaja tidak diimpor dari drone3d agar three.js tidak masuk bundle awal.
 */
export const COMPONENTS: { pick: PartPick; label: string }[] = [
  { pick: { part: "frame" }, label: "Rangka" },
  { pick: { part: "arms", arm: MOTOR_ARM[1] }, label: "Lengan" },
  { pick: { part: "landingGear" }, label: "Landing gear" },
  { pick: { part: "seedMagazine" }, label: "Magazine" },
  { pick: { part: "rotaryChamber" }, label: "Rotary chamber" },
  { pick: { part: "seedBalls" }, label: "Seed bomb" },
];

export interface InfoRow {
  label: string;
  value: string;
}

export interface ComponentInfo {
  title: string;
  /** Sumber bentuk: semua dari CAD kecuali catatan lain. */
  source: string;
  rows: InfoRow[];
  note: string | null;
}

const deg = (value: number | null | undefined) => (value === null || value === undefined ? "-" : `${fmtNumber(value)}°`);

/** Nomor motor untuk indeks lengan, dari tabel pemetaan halaman Tes motor. */
export function motorForArm(arm: number): number | null {
  const entry = Object.entries(MOTOR_ARM).find(([, index]) => index === arm);
  return entry ? Number(entry[0]) : null;
}

/**
 * Output motor per indeks lengan untuk label 3D. null bila telemetri motor tidak ada, atau bila posisi
 * motor pada lengan belum terverifikasi: data motor tidak boleh tampak menempel di lengan yang mungkin salah.
 */
export function armMotors(status: DroneStatus | null, verified = MOTOR_LAYOUT_VERIFIED): (ArmMotor | null)[] | null {
  if (!verified || !status?.motors?.length) return null;
  return [0, 1, 2, 3].map((arm) => {
    const id = motorForArm(arm);
    const motor = status.motors!.find((m) => m.id === id);
    return id !== null && motor && Number.isFinite(motor.percent) ? { id, percent: motor.percent } : null;
  });
}

function armInfo(pick: PartPick, status: DroneStatus | null, verified: boolean): ComponentInfo {
  const armed = { label: "Status", value: status === null ? "-" : status.armed ? "Armed" : "Disarmed" };
  const source = "Lengan F450, CAD STEP. Motor tidak ada di file STEP.";
  if (status === null) return { title: "Lengan", source, rows: [armed], note: "Tidak ada telemetri; nilai kosong sampai drone terhubung." };
  if (!status.motors?.length) return { title: "Lengan", source, rows: [armed], note: "Telemetri motor tidak dikirim backend." };

  if (!verified) {
    // Semua motor ditampilkan sebagai daftar, tanpa mengklaim motor mana yang ada di lengan terpilih.
    const rows = [...status.motors].sort((a, b) => a.id - b.id).map((motor) => ({ label: `M${motor.id}`, value: `${fmtInt(motor.percent)}%, ${fmtInt(motor.pwm)} µs` }));
    return {
      title: "Lengan",
      source,
      rows: [...rows, armed],
      note: "Posisi motor pada lengan belum diverifikasi (wiring dan SERVOn_FUNCTION belum dicek), jadi output tidak ditempel ke lengan tertentu.",
    };
  }

  const id = pick.arm === undefined ? null : motorForArm(pick.arm);
  const motor = id === null ? undefined : status.motors.find((m) => m.id === id);
  return {
    title: id === null ? "Lengan" : `Lengan ${MOTOR_POSITION_LABEL[id]}, motor M${id}`,
    source,
    rows: [{ label: "Output", value: motor ? `${fmtInt(motor.percent)}%` : "-" }, { label: "PWM", value: motor ? `${fmtInt(motor.pwm)} µs` : "-" }, armed],
    note: "Label di ujung lengan mengikuti output motor live.",
  };
}

export function componentInfo(pick: PartPick, status: DroneStatus | null, lastDrop: DropRecord | null, verified = MOTOR_LAYOUT_VERIFIED): ComponentInfo {
  const offline = status === null;
  const offlineNote = "Tidak ada telemetri; nilai kosong sampai drone terhubung.";

  switch (pick.part) {
    case "frame":
      return {
        title: "Rangka tengah",
        source: "Pelat atas dan bawah, CAD STEP",
        rows: [
          { label: "Pitch", value: deg(status?.pitch) },
          { label: "Roll", value: deg(status?.roll) },
          { label: "Yaw", value: deg(status?.yaw) },
        ],
        note: offline ? offlineNote : "Kemiringan model mengikuti pitch dan roll live dari Pixhawk.",
      };
    case "arms":
      return armInfo(pick, status, verified);
    case "landingGear":
      return {
        title: "Landing gear",
        source: "Kaki, pipa karbon 280 mm, dan karet, CAD STEP",
        rows: [
          { label: "Ketinggian", value: status?.alt === null || status?.alt === undefined ? "-" : `${fmtNumber(status.alt)} m` },
          { label: "Status", value: offline ? "-" : status.armed ? "Armed" : "Disarmed" },
        ],
        note: "Landing gear tidak punya sensor; nilai di atas dari Pixhawk.",
      };
    case "seedMagazine": {
      const ratio = seedRatio(status?.seed);
      return {
        title: "Magazine benih",
        source: "Magazine dan dudukan seeder, CAD STEP",
        rows: [
          { label: "Sisa", value: status ? `${fmtInt(status.seed.remaining)} benih` : "-" },
          { label: "Dimuat", value: status ? fmtInt(status.seed.loaded) : "-" },
          { label: "Ditebar", value: status ? fmtInt(status.seed.dropped) : "-" },
          { label: "Isi", value: ratio === null ? "-" : `${Math.round(ratio * 100)}%` },
        ],
        note: offline ? offlineNote : "Jumlah bola di model mengikuti rasio isi, bukan hitungan per butir.",
      };
    }
    case "rotaryChamber":
      // docs/rotary-chamber-integration-gap.md: belum ada firmware ESP32 dan umpan balik posisi rotor.
      return {
        title: "Rotary chamber",
        source: "Rotor chamber dan motor stepper, CAD STEP",
        rows: [
          { label: "Posisi rotor", value: "Tidak dilaporkan" },
          { label: "Perintah drop terakhir", value: lastDrop ? fmtClock(lastDrop.time) : "Belum ada" },
        ],
        note: "Firmware stepper ESP32 belum terhubung, jadi rotor di model diam. Drop saat ini adalah perintah ke Pixhawk; konfirmasinya bukan bukti rotor berputar.",
      };
    case "seedBalls":
    default:
      return {
        title: "Seed bomb",
        source: "Visual model; diameter 22 mm estimasi, tidak ada di STEP",
        rows: [{ label: "Sisa", value: status ? `${fmtInt(status.seed.remaining)} benih` : "-" }],
        note: offline ? offlineNote : null,
      };
  }
}
