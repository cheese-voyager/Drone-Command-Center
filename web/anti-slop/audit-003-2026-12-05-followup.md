# Followup audit antislop 003: Interactive 3D Digital Twin (Tahap 11C)

Semua perubahan putaran ini memakai Edit/Write (R-33). Bash hanya untuk membaca, grep, tes, build, dan skrip uji di scratchpad.

| No | Status | Perbaikan |
|---|---|---|
| 1 | Selesai | Review R-33: file yang dulu diubah lewat skrip (DroneViewer, CadModel, SeederDrone, SeedBalls, DroneStage, DashboardPage, WidgetGrid, overview.css, sceneMode) dibaca ulang utuh. Tidak ada sisa salah ganti, duplikasi, atau kode yatim. Kurung CSS seimbang (200/200). Cleanup listener WidgetGrid lengkap (pointermove, pointerup, pointercancel, blur, rAF). Satu-satunya isi yang salah secara makna adalah animasi rotor; sudah dihapus (lihat 6). |
| 2 | Selesai | Toolbar Inspect: setiap tombol punya label terlihat di bawah ikon (Putar, X-ray, Urai, Perbesar, Perkecil, Reset, Penuh). Nama aksesibel memuat teks yang terlihat. Target sentuh 44 px atau lebih di seluler, dan pemisah disembunyikan. `role="toolbar"` diganti `group` karena navigasi panah ala toolbar tidak ada. "Selesai" bernama "Selesai, kembali ke mode Monitor". |
| 3 | Selesai | `MOTOR_LAYOUT_VERIFIED = false`: tidak ada data motor yang ditempel ke lengan. Judul panel netral ("Lengan"). M1 sampai M4 tampil sebagai daftar dengan catatan "belum diverifikasi". Pemilih M1 sampai M4 dan label 3D disembunyikan. Klik lengan hanya menyorot lengan itu. Gauge cincin (`ArmLoadRing.tsx`) dihapus. Penggantinya `ArmMotorTag` (label DOM "M1 52%" dengan bar tipis) yang hanya aktif bila flag diubah menjadi true. |
| 4 | Selesai | Warna aksen sorotan disimpan di state dan diperbarui oleh MutationObserver pada `data-theme`, `class`, dan `style` di `<html>`, serta `prefers-color-scheme`. Kanvas digambar ulang saat aksen berubah. Uji browser: komponen tetap terpilih, tema diganti; tanpa interaksi apa pun garis memakai aksen gelap (residu 2 vs 71). |
| 5 | Disetujui | Tombol "Drop sekarang" tetap disembunyikan saat Inspect di seluler. Uji: Stop darurat terlihat dan Selesai terlihat saat Inspect seluler; Selesai mengembalikan kepala misi. |
| 6 | Selesai | Animasi rotor dihapus total (tipe `RotorRun`, prop, state DroneStage, pivot dan `useFrame` di CadModel). Repo tidak punya firmware maupun telemetri stepper ESP32 (`iot/firmware` hanya README; `docs/rotary-chamber-integration-gap.md`). Panel Rotary chamber kini berisi: Posisi rotor "Tidak dilaporkan", Perintah drop terakhir (jam), dan catatan bahwa drop adalah perintah Pixhawk, bukan bukti rotor berputar. Thrust dan durasi tidak lagi dipakai. Tampilan urai diberi catatan "ilustratif: jarak antarbagian bukan posisi assembly CAD". |
| 7 | Selesai | Tombol Perbesar dan Perkecil untuk pointer halus. Disembunyikan di layar sentuh dan di lebar 760 px atau kurang; di sana zoom memakai cubit, roda, atau +/-. |
| 8 | Sebagian | Garis tepi sorotan dihitung di muka: satu mesh per 16 ms mulai 120 ms setelah masuk Inspect, jadi hover pertama tidak tersendat. Performa di GPU asli tetap belum diukur. |
| 9 | Selesai | Garis sorotan bagian luar kini memakai depthTest (tepi tersembunyi tidak digambar), opasitas 0.85 saat terpilih dan 0.45 saat hover. Hanya rotary chamber (di dalam cangkang) yang tetap digambar tembus. |

Bonus: pembungkus `role="img"` di DroneViewer dilepas saat Inspect, karena isinya interaktif dan namanya sudah dipegang grup di DroneStage.

Verifikasi:
- tsc bersih, eslint 0 error (8 peringatan lama), vitest 171/171, vite build OK, chunk index tanpa WebGLRenderer.
- Chrome (SwiftShader): 11C 66/66 (terang, gelap, seluler 390 sentuh, tablet dengan reduced motion), regresi 11B 71/71, regresi 11A 66/66.
- `__qaCommands` tetap 0: tidak ada perintah hardware dari 3D.

Risiko tersisa:
- Saat `MOTOR_LAYOUT_VERIFIED` diubah menjadi true, jalur label 3D baru teruji di unit test, belum dilihat di browser.
- Uji warna tema memakai SwiftShader, bukan GPU asli.
