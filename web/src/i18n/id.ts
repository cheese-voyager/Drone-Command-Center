import type { LandingDictionary } from "./types";

export const id: LandingDictionary = {
  meta: {
    title: "ASTRA VERSA — Command Center Reboisasi",
    description: "Digital twin lahan reboisasi dengan telemetri misi drone secara langsung.",
    htmlLang: "id",
  },
  foundation: {
    loading: "Memuat command center...",
    sceneLabel: "Pemandangan digital twin lahan dengan drone dan telemetri",
    languageLabel: "Bahasa",
  },
  scene: {
    brand: {
      name: "Astra Versa",
      tagline: "COMMAND CENTER",
    },
    intro: {
      label: "Command center Astra Versa aktif",
      title: "Sistem siap",
      skip: "Lewati intro",
    },
    livePrefix: "LIVE",
    telemetry: {
      label: "Telemetri misi",
      metrics: {
        battery: "Baterai",
        altitude: "Ketinggian",
        speed: "Kecepatan",
        wind: "Angin",
        seeds: "Benih",
        signal: "Sinyal",
      },
    },
    mission: {
      label: "Alur misi",
      phaseLabel: "PHASE MISI",
    },
    assets: {
      label: "Daftar tim",
      detectedSuffix: "TERDAFTAR",
    },
    lab: {
      label: "Laboratorium",
      hoverHint: "Klik pekerja untuk melihat detail",
      detail: {
        heading: "Detail Pekerja",
        status: "Status Aktif",
        workstation: "Lokasi Meja Kerja",
        hardware: "Perangkat / Modul Drone",
        tasks: "Daftar Tugas",
        close: "Tutup / Kembali ke Tampilan Lab",
        taskStatus: {
          completed: "Selesai",
          inProgress: "Sedang Dikerjakan",
          upcoming: "Berikutnya",
        },
      },
    },
    control: {
      label: "Kontrol tampilan",
      mode: "KAMERA TETAP",
      note: "Sudut kamera dikunci agar Overview dan Misi tetap selaras.",
    },
    legend: {
      label: "Legenda sistem",
      key: "SIGNAL KEY",
      items: [
        {
          title: "Sistem aktif",
          description: "Drone dan sensor dalam kondisi siap.",
        },
        {
          title: "Fokus misi",
          description: "Titik yang sedang dipantau atau jalur drop.",
        },
        {
          title: "Data telemetri",
          description: "Informasi langsung yang ditampilkan di HUD.",
        },
      ],
    },
    guide: {
      label: "Pemandu tur Astra Versa",
      title: "Pemandu misi",
      imageAlt: "Pemandu Astra Versa",
    },
    worker: {
      selectedLabel: "TIM TERPILIH",
      closeLabel: "Tutup detail tim",
    },
    sidebar: {
      label: "Navigasi mode command center",
      open: "Buka navigasi mode",
      close: "Tutup navigasi mode",
    },
    dashboard: {
      label: "Masuk Dashboard",
    },
    fallbackAlt: "Ilustrasi statis digital twin lahan reboisasi dengan drone",
    projectTags: ["Drone seeder", "Pemetaan lahan", "Monitoring langsung"],
    contactEmail: "halo@astraversa.id",
    modes: [
      {
        label: "Overview",
        eyebrow: "Digital twin Astra Versa",
        title: "Command center reboisasi",
        description: "Pantau lahan, drone, dan tim dalam satu tampilan operasional yang terus bergerak.",
        tip: "Scroll ke bawah untuk mengikuti perjalanan drone menuju misi.",
      },
      {
        label: "Misi",
        eyebrow: "Alur misi aktif",
        title: "Setiap langkah terlihat",
        description: "Dari pemetaan sampai laporan, setiap fase misi tampil jelas di satu alur.",
        tip: "Ikuti jalur misi di peta. Kartu telemetri mengikuti phase aktif.",
      },
      {
        label: "Tim",
        eyebrow: "Tim di lahan",
        title: "Tim dan laboratorium",
        description: "Pilih anggota tim untuk membaca tugasnya, lalu buka laboratorium dari tampilan atas.",
        tip: "Klik anggota tim untuk melihat tugas dan posisinya.",
      },
      {
        label: "Kontrol",
        eyebrow: "Kontrol tampilan",
        title: "Sudut kamera tetap",
        description: "Overview dan Misi memakai satu sudut agar jalur dan lingkungan tersambung.",
        tip: "Scroll vertikal untuk mengikuti drone dari Overview menuju Misi.",
      },
      {
        label: "Legenda",
        eyebrow: "Legenda sistem",
        title: "Baca sinyal dengan cepat",
        description: "Warna dan penanda dirancang agar status lahan dibaca dalam sekali lihat.",
        tip: "Hijau menandakan sistem aktif, oranye menandakan fokus misi, biru menandakan data.",
      },
    ],
    phases: ["PETAKAN", "MUAT", "TERBANG", "DROP", "LAPORAN"],
    workers: {
      perakit: {
        name: "Fathan Kairu",
        role: "Insinyur mekanik",
        description: "Merakit rangka dan memasang rotor sebelum misi berangkat.",
        task: "Merakit rangka drone",
      },
      web: {
        name: "Moch Riezky Dwi Kuswanto",
        role: "Pengembang web & aplikasi mobile",
        description: "Membuat dan mengelola website serta aplikasi mobile.",
        task: "Membuat website dan aplikasi mobile",
      },
      checker: {
        name: "Najwa Hikmatyar",
        role: "Teknisi pengecekan drone",
        description: "Mengecek baterai, baling-baling, dan sensor sebelum lepas landas.",
        task: "Mengecek sensor",
      },
      pimpinan: {
        name: "Zakhwa Aliya Maryam",
        role: "Pimpinan Divisi Drone",
        description: "Memberi arahan dan memantau jalannya misi.",
        task: "Mengarahkan misi",
      },
      backend: {
        name: "Farhan Kamil",
        role: "Pengembang backend",
        description: "Mengelola dan memperbarui sistem backend.",
        task: "Mengelola sistem backend",
      },
      benih: {
        name: "Gathan Gairu",
        role: "Desainer UI/UX",
        description: "Mendesain prototipe mekanisme drop dan memetakan titik tanam.",
        task: "Memetakan titik tanam",
      },
    },
  },
};
