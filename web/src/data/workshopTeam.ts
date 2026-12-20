export type WorkshopTaskStatus = "completed" | "in-progress" | "upcoming";

export type WorkshopActivity =
  | "assembly-lead"
  | "assembly-fetch"
  | "design-print"
  | "monitor-dev"
  | "diagnose"
  | "research-board"
  | "documentation";

export type WorkshopStation = "assembly" | "fabrication" | "developer" | "diagnostic" | "documentation";

export type WorkshopSkillIcon =
  | "cad"
  | "assembly"
  | "sensor"
  | "wrench"
  | "design"
  | "print"
  | "code"
  | "telemetry"
  | "dashboard"
  | "database"
  | "server"
  | "research"
  | "mission"
  | "lead"
  | "diagnostic"
  | "monitor"
  | "calibration";

export type WorkshopOnSiteIcon = "assembly" | "calibration" | "design" | "monitor" | "diagnostic" | "research";

export type WorkshopTask = {
  id: string;
  title: string;
  description: string;
  status: WorkshopTaskStatus;
  progress: number;
};

export type WorkshopSkill = {
  label: string;
  icon: WorkshopSkillIcon;
};

export type WorkshopOnSiteRole = {
  label: string;
  icon: WorkshopOnSiteIcon;
};

export type WorkshopMember = {
  id: string;
  name: string;
  nrp?: string;
  classCode?: string;
  cohortYear?: string;
  instagram?: string;
  whatsapp?: string;
  linkedin?: string;
  photo?: string;
  skills?: WorkshopSkill[];
  isOnline?: boolean;
  onSiteRole?: WorkshopOnSiteRole[];
  contribution?: string;
  quote?: string;
  quoteBy?: string;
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
    id: "zakhwa",
    whatsapp: "https://wa.me/6281200000032",
    linkedin: "https://linkedin.com/in/zakhwa-am",
    skills: [
      { label: "Assembly Leadership", icon: "lead" },
      { label: "Airframe Assembly", icon: "assembly" },
      { label: "Flight Test", icon: "diagnostic" },
      { label: "Mission Planning", icon: "mission" },
    ],
    isOnline: true,
    onSiteRole: [
      { label: "Assembly Leadership", icon: "assembly" },
      { label: "Flight Readiness", icon: "monitor" },
    ],
    contribution: "Memimpin perakitan Astra-01 dan memastikan setiap sambungan mekanis siap untuk tahap kalibrasi.",
    quote: "Presisi di meja perakitan adalah fondasi penerbangan yang aman.",
    quoteBy: "Zakhwa Aliya Maryam",
    name: "Zakhwa Aliya Maryam",
    nrp: "15-2024-032",
    classCode: "DD",
    cohortYear: "2024",
    instagram: "@zakhwa.am",
    photo: "/assets/team/Zakhwa.JPG",
    role: "Pimpinan Divisi Drone",
    division: "Perakitan Rangka",
    workstation: "Meja Perakitan Bersama 01",
    status: "Aktif",
    activeTaskSummary: "Memasang bracket dan mengencangkan baut rangka Astra-01 di meja bersama.",
    hardwareHandled: ["Astra-01 Airframe", "Propulsion Mount", "Assembly Jig"],
    bio: "Zakhwa memastikan setiap rangka drone stabil sebelum masuk ke tahap kalibrasi.",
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
    position: [-9.4, -4.45],
    facing: 0,
    shirt: "#16211c",
    accent: "#f26a1b",
  },
  {
    id: "najwa",
    whatsapp: "https://wa.me/6281200000162",
    linkedin: "https://linkedin.com/in/najwa-hikmatyar",
    skills: [
      { label: "Flight Controller", icon: "sensor" },
      { label: "IMU Calibration", icon: "wrench" },
      { label: "Sensor Check", icon: "telemetry" },
      { label: "Avionik Wiring", icon: "assembly" },
    ],
    isOnline: true,
    onSiteRole: [
      { label: "Avionics Calibration", icon: "calibration" },
      { label: "Sensor Validation", icon: "diagnostic" },
    ],
    contribution: "Menangani kalibrasi flight controller dan validasi sensor agar orientasi drone tetap stabil saat misi.",
    quote: "Data sensor yang bersih membuat keputusan terbang lebih tenang.",
    quoteBy: "Najwa Hikmatyar",
    name: "Najwa Hikmatyar",
    nrp: "15-2024-162",
    classCode: "BB",
    cohortYear: "2024",
    instagram: "@najwa.h",
    photo: "/assets/team/Najwa.JPG",
    role: "Teknisi Avionik & Diagnostik",
    division: "Kalibrasi Flight Controller & Diagnostik",
    workstation: "Meja Diagnostik 02",
    status: "Aktif",
    activeTaskSummary: "Meninjau respons sensor dan menandai anomali pada monitor diagnostik.",
    hardwareHandled: ["Flight Controller", "IMU Sensor", "Diagnostic Monitor"],
    bio: "Najwa menjaga kestabilan orientasi dan sinyal sensor sebelum drone diuji.",
    tasks: [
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
    activity: "diagnose",
    station: "diagnostic",
    position: [0, -2.95],
    facing: 0,
    shirt: "#4c86b8",
    accent: "#ffffff",
  },
  {
    id: "zeta",
    skills: [
      { label: "3D Printing", icon: "print" },
      { label: "CAD Mechanical", icon: "cad" },
      { label: "Prototyping", icon: "assembly" },
      { label: "Design for Assembly", icon: "design" },
    ],
    isOnline: true,
    onSiteRole: [
      { label: "3D Print Ops", icon: "assembly" },
      { label: "Part Fabrication", icon: "design" },
    ],
    contribution: "Menyiapkan part cetak dan housing payload agar komponen mekanis cepat tersedia untuk perakitan.",
    quote: "Part yang rapi dicetak hari ini menghemat satu hari perakitan besok.",
    quoteBy: "Zeta Mardhotillah Ronny",
    name: "Zeta Mardhotillah Ronny",
    nrp: "15-2024-047",
    classCode: "DD",
    cohortYear: "2024",
    photo: "",
    role: "Teknisi Fabrikasi & 3D Print",
    division: "Fabrikasi & 3D Print",
    workstation: "Pojok 3D Print",
    status: "Aktif",
    activeTaskSummary: "Menjalankan profil cetak housing dan memeriksa hasil cetak di pojok fabrikasi.",
    hardwareHandled: ["3D Printer", "Housing Payload", "Print Profile"],
    bio: "Zeta memastikan part cetak siap pakai dengan toleransi yang konsisten.",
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
        id: "finish-01",
        title: "Rapikan permukaan cetak",
        description: "Menghaluskan sisa support sebelum part masuk perakitan.",
        status: "upcoming",
        progress: 15,
      },
    ],
    activity: "design-print",
    station: "fabrication",
    position: [-9.4, 1],
    facing: 0,
    shirt: "#5f8f6f",
    accent: "#ffffff",
  },
  {
    id: "nuraeni",
    skills: [
      { label: "Assembly", icon: "assembly" },
      { label: "Wiring", icon: "wrench" },
      { label: "Sensor Check", icon: "sensor" },
      { label: "Quality Check", icon: "diagnostic" },
    ],
    isOnline: true,
    onSiteRole: [
      { label: "Frame Assembly", icon: "assembly" },
      { label: "Hardware Integration", icon: "calibration" },
    ],
    contribution: "Membantu perakitan rangka dan integrasi komponen agar target uji terbang tetap terjaga.",
    quote: "Setiap baut yang tepat adalah satu risiko yang hilang.",
    quoteBy: "Nuraeni Solihah",
    name: "Nuraeni Solihah",
    nrp: "15-2024-130",
    classCode: "DD",
    cohortYear: "2024",
    photo: "",
    role: "Teknisi Perakitan",
    division: "Perakitan Rangka",
    workstation: "Meja Perakitan Bersama 01",
    status: "Aktif",
    activeTaskSummary: "Mengambil modul dari side tray lalu memasangnya ke rangka drone.",
    hardwareHandled: ["Astra-01 Airframe", "Side Tray Module", "Assembly Jig"],
    bio: "Nuraeni menjaga ritme perakitan tetap konsisten dengan urutan kerja yang jelas.",
    tasks: [
      {
        id: "fetch-01",
        title: "Ambil modul dari tray",
        description: "Mengambil modul dari side tray dan membawanya ke meja perakitan.",
        status: "completed",
        progress: 100,
      },
      {
        id: "mount-01",
        title: "Pasang modul rangka",
        description: "Memasang modul pada dudukan dan mengencangkan sekrup utama.",
        status: "in-progress",
        progress: 58,
      },
      {
        id: "check-01",
        title: "Cek keseimbangan",
        description: "Memeriksa keseimbangan rangka sebelum kalibrasi.",
        status: "upcoming",
        progress: 12,
      },
    ],
    activity: "assembly-fetch",
    station: "assembly",
    position: [-8, -4.45],
    facing: 0,
    shirt: "#e6a817",
    accent: "#16211c",
  },
  {
    id: "riezky",
    whatsapp: "https://wa.me/6283130565795",
    linkedin: "www.linkedin.com/in/riezky-dwi-421339389",
    skills: [
      { label: "Frontend Development", icon: "code" },
      { label: "Website Development", icon: "code" },
      { label: "Dashboard", icon: "dashboard" },
      { label: "Database Management", icon: "database" },
    ],
    isOnline: true,
    onSiteRole: [
      { label: "Ground Control", icon: "monitor" },
      { label: "Website Console", icon: "calibration" },
    ],
    contribution: "Membangun antarmuka command center agar status misi terbaca cepat oleh tim.",
    quote: "Antarmuka yang jelas membantu tim membuat keputusan yang tepat waktu.",
    quoteBy: "Moch Riezky Dwi Kuswanto",
    name: "Mochamad Riezky Dwi Kuswanto",
    nrp: "15-2024-133",
    classCode: "CC",
    cohortYear: "2024",
    instagram: "@rzkydk_24",
    photo: "/assets/team/Riezky.JPG",
    role: "Website developer",
    division: "Ground Control & Website",
    workstation: "Dinding Monitor Developer 01",
    status: "Aktif",
    activeTaskSummary: "Memantau telemetri dan memindahkan status ke monitor dinding developer.",
    hardwareHandled: ["Dual Monitor Dashboard", "Status Card", "Telemetry Node"],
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
    position: [4.05, -7.35],
    facing: Math.PI,
    shirt: "#2f9e5e",
    accent: "#16211c",
  },
  {
    id: "dzakiyya",
    skills: [
      { label: "Frontend Development", icon: "code" },
      { label: "UI Implementation", icon: "design" },
      { label: "Responsive Layout", icon: "dashboard" },
      { label: "Component Design", icon: "monitor" },
    ],
    isOnline: true,
    onSiteRole: [
      { label: "Website Interface", icon: "monitor" },
      { label: "Frontend Build", icon: "design" },
    ],
    contribution: "Menyusun komponen antarmuka website dan menjaga tampilan tetap konsisten di semua ukuran layar.",
    quote: "Tampilan yang rapi membuat data misi lebih cepat dipahami.",
    quoteBy: "Dzakiyya Puteri Aulia",
    name: "Dzakiyya Puteri Aulia",
    nrp: "15-2024-127",
    classCode: "DD",
    cohortYear: "2024",
    photo: "",
    role: "Frontend developer",
    division: "Website & Antarmuka",
    workstation: "Dinding Monitor Developer 02",
    status: "Aktif",
    activeTaskSummary: "Menyusun komponen halaman misi dan memeriksa tampilan di monitor developer.",
    hardwareHandled: ["Website Frontend", "Component Library", "Dual Monitor"],
    bio: "Dzakiyya menerjemahkan kebutuhan tim menjadi halaman website yang mudah dipakai.",
    tasks: [
      {
        id: "layout-01",
        title: "Susun layout halaman",
        description: "Menyusun grid dan komposisi halaman misi.",
        status: "completed",
        progress: 100,
      },
      {
        id: "component-01",
        title: "Bangun komponen kartu",
        description: "Membuat komponen kartu status yang dapat dipakai ulang.",
        status: "in-progress",
        progress: 61,
      },
      {
        id: "responsive-01",
        title: "Cek tampilan mobile",
        description: "Memastikan komponen tetap rapi di layar kecil.",
        status: "upcoming",
        progress: 20,
      },
    ],
    activity: "monitor-dev",
    station: "developer",
    position: [5.3, -7.35],
    facing: Math.PI,
    shirt: "#4c86b8",
    accent: "#ffffff",
  },
  {
    id: "syahrina",
    skills: [
      { label: "Mobile App", icon: "dashboard" },
      { label: "Cross Platform", icon: "code" },
      { label: "UI Implementation", icon: "design" },
      { label: "Telemetry View", icon: "telemetry" },
    ],
    isOnline: true,
    onSiteRole: [
      { label: "Mobile Console", icon: "monitor" },
      { label: "App Testing", icon: "diagnostic" },
    ],
    contribution: "Mengembangkan aplikasi mobile untuk memantau status misi dan telemetri dari lapangan.",
    quote: "Aplikasi yang ringan membuat tim tetap terhubung saat berada di lapangan.",
    quoteBy: "Syahrina Alma Fitriana",
    name: "Syahrina Alma Fitriana",
    nrp: "15-2024-142",
    classCode: "DD",
    cohortYear: "2024",
    photo: "",
    role: "Mobile app developer",
    division: "Aplikasi Mobile",
    workstation: "Dinding Monitor Developer 03",
    status: "Aktif",
    activeTaskSummary: "Menguji alur aplikasi mobile dan mencatat hasilnya di monitor developer.",
    hardwareHandled: ["Mobile App Build", "Telemetry View", "Test Device"],
    bio: "Syahrina memastikan aplikasi mobile tetap ringan dan mudah dipakai di lapangan.",
    tasks: [
      {
        id: "screen-01",
        title: "Susun layar telemetri",
        description: "Menyusun layar utama telemetri pada aplikasi mobile.",
        status: "completed",
        progress: 100,
      },
      {
        id: "sync-01",
        title: "Sinkronkan data misi",
        description: "Menghubungkan aplikasi ke data misi terbaru.",
        status: "in-progress",
        progress: 53,
      },
      {
        id: "test-01",
        title: "Uji di perangkat",
        description: "Menguji aplikasi pada perangkat lapangan.",
        status: "upcoming",
        progress: 16,
      },
    ],
    activity: "monitor-dev",
    station: "developer",
    position: [6.7, -7.35],
    facing: Math.PI,
    shirt: "#2a7f97",
    accent: "#ffffff",
  },
  {
    id: "farhan",
    whatsapp: "https://wa.me/6281200000150",
    linkedin: "https://linkedin.com/in/farhan-kamil",
    skills: [
      { label: "Backend API", icon: "server" },
      { label: "Database", icon: "database" },
      { label: "Telemetry Logging", icon: "telemetry" },
      { label: "System Reliability", icon: "code" },
    ],
    isOnline: true,
    onSiteRole: [
      { label: "Backend Reliability", icon: "monitor" },
      { label: "Telemetry Logging", icon: "calibration" },
    ],
    contribution: "Menjaga pipeline data telemetri dan backend command center tetap stabil untuk kebutuhan pemantauan misi.",
    quote: "Sistem yang andal membuat tim bisa fokus pada misi, bukan pada gangguan.",
    quoteBy: "Farhan Kamil Hermansyah",
    name: "Farhan Kamil Hermansyah",
    nrp: "15-2024-150",
    classCode: "BB",
    cohortYear: "2024",
    instagram: "@farhan.k",
    photo: "/assets/team/Farhan.JPG",
    role: "Backend developer",
    division: "Backend & Telemetri",
    workstation: "Dinding Monitor Developer 04",
    status: "Aktif",
    activeTaskSummary: "Menjaga server rack dan memantau log API di monitor paling kanan.",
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
    position: [7.95, -7.35],
    facing: Math.PI,
    shirt: "#e6a817",
    accent: "#2f9e5e",
  },
  {
    id: "zahratu",
    skills: [
      { label: "Technical Writing", icon: "design" },
      { label: "Documentation", icon: "research" },
      { label: "Mission Report", icon: "mission" },
      { label: "Team Coordination", icon: "lead" },
    ],
    isOnline: true,
    onSiteRole: [
      { label: "Technical Documentation", icon: "design" },
      { label: "Report Review", icon: "research" },
    ],
    contribution: "Menyusun dokumentasi teknis dan laporan misi agar setiap keputusan tim tercatat rapi.",
    quote: "Dokumentasi yang baik membuat pekerjaan hari ini bisa diulang besok.",
    quoteBy: "Zahratu Thohiroh Sunanto",
    name: "Zahratu Thohiroh Sunanto",
    nrp: "15-2024-198",
    classCode: "DD",
    cohortYear: "2024",
    photo: "",
    role: "Dokumentasi Teknis",
    division: "Dokumentasi & Publikasi",
    workstation: "Meja Dokumentasi 01",
    status: "Aktif",
    activeTaskSummary: "Menulis catatan uji dan merapikan laporan di meja dokumentasi.",
    hardwareHandled: ["Technical Document", "Test Report", "Laptop"],
    bio: "Zahratu merangkum proses teknis menjadi dokumen yang mudah dibaca ulang.",
    tasks: [
      {
        id: "notes-01",
        title: "Kumpulkan catatan uji",
        description: "Mengumpulkan catatan dari tim mekanis dan software.",
        status: "completed",
        progress: 100,
      },
      {
        id: "report-01",
        title: "Susun laporan misi",
        description: "Menyusun laporan misi dari data uji terbaru.",
        status: "in-progress",
        progress: 57,
      },
      {
        id: "archive-01",
        title: "Arsipkan dokumen",
        description: "Merapikan arsip dokumen per tahap pengujian.",
        status: "upcoming",
        progress: 14,
      },
    ],
    activity: "documentation",
    station: "documentation",
    position: [9.3, 2.2],
    facing: Math.PI / 2,
    shirt: "#4f8f6f",
    accent: "#e46b24",
  },
  {
    id: "daniel",
    skills: [
      { label: "Media Documentation", icon: "design" },
      { label: "Photo & Video", icon: "research" },
      { label: "Content Editing", icon: "monitor" },
      { label: "Mission Journal", icon: "mission" },
    ],
    isOnline: true,
    onSiteRole: [
      { label: "Media Coverage", icon: "design" },
      { label: "Documentation Log", icon: "research" },
    ],
    contribution: "Mendokumentasikan proses pengujian dan menyiapkan materi publikasi tim.",
    quote: "Momen pengujian yang tercatat membuat cerita tim lebih meyakinkan.",
    quoteBy: "Daniel Febrian S",
    name: "Daniel Febrian S",
    nrp: "152024006",
    classCode: "AA",
    cohortYear: "2024",
    photo: "",
    role: "Dokumentasi Media",
    division: "Dokumentasi & Media",
    workstation: "Meja Dokumentasi 02",
    status: "Aktif",
    activeTaskSummary: "Menyeleksi foto dan video pengujian di meja dokumentasi.",
    hardwareHandled: ["Camera Kit", "Media Archive", "Laptop"],
    bio: "Daniel merekam proses lapangan menjadi materi dokumentasi yang siap dipakai.",
    tasks: [
      {
        id: "shoot-01",
        title: "Dokumentasikan uji",
        description: "Merekam foto dan video saat sesi pengujian.",
        status: "completed",
        progress: 100,
      },
      {
        id: "select-01",
        title: "Seleksi materi",
        description: "Memilih materi terbaik untuk laporan dan publikasi.",
        status: "in-progress",
        progress: 44,
      },
      {
        id: "publish-01",
        title: "Susun materi publikasi",
        description: "Menyiapkan materi publikasi bersama tim dokumentasi.",
        status: "upcoming",
        progress: 22,
      },
    ],
    activity: "documentation",
    station: "documentation",
    position: [9.3, 5],
    facing: Math.PI / 2,
    shirt: "#6f7d45",
    accent: "#ffffff",
  },
];
