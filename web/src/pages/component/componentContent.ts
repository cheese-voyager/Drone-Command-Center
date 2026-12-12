import type { ComponentId } from "../../components/drone3d/hotspots";

/*
 * Isi halaman penjelasan komponen. Semua pernyataan diturunkan dari kode backend dan dokumen
 * repository, bukan dari spesifikasi pabrikan. Tiap komponen mencantumkan berkas sumbernya
 * supaya bisa diperiksa. Dokumen docs/battery-calculation.md, thruster-test-procedure.md, dan
 * flight-safety-checklist.md masih kosong, jadi tidak dipakai sebagai sumber.
 */
export interface ComponentContent {
  id: ComponentId;
  title: string;
  lead: string;
  /** Bagian "Cara kerja", berurutan. */
  steps: string[];
  /** Batas dan aturan keselamatan yang berlaku di backend. */
  limits: string[];
  endpoints: { name: string; note: string }[];
  /** Hal yang belum ada atau tidak bisa diandalkan. Ditulis apa adanya. */
  gaps: string[];
  sources: string[];
  dataTo: { to: string; label: string };
  manageTo: { to: string; label: string };
}

export const COMPONENT_IDS: readonly ComponentId[] = ["baterai", "benih", "drop", "motor"];

export const COMPONENT_CONTENT: Record<ComponentId, ComponentContent> = {
  baterai: {
    id: "baterai",
    title: "Baterai",
    lead: "Sumber daya drone. Sisa baterai tidak dibaca dari baterainya, tetapi dihitung backend dari arus yang diukur Pixhawk.",
    steps: [
      "Pixhawk mengukur tegangan dan arus. Nilai ini hanya ada bila Pixhawk memakai power module. Tanpa itu, tegangan dan arus tampil kosong.",
      "Backend menjumlahkan arus dikali waktu (ampere-detik) pada tiap sampel menjadi mAh terpakai. Satu mAh sama dengan 3,6 ampere-detik.",
      "Sisa kapasitas adalah kapasitas dikurangi terpakai. Persen sisa adalah sisa dibagi kapasitas, dikali 100.",
      "Estimasi waktu terbang (menit) adalah sisa dalam Ah dibagi arus rata-rata, dikali 60. Rata-rata memakai 50 sampel terakhir. Bila arus rata-rata di bawah 0,5 A, estimasi tidak dihitung dan tampil kosong.",
      "Saat data terputus, penghitungan dijeda supaya jeda tidak dihitung sebagai pemakaian. Mengatur ulang kapasitas (ganti baterai) mengosongkan hitungan terpakai.",
    ],
    limits: [
      "Status low muncul bila persen sisa di bawah batas aman minimum. Nilai bawaan backend: 25%.",
      "Di web, persen di bawah 50% berwarna kuning, dan di bawah 25% atau berstatus low berwarna merah.",
      "Nilai bawaan backend: kapasitas 10000 mAh dan 6 cell. Sesuaikan dengan baterai yang benar-benar terpasang.",
    ],
    endpoints: [
      { name: "POST /battery", note: "Atur kapasitas (mAh), jumlah cell, dan batas aman. Kirim setiap ganti baterai." },
      { name: "GET /status", note: "Bagian battery, voltage, dan current." },
      { name: "MQTT status dan WebSocket /ws", note: "Data yang sama, dikirim berkala ke dashboard." },
    ],
    gaps: [
      "Persen adalah hasil hitungan, bukan pembacaan dari baterai. Bila kapasitas yang diisi tidak cocok dengan baterai asli, persennya meleset.",
      "Jumlah cell tersimpan di pengaturan backend, tetapi tidak ikut dikirim di status dan tidak dipakai menghitung persen.",
      "Tegangan per sel, suhu, dan kesehatan baterai tidak dikirim backend.",
    ],
    sources: ["backend/app/services/battery_service.py", "backend/app/core/constants.py", "backend/app/schemas/battery.py", "web/src/pages/overview/overviewText.ts"],
    dataTo: { to: "/detail/baterai", label: "Buka data baterai lengkap" },
    manageTo: { to: "/battery", label: "Atur baterai" },
  },

  benih: {
    id: "benih",
    title: "Benih",
    lead: "Magazine penyimpan seed bomb. Jumlah benih adalah hitungan perangkat lunak, bukan hasil sensor.",
    steps: [
      "Jumlah dimuat diisi manual lewat POST /seed/load. Saat diisi, hitungan ditebar langsung kembali ke 0.",
      "Setiap drop yang berhasil menambah hitungan ditebar sebanyak benih per drop. Nilai bawaannya 1.",
      "Sisa adalah dimuat dikurangi ditebar.",
      "Bila sisa kurang dari benih per drop, perintah drop ditolak.",
    ],
    limits: [
      "Hitungan hanya bertambah setelah perintah ke Pixhawk berhasil terkirim. Bila perintah gagal, benih tidak dikurangi.",
      "Isi ulang magazine harus dicatat dengan memuat ulang jumlahnya. Backend tidak bisa mendeteksi pengisian sendiri.",
    ],
    endpoints: [
      { name: "POST /seed/load", note: "Isi jumlah benih yang dimuat. Hitungan ditebar di-reset." },
      { name: "MQTT seed-load", note: "Perintah yang sama lewat MQTT." },
      { name: "GET /status", note: "Bagian seed: loaded, dropped, remaining." },
    ],
    gaps: [
      "Tidak ada sensor di magazine. Sisa benih adalah hitungan, bukan jumlah yang benar-benar ada di dalamnya.",
      "Isi magazine pada model 3D adalah ilustrasi rasio sisa terhadap dimuat, bukan posisi benih sebenarnya.",
    ],
    sources: ["backend/app/services/seed_service.py", "backend/app/services/drop_service.py", "backend/app/schemas/seed.py", "docs/rotary-chamber-integration-gap.md"],
    dataTo: { to: "/detail/benih", label: "Buka data benih lengkap" },
    manageTo: { to: "/seed", label: "Atur benih" },
  },

  drop: {
    id: "drop",
    title: "Drop dan rotary chamber",
    lead: "Mekanisme penebar benih. Saat ini yang berjalan adalah pulsa servo lewat Pixhawk, diatur dengan thrust dan durasi.",
    steps: [
      "Perintah drop datang dari tombol Drop sekarang (selalu dikonfirmasi dulu), REST POST /drop, atau MQTT drop.",
      "Backend memeriksa tiga hal: tidak ada thruster yang sedang berjalan, drone terhubung, dan benih cukup.",
      "Posisi GPS pada saat itu dicatat sebagai titik drop.",
      "Servo drop (kanal 9 bawaan) diberi sinyal PWM sebesar PWM minimum ditambah selisih PWM dikali thrust per 100. Bawaan: PWM 1000 sampai 2000, thrust 70%, durasi 1,5 detik.",
      "Setelah durasi habis, backend mengembalikan servo ke PWM minimum. Bila gagal, dicoba sampai 3 kali.",
      "Titik drop masuk riwayat, benih dikurangi, dan event drop_event dikirim lewat MQTT.",
    ],
    limits: [
      "Thrust 0 sampai 100%. Durasi lebih dari 0 sampai 10 detik.",
      "Hanya satu perintah thruster pada satu waktu. Drop atau tes saat thruster sibuk ditolak.",
      "Stop darurat menghentikan servo sebelum durasi habis.",
      "Riwayat drop menyimpan paling banyak 1000 titik.",
    ],
    endpoints: [
      { name: "POST /drop", note: "Jalankan drop dengan pengaturan tersimpan." },
      { name: "POST /drop/config", note: "Atur thrust (%) dan durasi (detik) untuk drop berikutnya." },
      { name: "GET /drops", note: "Riwayat titik drop untuk peta." },
      { name: "MQTT drop_event", note: "Event yang dikirim setiap drop selesai." },
    ],
    gaps: [
      "Konfirmasi drop berarti perintah servo terkirim ke Pixhawk, bukan bukti benih benar-benar jatuh. Belum ada sensor jatuh.",
      "Konfigurasi aktif tidak bisa dibaca ulang saat halaman dibuka karena belum ada GET /drop/config.",
      "Rotary chamber berbasis ESP32 pada proposal belum terintegrasi. Tidak ada firmware ESP32, jalur komunikasi, maupun umpan balik posisi rotor di repository.",
      "Rotor pada model 3D tidak berputar karena tidak ada data posisi rotor.",
    ],
    sources: ["backend/app/services/drop_service.py", "backend/app/services/thruster_service.py", "backend/app/core/constants.py", "docs/rotary-chamber-integration-gap.md"],
    dataTo: { to: "/detail/drop", label: "Buka data drop lengkap" },
    manageTo: { to: "/drop", label: "Atur drop" },
  },

  motor: {
    id: "motor",
    title: "Motor penggerak",
    lead: "Empat motor yang menerbangkan drone, output 1 sampai 4 di Pixhawk. Halaman ini juga menjelaskan aturan tes motor.",
    steps: [
      "Pixhawk mengendalikan empat motor lewat sinyal PWM. PWM 1000 berarti motor diam, 2000 berarti putaran penuh.",
      "Telemetri mengirim PWM dan persen output tiap motor. Nilainya tampil di Overview dan di bawah.",
      "Tes motor bisa untuk satu motor atau semuanya. Mode semua menjalankan motor 1 sampai 4 berurutan, dan durasinya berlaku untuk tiap motor.",
      "Pixhawk sendiri yang menghentikan motor setelah durasi habis, jadi motor tetap berhenti walau koneksi putus di tengah tes.",
    ],
    limits: [
      "Tes motor hanya boleh saat drone disarmed.",
      "Thrust tes motor maksimal 30%, lebih ketat daripada thruster penebar benih.",
      "Durasi tes maksimal 10 detik. Nilai awal sengaja kecil: thrust 20%, durasi 2 detik.",
      "Stop darurat (POST /thruster/stop) dijalankan langsung dan tidak mengantre di belakang perintah lain.",
    ],
    endpoints: [
      { name: "POST /thruster/test", note: "Tes thruster penebar atau motor 1 sampai 4 (target motor_1 sampai motor_4, atau all_motors)." },
      { name: "POST /thruster/stop", note: "Stop darurat." },
      { name: "GET /status", note: "Bagian motors: id, pwm, percent." },
    ],
    gaps: [
      "Status hanya membawa PWM dan persen per motor. Tidak ada data RPM atau arus per motor.",
      "Pada model 3D, motor adalah asumsi visual karena render CAD tidak memuatnya. Titik Motor 1 sampai 4 menandai ujung lengan.",
    ],
    sources: ["backend/app/services/thruster_service.py", "backend/app/schemas/thruster.py", "backend/app/core/constants.py", "web/src/types/drone.ts"],
    dataTo: { to: "/detail/thruster", label: "Buka data motor lengkap" },
    manageTo: { to: "/thruster", label: "Tes motor" },
  },
};
