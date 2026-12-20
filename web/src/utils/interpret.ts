import type { Tone } from "../components/av/StatusIndicator";
import type { LinkSnapshot } from "../components/layout/linkHealth";
import type { DroneStatus } from "../types";
import { dropReadiness } from "../components/drop/readiness";

/**
 * Interpretasi kondisi: mengubah angka telemetri menjadi arti operasional dan tindakan yang disarankan.
 * Semua fungsi murni dan hanya memakai data yang ada; tanpa data hasilnya "offline" (tidak diketahui),
 * bukan status palsu. Ambang batas dikumpulkan di sini supaya mudah ditinjau dan diuji.
 */
export interface Insight {
  tone: Tone;
  /** Kondisi dalam beberapa kata, mis. "Baterai kritis". */
  headline: string;
  /** Arti dan tindakan yang disarankan operator. */
  detail: string;
}

const NO_DATA = (what: string): Insight => ({ tone: "offline", headline: `${what} belum diketahui`, detail: "Belum ada data masuk. Jangan mengambil keputusan terbang dari kondisi ini." });

const finite = (value: number | null | undefined): value is number => typeof value === "number" && Number.isFinite(value);

/** Baterai: persentase sisa, batas aman backend, dan estimasi waktu terbang. */
export function interpretBattery(battery: DroneStatus["battery"] | null | undefined): Insight {
  if (!battery || !finite(battery.remaining_percent)) return NO_DATA("Baterai");
  const pct = Math.round(battery.remaining_percent);
  const eta = battery.estimated_minutes_left;
  const etaText = finite(eta) ? ` Estimasi terbang ±${Math.max(0, Math.round(eta))} menit.` : "";
  if (pct <= 15) return { tone: "danger", headline: "Baterai kritis", detail: `Sisa ${pct}%. Daratkan drone sekarang, jangan lanjutkan misi.${etaText}` };
  if (battery.low || pct < 25) return { tone: "danger", headline: "Baterai rendah", detail: `Sisa ${pct}%. Segera hentikan misi, kembali ke titik pulang (RTL) dan mendarat.${etaText}` };
  if (finite(eta) && eta < 3) return { tone: "danger", headline: "Waktu terbang hampir habis", detail: `Estimasi tinggal ±${Math.max(0, Math.round(eta))} menit. Segera kembali dan mendarat.` };
  if (pct < 40) return { tone: "warn", headline: "Baterai menipis", detail: `Sisa ${pct}%. Selesaikan titik drop yang sedang berjalan lalu rencanakan kembali.${etaText}` };
  if (pct < 60) return { tone: "warn", headline: "Baterai separuh", detail: `Sisa ${pct}%. Cukup untuk misi pendek; pastikan jarak pulang masih aman.${etaText}` };
  return { tone: "ok", headline: "Baterai baik", detail: `Sisa ${pct}%. Daya cukup untuk melanjutkan misi.${etaText}` };
}

/** Tegangan dan arus: tanda beban berlebih atau sag tegangan. */
export function interpretPower(status: DroneStatus | null | undefined, cells = 6): Insight {
  const v = status?.voltage;
  const a = status?.current;
  if (!finite(v)) return NO_DATA("Daya listrik");
  const perCell = v / cells;
  if (perCell < 3.3) return { tone: "danger", headline: "Tegangan per sel sangat rendah", detail: `${v.toFixed(1)} V (±${perCell.toFixed(2)} V/sel untuk ${cells}S). Risiko kerusakan baterai, daratkan segera.` };
  if (perCell < 3.5) return { tone: "warn", headline: "Tegangan per sel rendah", detail: `${v.toFixed(1)} V (±${perCell.toFixed(2)} V/sel untuk ${cells}S). Kurangi beban dan bersiap mendarat.` };
  if (finite(a) && a > 60) return { tone: "warn", headline: "Arus tinggi", detail: `${a.toFixed(1)} A. Beban motor berat; pantau suhu dan sisa kapasitas.` };
  return { tone: "ok", headline: "Daya listrik normal", detail: `${v.toFixed(1)} V${finite(a) ? `, ${a.toFixed(1)} A` : ""}. Tegangan dan arus dalam batas wajar.` };
}

/** GPS: kualitas fix dan jumlah satelit menentukan boleh tidaknya misi otonom dan drop. */
export function interpretGps(fix: number | null | undefined, satellites: number | null | undefined): Insight {
  if (!finite(fix)) return NO_DATA("GPS");
  const sat = finite(satellites) ? Math.round(satellites) : null;
  if (fix < 2) return { tone: "danger", headline: "GPS tidak ada fix", detail: "Posisi tidak bisa dipercaya. Jangan terbang otonom atau drop; tunggu fix atau terbang manual saja." };
  if (fix === 2) return { tone: "warn", headline: "GPS hanya 2D", detail: "Ketinggian tidak akurat. Tunggu 3D fix sebelum drop atau misi otonom." };
  if (sat !== null && sat < 8) return { tone: "warn", headline: "Satelit sedikit", detail: `3D fix dengan ${sat} satelit. Akurasi posisi bisa melayang, hindari drop presisi.` };
  return { tone: "ok", headline: "GPS baik", detail: `${fix >= 4 ? "Fix presisi" : "3D fix"}${sat !== null ? `, ${sat} satelit` : ""}. Posisi dapat diandalkan untuk misi dan drop.` };
}

/** Benih: sisa muatan terhadap yang dimuat. */
export function interpretSeed(seed: DroneStatus["seed"] | null | undefined): Insight {
  if (!seed || !finite(seed.remaining)) return NO_DATA("Benih");
  if (seed.remaining <= 0) return { tone: "danger", headline: "Benih habis", detail: "Tidak ada benih untuk ditebar. Kembali ke titik isi dan muat benih sebelum misi berikutnya." };
  const ratio = seed.loaded > 0 ? seed.remaining / seed.loaded : null;
  if (ratio !== null && ratio <= 0.15) return { tone: "warn", headline: "Benih hampir habis", detail: `Sisa ${seed.remaining} (${Math.round(ratio * 100)}%). Rencanakan isi ulang setelah titik drop berikutnya.` };
  if (ratio !== null && ratio <= 0.4) return { tone: "warn", headline: "Benih tinggal sedikit", detail: `Sisa ${seed.remaining} (${Math.round(ratio * 100)}%). Hitung titik drop yang masih bisa dicapai.` };
  return { tone: "ok", headline: "Benih cukup", detail: `Sisa ${seed.remaining}${ratio !== null ? ` (${Math.round(ratio * 100)}%)` : ""}. Muatan cukup untuk melanjutkan penebaran.` };
}

/** Keseimbangan output motor: selisih besar antar motor saat melayang menandakan masalah. */
export function interpretMotors(motors: DroneStatus["motors"] | null | undefined): Insight {
  if (!motors || motors.length === 0) return NO_DATA("Output motor");
  const values = motors.map((m) => m.percent).filter(finite);
  if (values.length === 0) return NO_DATA("Output motor");
  const max = Math.max(...values);
  const min = Math.min(...values);
  const spread = max - min;
  if (max < 5) return { tone: "info", headline: "Motor idle", detail: "Output hampir nol; drone di darat atau disarm." };
  if (max >= 90) return { tone: "danger", headline: "Output motor hampir penuh", detail: `Puncak ${Math.round(max)}%. Tidak ada cadangan daya; kurangi beban atau daratkan.` };
  if (spread >= 25) return { tone: "warn", headline: "Output motor tidak seimbang", detail: `Selisih ${Math.round(spread)} poin (M terendah ${Math.round(min)}%, tertinggi ${Math.round(max)}%). Periksa baling-baling, motor, dan pusat massa.` };
  if (max >= 75) return { tone: "warn", headline: "Beban motor tinggi", detail: `Puncak ${Math.round(max)}%. Cadangan daya menipis; hindari manuver agresif.` };
  return { tone: "ok", headline: "Output motor seimbang", detail: `Selisih ${Math.round(spread)} poin, puncak ${Math.round(max)}%. Distribusi daya wajar.` };
}

/** Sikap drone: kemiringan besar menandakan manuver agresif atau gangguan angin. */
export function interpretAttitude(pitch: number | null | undefined, roll: number | null | undefined): Insight {
  if (!finite(pitch) || !finite(roll)) return NO_DATA("Attitude");
  const tilt = Math.max(Math.abs(pitch), Math.abs(roll));
  if (tilt >= 45) return { tone: "danger", headline: "Kemiringan ekstrem", detail: `${tilt.toFixed(0)}°. Drone nyaris kehilangan kendali; lepas stick dan stabilkan.` };
  if (tilt >= 25) return { tone: "warn", headline: "Kemiringan besar", detail: `${tilt.toFixed(0)}°. Manuver agresif atau angin kencang; kurangi kecepatan.` };
  return { tone: "ok", headline: "Sikap stabil", detail: `Pitch ${pitch.toFixed(1)}°, roll ${roll.toFixed(1)}°. Drone relatif datar.` };
}

/** Kecepatan dan ketinggian terhadap fase terbang. */
export function interpretFlight(status: DroneStatus | null | undefined): Insight {
  if (!status) return NO_DATA("Penerbangan");
  if (!status.armed) return { tone: "info", headline: "Di darat", detail: `Drone disarm${status.mode ? ` (mode ${status.mode})` : ""}. Aman untuk persiapan dan pemeriksaan.` };
  const alt = status.alt;
  const speed = status.speed;
  if (finite(alt) && alt > 100) return { tone: "warn", headline: "Ketinggian di atas 100 m", detail: `${alt.toFixed(0)} m. Periksa batas ketinggian izin terbang dan kualitas telemetri.` };
  if (finite(speed) && speed > 12) return { tone: "warn", headline: "Kecepatan tinggi", detail: `${speed.toFixed(1)} m/s. Terlalu cepat untuk penebaran akurat; perlambat sebelum titik drop.` };
  if (finite(alt) && alt < 1.5 && finite(speed) && speed < 0.5) return { tone: "info", headline: "Lepas landas atau mendarat", detail: "Drone armed dekat tanah. Jaga area sekitar tetap bebas." };
  return { tone: "ok", headline: "Terbang normal", detail: `Armed${status.mode ? `, mode ${status.mode}` : ""}${finite(alt) ? `, ${alt.toFixed(0)} m` : ""}${finite(speed) ? `, ${speed.toFixed(1)} m/s` : ""}.` };
}

/** Tautan komunikasi: ringkasan dengan arti operasional. */
export function interpretLink(snapshot: LinkSnapshot): Insight {
  if (snapshot.simulated) return { tone: "info", headline: "Data simulasi", detail: "Angka dibuat di browser. Tidak ada drone, backend, atau broker yang dihubungi." };
  if (snapshot.error) return { tone: "danger", headline: "Koneksi gagal", detail: "Tidak ada kendali dan data. Periksa jaringan, backend, dan broker MQTT; jangan terbang bila tidak terpantau." };
  if (!snapshot.client) return { tone: "offline", headline: "Belum terhubung", detail: "Dashboard belum tersambung ke broker. Periksa alamat backend di Settings." };
  if (!snapshot.backendOnline) return { tone: "warn", headline: "Backend offline", detail: "Perintah (drop, tes motor) tidak bisa dikirim. Periksa Raspberry Pi." };
  if (!snapshot.hasStatus) return { tone: "warn", headline: "Menunggu telemetri", detail: "Terhubung tetapi belum ada data dari drone." };
  if (!snapshot.pixhawk) return { tone: "warn", headline: "Pixhawk terputus", detail: "Data penerbangan tidak valid. Periksa kabel telemetri Pixhawk ke Raspberry Pi." };
  if (snapshot.stale) return { tone: "warn", headline: "Telemetri basi", detail: "Tidak ada pesan baru; angka di layar bisa sudah lama. Waspada." };
  return { tone: "ok", headline: "Tautan normal", detail: "Semua jalur komunikasi menerima data segar." };
}

/** Kesiapan drop dari empat cek kesiapan. */
export function interpretDropReadiness(status: DroneStatus | null | undefined): Insight {
  if (!status) return NO_DATA("Kesiapan drop");
  const checks = dropReadiness(status);
  const failed = checks.filter((c) => c.ok === false);
  const unknown = checks.filter((c) => c.ok === null);
  if (failed.length > 0) return { tone: "warn", headline: "Drop belum siap", detail: `${failed.map((c) => c.label).join(", ")} belum terpenuhi. Backend akan menolak drop sampai terpenuhi.` };
  if (unknown.length > 0) return { tone: "warn", headline: "Cek belum lengkap", detail: `${unknown.map((c) => c.label).join(", ")} belum ada datanya.` };
  return { tone: "ok", headline: "Siap drop", detail: "Pixhawk, GPS, benih, dan baterai memenuhi syarat. Drop bisa dieksekusi." };
}

const TONE_RANK: Record<Tone, number> = { danger: 3, warn: 2, offline: 1, info: 0, ok: 0 };

export interface Assessment {
  tone: Tone;
  headline: string;
  /** Satu baris untuk kartu KPI: temuan yang perlu dilihat, atau keadaan normal. */
  summary: string;
  /** Tindakan terurut dari yang paling mendesak. */
  actions: string[];
}

/**
 * Penilaian keseluruhan untuk Overview: satu status dan daftar tindakan, supaya operator
 * tahu kondisi drone tanpa membuka halaman lain. Temuan paling parah menentukan status.
 */
export function assessDrone(status: DroneStatus | null | undefined, snapshot: LinkSnapshot): Assessment {
  const link = interpretLink(snapshot);
  if (!status) {
    return { tone: link.tone === "ok" ? "offline" : link.tone, headline: "Belum diketahui", summary: link.headline, actions: [link.detail] };
  }
  const findings: { area: string; insight: Insight }[] = [
    { area: "Tautan", insight: link },
    { area: "Baterai", insight: interpretBattery(status.battery) },
    { area: "GPS", insight: interpretGps(status.gps_fix, status.satellites) },
    { area: "Benih", insight: interpretSeed(status.seed) },
    { area: "Motor", insight: interpretMotors(status.motors) },
    { area: "Sikap", insight: interpretAttitude(status.pitch, status.roll) },
  ];
  const problems = findings.filter((f) => TONE_RANK[f.insight.tone] >= 2).sort((a, b) => TONE_RANK[b.insight.tone] - TONE_RANK[a.insight.tone]);
  const worst = problems[0]?.insight.tone ?? "ok";
  const headline = worst === "danger" ? "Tindakan segera diperlukan" : worst === "warn" ? "Perlu perhatian" : "Semua sistem normal";
  const actions = problems.slice(0, 3).map((f) => `${f.area}: ${f.insight.headline}. ${f.insight.detail}`);
  if (actions.length === 0) actions.push(status.armed ? "Semua parameter dalam batas aman. Lanjutkan misi." : "Semua parameter dalam batas aman. Drone siap diterbangkan.");
  const summary = problems.length === 0 ? (status.armed ? "Lanjutkan misi" : "Drone siap diterbangkan") : problems.map((f) => f.insight.headline).join(", ");
  return { tone: worst, headline, summary, actions };
}

/** Sesi/misi tercatat: kecepatan rata-rata dan kepadatan penebaran. */
export function interpretMission(distanceKm: number, durationS: number, drops: number): Insight {
  if (durationS <= 0 && drops === 0) return { tone: "offline", headline: "Belum ada misi tercatat", detail: "Jejak, jarak, dan titik drop muncul setelah drone terbang dengan GPS aktif." };
  const perKm = distanceKm > 0 ? drops / distanceKm : null;
  const speed = durationS > 0 ? (distanceKm * 1000) / durationS : null;
  const parts = [
    speed !== null ? `Kecepatan rata-rata ${speed.toFixed(1)} m/s.` : null,
    perKm !== null ? `Kepadatan ±${perKm.toFixed(1)} drop per km.` : null,
  ].filter(Boolean);
  return { tone: "ok", headline: "Misi tercatat", detail: `${distanceKm.toFixed(2)} km, ${drops} titik drop. ${parts.join(" ")}`.trim() };
}

/** Konsistensi sesi terbang terpilih. */
export function interpretSession(input: { duration_s: number; distance_km: number; seeds_dropped: number | null; max_alt: number | null; seeds_start: number | null; seeds_end: number | null }): Insight {
  if (input.duration_s < 30) return { tone: "info", headline: "Sesi singkat", detail: "Kurang dari 30 detik; kemungkinan uji hidup mesin atau hop pendek, kurang representatif untuk analisis." };
  const seeds = input.seeds_dropped ?? 0;
  const perMinute = seeds / (input.duration_s / 60);
  if (seeds === 0) return { tone: "info", headline: "Terbang tanpa penebaran", detail: `${input.distance_km.toFixed(2)} km tanpa drop: survei, uji, atau transit.` };
  return { tone: "ok", headline: "Sesi produktif", detail: `${seeds} benih ditebar (±${perMinute.toFixed(1)} per menit) sepanjang ${input.distance_km.toFixed(2)} km${input.max_alt !== null ? `, ketinggian maks ${input.max_alt.toFixed(0)} m` : ""}.` };
}
