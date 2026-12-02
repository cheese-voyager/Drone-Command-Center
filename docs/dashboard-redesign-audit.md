# Audit Frontend dan Rencana Redesign Dashboard ASTRA VERSA

Tanggal audit: 2026-12-02. Cabang: `riezky`. Semua nama file dan perilaku di
dokumen ini diverifikasi langsung dari `web/src/`. Belum ada implementasi yang
diubah pada tahap ini.

Baseline sebelum redesign: `npx vitest run` lulus 67 tes di 17 berkas,
`npx tsc -b` tanpa error.

---

## 1. Peta repository frontend

| Area | Lokasi | Catatan |
|---|---|---|
| Entry | `main.tsx`, `App.tsx` | `main.tsx` mengimpor `leaflet.css`, `styles/globals.css`, `styles/layout.css` secara global. `App.tsx` menulis `data-theme` ke `<html>` dan `meta theme-color`. |
| Routing | `routes/index.tsx` | `/` ke `/home` (landing, lazy). `AppLayout` membungkus 10 rute dashboard. `DetailLayout` membungkus 9 rute `/detail/*`. `/history` dialihkan ke `/drop?tab=riwayat`. |
| Landing | `pages/LandingPage.tsx`, `pages/landing/**` | `hud/` (CommandHud, LayerSidebar, LanguageSwitch, icons), `scene/` (core, entities, shared, worlds/overview, worlds/mission), `landing.css`, `LandingLabScreen.tsx`. |
| Lab (milik landing) | `pages/detail/lab/**` | Diimpor oleh `pages/landing/LandingLabScreen.tsx` beserta `lab.css`. Bukan halaman detail dashboard. |
| Shell dashboard | `components/layout/` | `AppLayout`, `Topbar`, `Sidebar`, `PageHeader`, `ConnectionBadge`, `ConnectionStatus`, `DetailLayout`, `DroneProvider`. |
| Halaman dashboard | `pages/*.tsx` | Dashboard, Map, DropControl, ThrusterTest, Battery, Seed, FlightHistory, Video, Weather, Settings, NotFound. |
| Halaman detail | `pages/detail/*.tsx` | Status, Map, Drop, Thruster, Battery, Seed, Video, Weather, Flight. Diekspor ulang lewat `DetailPages.tsx`. |
| State | `store/` | `droneStore` (status, history maks 1800 sampel, drops, koneksi, `send`), `settingsStore` (persist `drone-settings`, tema, URL, kredensial tanpa password), `flightLogStore` (sesi terbang di localStorage). |
| Hooks | `hooks/` | `useDroneStatus` (klien MQTT global + deteksi basi 3 dtk + retry 3 dtk), `useStatusSnapshot` (GET /status untuk detail), `useDropHistory`, `useFlightLogRecorder`, `useWeather` (BMKG), `useBackendUrl`, `useWebGLSupport`. `useLandingCamera`, `useMissionPlayback`, `useMissionSimulation` hanya dipakai landing. |
| REST | `api/client.ts`, `api/endpoints.ts` | `api()` dengan `ApiError`, `fetchStatus`, `fetchDrops`, `fetchMqttInfo`, `fetchDebugMavlink`, `apiCommand`. |
| MQTT | `api/droneMqtt.ts` | `GET /mqtt`, lalu MQTT lewat WebSocket `ws_port`. Topik `status`, `online`, `drop_event`, `response`. Perintah: `drop`, `drop-config`, `seed-load`, `battery`, `thruster-test`, `thruster-stop` dengan `request_id` dan timeout 5 dtk. |
| WebSocket `/ws` | `api/websocket.ts`, `hooks/useWebSocket.ts` | `watchStatus` dan `useWebSocketFallback` ada, tetapi tidak diimpor di mana pun. Fallback `/ws` belum tersambung. |
| BMKG | `api/bmkg.ts`, `utils/weather.ts` | Prakiraan dan penilaian risiko slot (`assessSlot`). |
| Grafik | `components/charts/LineChart.tsx`, `BarChart.tsx` | SVG buatan sendiri, tanpa library. Warna lewat prop `color` (CSS var). |
| Peta | `components/map/` | react-leaflet + tile OSM. `DroneMap` menampilkan "Belum ada posisi GPS" bila `center` null. |
| Ekspor | `utils/reports.ts`, `utils/download.ts` | PDF (jspdf) dan Excel (xlsx) untuk penerbangan, drop, baterai, benih. |
| 3D | `three@0.169`, `@react-three/fiber@8.18`, `@react-three/drei@9.122` | Sudah terpasang. Di luar landing dan lab, belum ada Canvas di dashboard. |
| Tes | `web/tests/` | Tes yang menyentuh dashboard: `detailMode.test.tsx`, `detailViews.test.tsx`, `BatteryGauge.test.tsx`, `charts.test.tsx`, `WeatherCard.test.tsx`, `WeatherOverlay.test.tsx`. |

---

## 2. Identitas visual aktual landing page

Sumber: `pages/landing/landing.css`, warna material di `scene/worlds/**`,
`docs/landing-page-design.md`.

**Palet (token `.lp3d`)**

| Token | Nilai | Peran |
|---|---|---|
| `--lp-bg` | `#eaf3e6` | Latar hijau pucat |
| `--lp-text` | `#162b23` | Teks utama, hijau sangat tua |
| `--lp-muted` | `#4f6b60` | Teks sekunder |
| `--lp-green` | `#2f9e5e` | Vegetasi, status positif |
| `--lp-orange` | `#e46b24` | Aksen drone dan penanda misi |
| `--lp-cyan` | `#2a7f97` | Air, label kecil |
| `--lp-line` | `rgba(33, 94, 74, 0.22)` | Garis tipis kehijauan |
| `--lp-panel` | `rgba(255, 255, 255, 0.86)` | Panel HUD |

Warna dunia 3D: sage `#83ad66` sampai `#4c9f5d`, krem tanah `#d5ddc6` dan
`#edf2df`, kayu `#8c704a`, air `#59b4c6`, langit gradasi `#c7e1f0` ke `#f5f3dc`.

**Tipografi**: Chakra Petch 800 untuk judul (clamp 32 sampai 68 px), Inter 700
dan 800 untuk teks HUD, label mikro 8 sampai 10 px huruf kapital dengan tracking
0.2 sampai 0.32em. JetBrains Mono dan Instrument Serif dimuat di `globals.css`
tetapi tidak dipakai landing.

**Bentuk**: radius panel 14 dan 18 px, pill 999 px untuk tombol mode, 7 px untuk
elemen kecil. Bayangan selalu bernuansa hijau tua `rgba(22, 43, 35, …)`, bukan
hitam. Blur 14 px hanya di 2 elemen HUD.

**Suasana**: terang, alami, low-poly flat shading, kamera isometrik tetap, tanpa
mode gelap. Gerak: transisi 0.18 dtk dan T1, ada `prefers-reduced-motion`.

---

## 3. Perbedaan landing dan dashboard

| Aspek | Landing | Dashboard sekarang (`styles/variables.css`) |
|---|---|---|
| Konsep | Digital twin alami, terang | "Tactical HUD" gelap |
| Latar | `#eaf3e6` | `#05090e` (gelap), `#eef2f8` (terang, biru keabuan) |
| Aksen | Oranye `#e46b24` | Cyan neon `#2de2e6` (gelap), `#0a8f95` (terang) |
| Status | Hijau landing | `--ok #3ddc97`, `--warn #ffb020`, `--error #ff4560`, `--info #5aa9ff` |
| Bayangan | Hijau tua lembut | Hitam `rgba(0,0,0,0.22)` |
| Default tema | Terang (tetap) | Gelap (`settingsStore`, skrip di `index.html`) |
| Tipografi | Chakra Petch 800 untuk judul | Chakra Petch 600 di h1 sampai h4, Inter 14 px |

Kesimpulannya, dashboard tidak memakai satu pun warna landing. Cyan neon di
dashboard termasuk pola yang dilarang di brief.

---

## 4. Masalah layout dan UX dashboard saat ini

### 4.1 Pola template yang berulang
- Semua 10 halaman memakai susunan yang sama: `PageHeader` (judul, deskripsi
  panjang, `page-stats`, `source`, `legend`, aksi), lalu `LiveDroneStrip`, lalu
  `fit-2col` atau `fit-3col` berisi `Card`. Fungsi tiap halaman tidak tercermin
  pada komposisinya.
- Data yang sama muncul dua sampai tiga kali di satu layar. Di `/battery`,
  persentase baterai ada di `page-stats`, `LiveDroneStrip`, `BatteryGauge`, dan
  `metric` di kartu yang sama.
- `source` ("MQTT status · telemetri browser") dan `legend` ditampilkan di
  halaman tanpa grafik. Ini informasi developer, bukan kebutuhan operator.
- Status koneksi tampil di tiga tempat: `ConnectionBadge` di topbar, footer
  sidebar, dan `LiveDroneStrip`.

### 4.2 Dashboard utama (`DashboardPage.tsx`)
- 13 blok berukuran seragam: 5 `Stat`, peta, motor, drop, `SeedCounter`,
  `FlightTimeEstimate`, `ImuAttitude`, daya, cuaca. Tidak ada titik fokus.
- Tombol drop, satu-satunya aksi misi, hanya muncul sebagai kartu kecil di baris
  bawah.
- Belum ada representasi drone. Kondisi fisik (attitude, motor, hopper) terpecah
  ke kartu terpisah.

### 4.3 Halaman detail
- Isinya tumpukan `Card` vertikal dengan `MissionPlannerGroups` ditempel di
  bawah semua halaman.
- Ada kartu placeholder berisi "-" dengan meta "Belum tersedia dari endpoint":
  Konfigurasi paket, Konfigurasi servo, Konfigurasi drop aktif, Konfigurasi
  benih, Metadata kamera, Riwayat perintah tes.

### 4.4 Bug dan celah yang ditemukan (pre-existing)

| No | Lokasi | Masalah |
|---|---|---|
| B1 | `components/layout/DetailLayout.tsx` | Tombol kembali mengarah ke `/peta`, `/baterai`, `/benih`, `/cuaca`. Rute itu tidak ada (yang benar `/map`, `/battery`, `/seed`, `/weather`), jadi berakhir di 404. `tests/detailMode.test.tsx` baris 105 justru mengunci `href="/baterai"`. |
| B2 | `pages/detail/ThrusterDetail.tsx` | Saat `status` null (offline), "Tes motor" tampil `DIIZINKAN`. Ini status palsu. |
| B3 | `DashboardPage.tsx`, `BatteryPage.tsx` | `BatteryGauge percent={… ?? 0}` menampilkan `0%` saat belum ada data. Baterai terlihat habis padahal datanya tidak ada. |
| B4 | `pages/detail/StatusDetail.tsx` | Label "Phase" menampilkan nilai `gps_fix`. |
| B5 | `components/drop/DropButton.tsx` | Tidak disabled saat `!status.connected`, padahal `docs/web-design.md` §5.5 mewajibkannya. Backend tetap menolak. |
| B6 | `components/thruster/ThrusterTestForm.tsx` | Tidak ada centang "baling-baling sudah dilepas" dan peringatan `drone_armed` di form, padahal §5.5 mewajibkannya. Backend tetap menolak saat armed. |
| B7 | `components/thruster/EmergencyStopButton.tsx` | `disabled={busy}` selama perintah terkirim. §5.5 menyebut tombol ini tidak pernah disabled. |
| B8 | `pages/SettingsPage.tsx` | Tombol "Simpan" hanya menampilkan "Tersimpan". Nilai sudah tersimpan per ketikan, dan `useDroneStatus` (effect `[]`) tidak menyambung ulang saat URL berubah. |
| B9 | `utils/constants.ts` | `ERROR_TEXT` tidak dipakai. Form menampilkan kode mentah seperti `drone_armed`. |
| B10 | `pages/FlightHistoryPage.tsx` | Hapus riwayat memakai `window.confirm`, bukan `ConfirmDialog`. |
| B11 | `api/websocket.ts`, `hooks/useWebSocket.ts` | Fallback `/ws` ada tetapi tidak tersambung. |

B1 sampai B4 adalah masalah tampilan, jadi diperbaiki dalam redesign. B5 sampai
B7 menyentuh perilaku keselamatan dan butuh keputusan (lihat bagian 11). B8
sampai B11 dicatat saja, di luar lingkup redesign kecuali disetujui.

---

## 5. Komponen yang dapat dipakai ulang apa adanya

Logika dan data dipertahankan. Paling jauh hanya kelas CSS yang berubah.

- Data: seluruh `api/`, `store/`, `hooks/` (kecuali yang khusus landing),
  `types/`, `utils/` (format, geo, flight, dropStats, weather, reports, download,
  constants).
- `components/layout/DroneProvider.tsx`, `ConnectionStatus.tsx` (logika status
  `LIVE/STALE/CONNECTING/OFFLINE/ERROR` sudah jujur dan teruji).
- `components/ui/Modal.tsx`, `ConfirmDialog.tsx` (Escape dan klik luar sudah
  menutup), `Toast.tsx`, `Slider.tsx`, `Input.tsx`, `Spinner.tsx`.
- `components/map/*`: DroneMap, DroneMarker, DropMarkers, FlightPath,
  SiteMarker, WeatherMarker.
- `components/charts/LineChart.tsx`, `BarChart.tsx`: empty state sudah ada,
  cukup ganti token warna.
- `components/drop/DropButton.tsx`, `components/thruster/EmergencyStopButton.tsx`:
  alur kirim, toast, dan konfirmasi dipertahankan.
- `components/video/LiveVideo.tsx`: error state dan coba lagi sudah ada.
- `components/detail/DetailPrimitives.tsx`, `MissionPlannerGroups.tsx` (parser
  data dipertahankan, tampilan ditata ulang).
- `components/weather/WeatherCard.tsx`, `WeatherOverlay.tsx`.

## 6. Komponen yang dirombak total

| Komponen | Alasan |
|---|---|
| `AppLayout`, `Topbar`, `Sidebar` | Struktur navigasi dan status baru. Status koneksi disatukan di satu tempat. |
| `PageHeader` | Diganti header ringkas per halaman. `source`, `legend`, dan `page-stats` yang duplikat dihapus dari tampilan operator. |
| `LiveDroneStrip` | Diganti ringkasan telemetri tunggal yang menyatu dengan model drone. |
| `ui/Card`, `ui/Stat` | Disederhanakan. Tidak semua blok harus berbentuk kartu. |
| `telemetry/*` (BatteryGauge, AltitudeCard, GpsStatusCard, ImuAttitude, VoltageCurrentCard, FlightTimeEstimate) | Visual baru. BatteryGauge harus bisa menampilkan "tidak ada data". |
| `DropConfigForm`, `SeedLoadForm`, `BatteryForm`, `ThrusterTestForm`, `SeedCounter` | Logikanya dipertahankan, tetapi pembungkus `<Card>` bawaannya dilepas supaya tidak menjadi kartu di dalam kartu pada layout baru. |
| `DetailLayout` | Header baru. Link B1 diperbaiki. |
| Semua halaman di `pages/*.tsx` dan `pages/detail/*.tsx` (kecuali `lab/`) | Komposisi baru per fungsi. |
| `styles/globals.css` (bagian dashboard), `styles/layout.css` | Diganti stylesheet dashboard yang di-scope (bagian 9). |
| Baru: `components/drone3d/` | Model drone dari CAD (bagian 10). |

---

## 7. File yang akan diubah

- `src/components/layout/AppLayout.tsx`, `Topbar.tsx`, `Sidebar.tsx`,
  `PageHeader.tsx`, `ConnectionBadge.tsx`, `DetailLayout.tsx`
- `src/components/ui/Card.tsx`, `Stat.tsx`, `Button.tsx` (kelas saja)
- `src/components/telemetry/*.tsx`
- `src/components/drop/*.tsx`, `seed/*.tsx`, `battery/BatteryForm.tsx`,
  `thruster/ThrusterTestForm.tsx` (lepas pembungkus Card, logika tetap)
- `src/components/detail/*.tsx` (tampilan)
- `src/pages/DashboardPage.tsx`, `MapPage.tsx`, `DropControlPage.tsx`,
  `ThrusterTestPage.tsx`, `BatteryPage.tsx`, `SeedPage.tsx`,
  `FlightHistoryPage.tsx`, `VideoPage.tsx`, `WeatherPage.tsx`,
  `SettingsPage.tsx`, `NotFoundPage.tsx`
- `src/pages/detail/StatusDetail.tsx`, `MapDetail.tsx`, `DropDetail.tsx`,
  `ThrusterDetail.tsx`, `BatteryDetail.tsx`, `SeedDetail.tsx`,
  `VideoDetail.tsx`, `WeatherDetail.tsx`, `FlightDetail.tsx`
- `src/styles/globals.css` (hanya penghapusan aturan khusus dashboard setelah
  pindah; base layer tetap), `src/styles/layout.css`
- Baru: `src/styles/dashboard.css`, `src/components/drone3d/*`
- `index.html`: `theme-color` awal (hanya meta)
- Tes: `tests/detailMode.test.tsx`, `tests/detailViews.test.tsx` mengikuti
  teks dan link baru

## 8. File yang tidak boleh disentuh

- `src/pages/LandingPage.tsx`
- `src/pages/landing/**` (termasuk `landing.css`, `hud/`, `scene/`,
  `LandingLabScreen.tsx`)
- `src/pages/detail/lab/**` (termasuk `lab.css`)
- `src/hooks/useLandingCamera.ts`, `useMissionPlayback.ts`,
  `useMissionSimulation.ts`
- `src/i18n/**`, `src/data/**` (konten landing dan lab)
- `public/logo.png`, `public/fonts/**`, `src/assets/icons/Logo.png`
- Di `styles/globals.css`: blok `@font-face`, reset `*`, `html/body/#root`,
  `body`, `a`, `h1-h4`, `p`, `:focus-visible`, `button:not([class])`. Landing
  mewarisi semua ini (lihat bagian 9).
- Di `styles/variables.css`: nilai `:root` dan `[data-theme="light"]`, karena
  `:focus-visible` di landing membaca `--primary` dari sini.
- `tests/landingCommandCenter.test.tsx`, `tests/landingLabScreen.test.tsx`,
  `tests/i18n.test.ts`, `tests/missionFlight.test.ts`
- Seluruh `backend/`, `contracts/`, `api/droneMqtt.ts` (kontrak topik dan
  perintah), `api/endpoints.ts`, logika di `store/` dan `hooks/`

Cek wajib sebelum setiap commit:

```
git diff --stat HEAD -- web/src/pages/LandingPage.tsx web/src/pages/landing web/src/pages/detail/lab web/src/i18n web/src/data
```

Output harus kosong.

---

## 9. Mengisolasi styling dashboard

**Temuan penting**: CSS di Vite bersifat global begitu dimuat. Mengimpor CSS
dari komponen dashboard tidak mengisolasinya, karena setelah pengguna membuka
`/dashboard` lalu kembali ke `/home`, CSS dashboard tetap aktif. Isolasi harus
lewat selector, bukan lewat lokasi import.

Saat ini landing mewarisi dari `globals.css`: `@font-face`, `box-sizing`,
`body` (latar `var(--bg)`, Inter 14 px), `h1-h4` (Chakra Petch 600), `p`, `a`
(warna `--primary`), `:focus-visible` (outline `var(--primary)`), dan
`button:not([class])`. Fallback `Suspense` landing juga memakai kelas `.empty`.

Strategi:

1. **Root scope.** `AppLayout` dan `DetailLayout` diberi kelas akar `av-app`.
   Semua token dan aturan baru ditulis di bawah `.av-app` dalam
   `src/styles/dashboard.css`, misalnya `.av-app .nav {…}`.
2. **Token baru hanya di scope.** Token dashboard didefinisikan di
   `.av-app { … }` dan `[data-theme="dark"] .av-app { … }`. Nilai `:root` di
   `variables.css` tidak diubah, sehingga warna fokus landing tetap sama.
3. **Prefix kelas.** Kelas baru memakai prefix `av-` agar tidak bentrok dengan
   `lp3d-` maupun kelas lama. Kelas lama di `globals.css` dihapus bertahap
   setelah tidak dipakai, kecuali base layer di bagian 8 dan `.empty`.
4. **Elemen di luar scope.** `ToastProvider` dipasang di `main.tsx` di atas
   router, jadi toast dirender di luar `.av-app`. Gaya toast tetap global dengan
   nama kelasnya sendiri, dan nilainya diambil dari token yang ditulis ulang di
   selector toast. Modal dirender inline (tanpa portal), jadi berada di dalam
   scope. Fullscreen dipasang pada elemen di dalam scope (`detail-shell`,
   `map-monitor-shell`), aman.
5. **Tema.** `data-theme` di `<html>` tetap menjadi sumber tunggal. Landing
   memaksa `color-scheme: light` di `.lp3d`, jadi tema dashboard tidak
   memengaruhinya.
6. **Verifikasi.** Screenshot landing (Overview, Misi, Lab, 1440 px dan 390 px,
   reduced motion) diambil sebelum dan sesudah, ditambah cek `git diff` di
   bagian 8 dan tes landing.

---

## 10. Model drone 3D dari CAD

Sumber: `Foto Drone.zip` di root repo (5 render CAD). Bentuknya quadcopter X
gaya F450: 4 lengan berongga dengan dudukan motor, pelat tengah bercelah, tray
bawah, landing gear hitam melengkung tinggi dengan 2 skid karbon dan tutup ujung
oranye, dan seeder berupa hopper kotak, 2 pipa melengkung yang menyatu (Y) ke
drum rotor 2 kantong berisi seed ball.

Keputusan pengguna: dimodelkan ulang secepatnya dari render, tanpa file STEP.

- Lokasi: `src/components/drone3d/SeederDrone.tsx` (geometri prosedural three
  dan R3F, flat shading agar senada dengan low-poly landing) dan
  `DroneStage.tsx` (Canvas, cahaya, kamera tetap).
- Proporsi dari render, tanpa dimensi nyata. Ditandai di kode sebagai
  `shortcut: proporsi dari render CAD, ganti dengan GLB bila STEP tersedia`.
- Data yang menggerakkan model, semuanya dari `droneStore.status`:
  `pitch/roll/yaw` ke attitude, `motors[].percent` ke kecepatan putar rotor,
  `seed.remaining/loaded` ke jumlah bola di hopper, `armed` ke penanda lengan.
- Offline atau `status` null: model statis berwarna netral, tanpa rotasi atau
  putaran rotor, dengan label "Tidak ada telemetri". Tidak ada animasi idle yang
  meniru drone hidup.
- `prefers-reduced-motion`: rotor tidak berputar, attitude langsung tanpa
  interpolasi.
- Fallback: `useWebGLSupport` dan error boundary. Bila WebGL gagal, tampilkan
  ringkasan teks tanpa gambar pengganti.
- Kamera tanpa kontrol manual di dashboard utama, agar tidak mengganggu
  monitoring.
- Satu Canvas per halaman, hanya di halaman yang membutuhkannya.

---

## 11. Fitur yang wajib dipertahankan

**Global**
- Tombol stop darurat selalu terlihat di shell, tanpa konfirmasi, mengirim
  `thruster-stop`, dengan toast sukses atau gagal.
- Status `armed` dan `disarmed`, status backend dan Pixhawk, jam lokal.
- Toggle tema terang dan gelap (persist di `drone-settings`).
- Navigasi ke semua rute dan tautan "Keluar ke Home" ke `/home`.
- Banner error, backend offline, dan data basi.
- Drawer navigasi di layar kecil.

**Per halaman**

| Rute | Fitur |
|---|---|
| `/dashboard` | Mode, baterai, GPS, ketinggian, kecepatan, heading, tegangan dan arus, peta langsung dengan auto-center dan penanda ITENAS, output 4 motor, tombol drop dengan konfirmasi, ringkasan benih, estimasi waktu terbang, attitude IMU, daya (mAh, arus rata-rata), cuaca BMKG 6 slot, tautan ke detail. |
| `/map` | Peta dengan drone, jejak, titik drop, penanda cuaca, skala, toggle overlay cuaca, toggle grafik ketinggian dan kecepatan, layar penuh, ekspor PDF dan Excel. |
| `/drop` | Tab Kontrol dan Riwayat (`?tab=riwayat`), form konfigurasi drop, 4 cek kesiapan, ringkasan benih, eksekusi drop dengan konfirmasi, drop terakhir, panel riwayat dan ekspor. |
| `/thruster` | Form tes (target seeder, motor 1 sampai 4, semua motor, thrust maks 30% untuk motor, durasi 0.5 sampai 10 dtk), peringatan keselamatan, urutan aman, output motor dan PWM, stop darurat. |
| `/battery` | Gauge, kapasitas, terpakai, sisa, estimasi, form ganti baterai, tegangan dan arus, 3 grafik riwayat, ekspor PDF dan Excel. |
| `/seed` | Ringkasan benih, form muat benih, grafik komposisi, data pendukung, ekspor PDF dan Excel. |
| `/flights` | Daftar sesi (termasuk sesi live), pilih sesi dengan keyboard, detail sesi, koordinat awal dan akhir, grafik, hapus riwayat dengan konfirmasi. |
| `/video` | Stream MJPEG, error state, coba lagi. |
| `/weather` | Kartu cuaca, tabel semua slot dengan status risiko, catatan risiko, muat ulang, tautan ke pengaturan, banner koordinat tidak valid dan lokasi default. |
| `/settings` | API URL, kredensial MQTT, broker host, info koneksi MQTT dan topik, lokasi cuaca manual dengan validasi koordinat. |
| `/detail/*` | Header dengan status koneksi, waktu pembaruan, tautan kembali dan terkait, layar penuh, ekspor (peta), `MissionPlannerGroups`, seluruh isi tiap detail. Tetap dapat dibuka langsung tanpa shell utama. |

**Keselamatan (tidak boleh melemah)**
- `ConfirmDialog` sebelum drop.
- Batas thrust motor 30% (`MOTOR_TEST_MAX_PERCENT`) di slider.
- Tombol perintah dinonaktifkan selama `busy`.
- Peringatan lepas baling-baling di halaman thruster.

---

## 12. Risiko redesign terhadap fungsi yang ada

| Risiko | Mitigasi |
|---|---|
| CSS dashboard bocor ke landing | Scope `.av-app` (bagian 9), cek `git diff`, screenshot sebelum dan sesudah. |
| Mengganti `--primary` di `:root` mengubah warna fokus landing | Token baru hanya di `.av-app`. |
| Kehilangan fitur saat menyusun ulang halaman | Checklist bagian 11 dipakai per halaman saat review. |
| Kartu di dalam kartu karena form membungkus dirinya dengan `Card` | Lepas pembungkus di komponen form, layout yang menentukan wadah. |
| Canvas 3D membebani perangkat lapangan | Satu Canvas, `frameloop="demand"` saat offline, DPR dibatasi, fallback tanpa WebGL. |
| Tes yang mengunci teks dan link lama (`detailMode`, `detailViews`) | Tes diperbarui bersamaan. Link `/baterai` di tes diganti dengan rute yang benar. |
| Leaflet salah ukuran setelah layout berubah | `DroneMap` sudah memakai `ResizeObserver`. Tetap dicek di tiap breakpoint. |
| Mode gelap tanpa padanan di landing | Turunkan dari palet yang sama (hijau tua, tanah) dan cek kontras AA di kedua tema. |
| Fullscreen detail dan peta | Elemen target tetap di dalam scope dan dites manual. |

---

## 13. Rencana implementasi

Setiap fase diakhiri `npx tsc -b`, `npx vitest run`, cek `git diff` landing,
dan pengecekan visual. Kode hanya ditulis setelah proposal visual (fase 1)
disetujui.

**Fase 0. Pengaman**
- Simpan screenshot landing sebagai pembanding. Catat baseline tes (67 lulus).

**Fase 1. Proposal visual untuk disetujui** (belum menulis kode aplikasi)
- Design read, dial, token warna terang dan gelap, tipografi, radius, dan
  sketsa komposisi tiap halaman. Disajikan sebagai halaman pratinjau terpisah.

**Fase 2. Fondasi**
- `styles/dashboard.css` dengan token `.av-app`, kelas akar di `AppLayout` dan
  `DetailLayout`, primitive baru (`Card`, `Stat`, tombol, field).

**Fase 3. Shell**
- `AppLayout`, `Topbar`, `Sidebar` baru. Status koneksi tunggal, stop darurat
  selalu terlihat, drawer mobile.

**Fase 4. Model drone**
- `components/drone3d/` dengan perilaku offline, reduced motion, dan fallback.

**Fase 5. Dashboard utama**
- Komposisi dengan drone sebagai pusat: telemetri dan aksi drop di sekitar
  model, peta sebagai konteks posisi.

**Fase 6. Halaman operasi**
- `/map` (peta penuh layar sebagai kanvas utama), `/drop` (alur cek kesiapan,
  lalu eksekusi), `/thruster` (zona keselamatan terpisah dari form).

**Fase 7. Halaman sistem**
- `/battery`, `/seed`, `/flights`, `/video`, `/weather`, `/settings`,
  `NotFound`.

**Fase 8. Halaman detail**
- `DetailLayout` dan 9 halaman detail. Perbaiki B1 sampai B4. Placeholder "-"
  diganti satu baris keterangan bahwa data belum dikirim backend.

**Fase 9. Pembersihan dan verifikasi**
- Hapus aturan dashboard lama dari `globals.css` dan `layout.css`, sisakan base
  layer. Perbarui tes. Klik setiap kontrol di kedua tema pada 1440, 1024, 768,
  dan 390 px, lalu catat hasilnya. Jalankan Delivery Gate antislop.

---

## 14. Keputusan yang dibutuhkan dari pemilik

1. **B5 sampai B7 (keselamatan).** Apakah UI ikut menegakkan aturan
   `docs/web-design.md` §5.5: drop disabled saat Pixhawk terputus, centang
   baling-baling dan blokir tes motor saat armed, serta stop darurat tidak
   pernah disabled? Backend dan kontraknya tidak berubah. Ini hanya validasi di
   sisi UI.
2. **Placeholder "Belum tersedia dari endpoint".** Hapus kartunya, atau
   ganti dengan satu baris keterangan?
3. **Default tema.** Dashboard sekarang default gelap. Karena identitas landing
   terang, apakah default dashboard menjadi terang (gelap tetap tersedia)?
