export type WorkshopTaskStatus = "completed" | "in-progress" | "upcoming";

export type WorkshopActivity =
  | "assembly-lead"
  | "assembly-fetch"
  | "design-print"
  | "monitor-dev"
  | "diagnose";

export type WorkshopStation = "assembly" | "fabrication" | "developer" | "diagnostic";

export type WorkshopTask = {
  id: string;
  title: string;
  description: string;
  status: WorkshopTaskStatus;
  progress: number;
};

export type WorkshopMember = {
  id: string;
  name: string;
  role: string;
  division: string;
  workstation: string;
  status: string;
  activeTaskSummary: string;
  hardwareHandled: string[];
  bio: string;
  tasks: WorkshopTask[];
  activity: WorkshopActivity;
  station: WorkshopStation;
  position: [number, number];
  facing: number;
  shirt: string;
  accent: string;
};

export const WORKSHOP_TEAM: WorkshopMember[] = [
  {
    id: "perakit",
    name: "Fathan Kairu",
    role: "Mechanical engineer",
    division: "Perakitan Rangka & Propulsi",
    workstation: "Meja Perakitan Bersama 01",
    status: "Aktif",
    activeTaskSummary: "Memasang bracket dan mengencangkan baut rangka Astra-01 di meja bersama.",
    hardwareHandled: ["Astra-01 Airframe", "Propulsion Mount", "Assembly Jig"],
    bio: "Fathan memastikan setiap rangka drone stabil sebelum masuk ke tahap kalibrasi.",
    tasks: [
      {
        id: "rangka-01",
        title: "Merakit rangka utama",
        description: "Menyusun frame, dudukan motor, dan penguat sambungan.",
        status: "completed",
        progress: 100,
      },
      {
        id: "propulsi-01",
        title: "Menyelaraskan propulsi",
        description: "Mengatur empat motor dan memeriksa keseimbangan baling-baling.",
        status: "in-progress",
        progress: 72,
      },
      {
        id: "guard-01",
        title: "Memasang pelindung rotor",
        description: "Menambah pelindung rotor untuk uji terbang di area bengkel.",
        status: "upcoming",
        progress: 10,
      },
    ],
    activity: "assembly-lead",
    station: "assembly",
    position: [-6, -3.15],
    facing: 0,
    shirt: "#f26a1b",
    accent: "#16211c",
  },
  {
    id: "avionik",
    name: "Najwa Hikmatyar",
    role: "Teknisi pengecekan drone",
    division: "Kalibrasi Flight Controller & Avionik",
    workstation: "Meja Perakitan Bersama 01",
    status: "Aktif",
    activeTaskSummary: "Mengambil modul dari side tray lalu memasang flight controller ke drone.",
    hardwareHandled: ["Flight Controller", "IMU Sensor", "Side Tray Module"],
    bio: "Najwa menjaga kestabilan orientasi dan sinyal sensor sebelum drone diuji.",
    tasks: [
      {
        id: "fetch-01",
        title: "Ambil modul dari tray",
        description: "Mengambil modul avionik dari side tray dan membawanya ke meja perakitan.",
        status: "completed",
        progress: 100,
      },
      {
        id: "imu-01",
        title: "Kalibrasi IMU",
        description: "Menyesuaikan accelerometer dan gyroscope pada posisi netral.",
        status: "in-progress",
        progress: 64,
      },
      {
        id: "gps-01",
        title: "Cek sinyal GPS",
        description: "Memastikan fix satelit terbaca sebelum misi reboisasi.",
        status: "completed",
        progress: 100,
      },
      {
        id: "esc-01",
        title: "Uji respons ESC",
        description: "Mencatat respons motor dari throttle rendah hingga menengah.",
        status: "upcoming",
        progress: 18,
      },
    ],
    activity: "assembly-fetch",
    station: "assembly",
    position: [-4.4, -3.15],
    facing: 0,
    shirt: "#4c86b8",
    accent: "#ffffff",
  },
  {
    id: "payload",
    name: "Gathan Gairu",
    role: "UI/UX Designer",
    division: "Sistem Penabur Benih / Payload Seeder",
    workstation: "Pojok UI/UX & 3D Print",
    status: "Aktif",
    activeTaskSummary: "Mengetik di laptop sambil memantau housing seeder yang sedang dicetak.",
    hardwareHandled: ["Astra-01 Seeder Payload", "3D Printed Housing", "Print Profile"],
    bio: "Gathan menerjemahkan kebutuhan lapangan menjadi modul penabur yang mudah dikalibrasi.",
    tasks: [
      {
        id: "print-01",
        title: "Cetak housing seeder",
        description: "Menjalankan profil cetak untuk housing ringan di 3D printer pojok lab.",
        status: "in-progress",
        progress: 47,
      },
      {
        id: "seeder-01",
        title: "Rangkai modul seeder",
        description: "Memasang hopper, relay, dan jalur keluaran benih.",
        status: "completed",
        progress: 100,
      },
      {
        id: "drop-01",
        title: "Uji jatuh benih",
        description: "Mengukur konsistensi jatuh pada beberapa ketinggian.",
        status: "in-progress",
        progress: 58,
      },
      {
        id: "map-01",
        title: "Petakan titik tanam",
        description: "Menandai titik tanam prioritas untuk misi pertama.",
        status: "upcoming",
        progress: 24,
      },
    ],
    activity: "design-print",
    station: "fabrication",
    position: [-6.9, 0.8],
    facing: 0,
    shirt: "#5f8f6f",
    accent: "#ffffff",
  },
  {
    id: "telemetri",
    name: "Moch Riezky Dwi Kuswanto",
    role: "Website developer & Mobile app developer",
    division: "Ground Control & Telemetri MQTT",
    workstation: "Dinding Monitor Developer 04",
    status: "Aktif",
    activeTaskSummary: "Memantau telemetri MQTT dan memindahkan status ke dua monitor dinding.",
    hardwareHandled: ["MAVLink / Telemetry Node", "Dual Monitor Dashboard", "Status Card"],
    bio: "Riezky menghubungkan data drone ke antarmuka yang dibaca tim lapangan.",
    tasks: [
      {
        id: "mqtt-01",
        title: "Hubungkan topik MQTT",
        description: "Memetakan status baterai, ketinggian, dan posisi ke dashboard.",
        status: "completed",
        progress: 100,
      },
      {
        id: "ui-01",
        title: "Rapikan kartu status",
        description: "Menyusun kartu status agar mudah dibaca saat misi berjalan.",
        status: "in-progress",
        progress: 76,
      },
      {
        id: "alert-01",
        title: "Tambah peringatan sinyal",
        description: "Menandai koneksi telemetri yang mulai tidak stabil.",
        status: "upcoming",
        progress: 12,
      },
    ],
    activity: "monitor-dev",
    station: "developer",
    position: [4.85, -5.55],
    facing: Math.PI,
    shirt: "#2f9e5e",
    accent: "#16211c",
  },
  {
    id: "diagnostik",
    name: "Zakhwa Aliya Maryam",
    role: "Pimpinan Divisi Drone",
    division: "Uji Terbang & Diagnostik",
    workstation: "Meja Diagnostik 05",
    status: "Aktif",
    activeTaskSummary: "Meninjau log di monitor diagnostik dan menandai anomali sebelum uji terbang.",
    hardwareHandled: ["Diagnostic Monitor", "Mission Planner", "Flight Log"],
    bio: "Zakhwa menjaga keputusan uji terbang tetap berbasis data yang terbaca.",
    tasks: [
      {
        id: "log-01",
        title: "Tinjau log penerbangan",
        description: "Membaca catatan gyro, GPS, dan drop sebelum uji lanjutan.",
        status: "in-progress",
        progress: 68,
      },
      {
        id: "check-01",
        title: "Tandatangani checklist",
        description: "Mengesahkan checklist kesiapan drone untuk uji terbang.",
        status: "completed",
        progress: 100,
      },
      {
        id: "flight-01",
        title: "Jadwalkan uji terbang",
        description: "Menentukan jendela uji ketika kondisi lapangan aman.",
        status: "upcoming",
        progress: 20,
      },
    ],
    activity: "diagnose",
    station: "diagnostic",
    position: [0.8, -3.15],
    facing: 0,
    shirt: "#16211c",
    accent: "#f26a1b",
  },
  {
    id: "backend",
    name: "Farhan Kamil",
    role: "Backend developer",
    division: "Ground Control & Telemetri MQTT",
    workstation: "Dinding Monitor Developer 06",
    status: "Aktif",
    activeTaskSummary: "Menjaga server rack dan memantau log API di dua monitor paling kanan.",
    hardwareHandled: ["Telemetry API", "Flight Log Store", "Dual Monitor Console"],
    bio: "Farhan memastikan data penerbangan tersimpan rapi dan dapat dipakai ulang.",
    tasks: [
      {
        id: "store-01",
        title: "Simpan log telemetri",
        description: "Menulis log penerbangan ke penyimpanan yang dapat diunduh.",
        status: "completed",
        progress: 100,
      },
      {
        id: "api-01",
        title: "Siapkan endpoint misi",
        description: "Menyiapkan payload misi untuk dipakai dashboard dan detail.",
        status: "in-progress",
        progress: 54,
      },
      {
        id: "retention-01",
        title: "Atur retensi log",
        description: "Menentukan batas penyimpanan log lama agar tetap ringan.",
        status: "upcoming",
        progress: 8,
      },
    ],
    activity: "monitor-dev",
    station: "developer",
    position: [6.65, -5.55],
    facing: Math.PI,
    shirt: "#e6a817",
    accent: "#2f9e5e",
  },
];
