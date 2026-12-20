# Design System Dashboard ASTRA VERSA

Fondasi visual dashboard dan halaman detail. Implementasinya ada di
`web/src/styles/dashboard.css` dan `web/src/components/av/`. Landing page tidak
diubah. Dokumen ini adalah turunan dari landing, bukan sebaliknya.

Design read: software ground-control untuk operator reforestasi di lapangan,
bahasa eco-tech industrial yang diturunkan dari dunia low-poly landing.
Dial: **ENERGY 2 / RHYTHM 3 / MOTION 1**.

- ENERGY 2: tegas lewat tipografi dan satu aksen, tanpa dekorasi.
- RHYTHM 3: tiap halaman punya komposisi sesuai fungsinya.
- MOTION 1: hanya transisi state. Monitoring tidak boleh terganggu gerak.

---

## 1. Ekstraksi dari landing

Sumber: `web/src/pages/landing/landing.css`, `hud/icons.tsx`, material di
`scene/worlds/**`.

| Aspek | Nilai di landing | Turunan di dashboard |
|---|---|---|
| Primary | Hijau tua teks `#162b23`, hijau `#2f9e5e` | Forest `#1f4535` untuk aksi utama. Hijau murni disimpan untuk status aman. |
| Secondary | Teal air `#2a7f97` (label kecil, link) | `--av-secondary` dan `--av-link` `#226b80` (versi gelap agar lulus AA) |
| Accent | Oranye drone `#e46b24` | `--av-accent`, satu per layar, untuk drone dan fokus utama |
| Background | `#eaf3e6` | `--av-bg` sama persis |
| Surface | Panel `rgba(255,255,255,0.86)` dan `rgba(248,252,246,0.96)` | `--av-surface #f8fbf5` dan `--av-surface-raised #fff`, solid tanpa blur |
| Teks sekunder | `#4f6b60` | `#465f54` (sedikit digelapkan agar AA di semua surface) |
| Garis | `rgba(33,94,74,0.22)` | `--av-line #c3d4c6` (padanan solid) |
| Tipografi | Chakra Petch 800 untuk judul, Inter 700 dan 800 untuk HUD | Chakra Petch 600 dan 700 (file font yang tersedia hanya sampai 700), Inter untuk teks |
| Label mikro | Inter 800 8 sampai 11 px, kapital, tracking 0.2 sampai 0.32em | `.av-label` 11 px, 700, tracking 0.12em (diturunkan agar tetap terbaca) |
| Spasi | 6, 7, 9, 10, 12, 14, 18, 22 px (tidak bersistem) | Skala kelipatan 4 |
| Radius | 7, 12, 14, 18, 999 px | 4, 8, 12, dan pill hanya untuk titik status dan segmen |
| Shadow | Bernuansa hijau `rgba(22,43,35,…)` | Sama, tiga tingkat, hanya untuk elevasi nyata |
| Ikon | SVG stroke 1.8, ujung bulat, viewBox 24 | Ikon dashboard memakai aturan yang sama |
| Interaksi | Transisi 0.18 dtk, hover berupa wash tipis, aktif ditandai oranye, `prefers-reduced-motion` | `--av-dur-base 180ms`, wash hover, reduced motion menjadi 0 ms |
| Motif | Tepi oranye 2 px di panel hero, timeline segmen (selesai hijau, aktif oranye) | `.av-focal` dan `.av-segments` |
| Objek 3D | Low-poly, flat shading, pencahayaan terang lembut, palet sage dan krem, oranye pada drone | Model drone dashboard (fase berikutnya) memakai flat shading dan cahaya yang sama |

---

## 2. Token semantik

Semua token memakai prefix `--av-` dan hanya didefinisikan di `.av-app`
(terang, default) dan `html[data-theme="dark"] .av-app` (gelap).

| Kelompok | Token |
|---|---|
| Latar dan surface | `--av-bg`, `--av-surface`, `--av-surface-sunken`, `--av-surface-raised`, `--av-overlay` |
| Teks | `--av-text`, `--av-text-2`, `--av-text-disabled`, `--av-text-inverse` |
| Garis | `--av-line` (pemisah), `--av-line-strong` (tepi kontrol, minimal 3:1) |
| Interaktif | `--av-primary`, `-hover`, `-active`, `--av-on-primary`, `--av-link`, `--av-secondary`, `--av-hover-wash`, `--av-selected-wash` |
| Aksen | `--av-accent`, `--av-accent-text` |
| Status | `--av-ok`, `--av-ok-text`, `--av-ok-soft`, `--av-warn`, `--av-warn-edge`, `--av-warn-text`, `--av-warn-soft`, `--av-danger`, `--av-danger-hover`, `--av-on-danger`, `--av-danger-text`, `--av-danger-soft`, `--av-online`, `--av-offline`, `--av-offline-text`, `--av-info` |
| Grafik | `--av-chart-1` sampai `--av-chart-4`, `--av-chart-grid`, `--av-chart-axis` |
| Fokus | `--av-focus` |
| Bayangan | `--av-shadow-1` sampai `--av-shadow-3` |
| Tipografi | `--av-font-display`, `--av-font-body`, `--av-font-mono`, `--av-fs-micro` 11, `-caption` 12, `-body` 14, `-body-lg` 16, `-title` 20, `-heading` 26, `-display` 36, `-hero` 56, `--av-lh-tight`, `-snug`, `-body` |
| Spasi | `--av-sp-1` 4 sampai `--av-sp-10` 72 |
| Radius | `--av-r-sm` 4, `--av-r-md` 8, `--av-r-lg` 12, `--av-r-pill` |
| Gerak | `--av-dur-fast` 120, `--av-dur-base` 180, `--av-dur-slow` 320 ms, `--av-ease` |
| Kontrol | `--av-control-h` 40 px (36 px di mode satu layar, 44 px di layar sentuh) |
| Layout | `--av-header-h`, `--av-page-x`, `--av-page-y`, `--av-gap`, `--av-card-pad`, `--av-card-gap`, `--av-card-head`, `--av-cell-y`, `--av-metric-fs` |

Mode satu layar aktif di `@media (min-width: 1151px) and (min-height: 600px)`.
Token layout mengecil mengikuti tinggi jendela (batas 740 dan 980 px), dan tiap
`styles/pages/*.css` membagi sisa tinggi dengan `minmax(0, 1fr)`. `<main>` tetap
`overflow: auto` sebagai pengaman: gulir hanya muncul bila isi memang tidak muat.

### Aturan warna status

Merah, kuning, dan hijau hanya dipakai untuk keselamatan, tidak untuk dekorasi.

| Warna | Arti | Contoh |
|---|---|---|
| Hijau `ok` | Aman, online, siap | Pixhawk terhubung, GPS 3D fix, cek kesiapan lulus |
| Kuning `warn` | Waspada, butuh perhatian | Data basi, baterai di bawah 50%, cuaca waspada |
| Merah `danger` | Bahaya, error, aksi destruktif | Baterai low, armed saat tes motor, stop darurat, drop, hapus riwayat |
| Netral `offline` | Tidak ada data | Backend offline, telemetri belum masuk |

- Offline sengaja netral (titik berongga), karena "tidak ada data" berbeda dari
  "rusak". Tidak ada angka nol palsu saat data kosong. `MetricGrid` menampilkan
  `-` tanpa satuan.
- Status tidak pernah hanya berupa warna. `StatusIndicator` selalu membawa
  teks.
- Kuning di tema terang kontrasnya rendah, jadi titik dan isian kuning diberi
  tepi `--av-warn-edge`, dan teks kuning memakai `--av-warn-text`.
- Oranye adalah warna drone, bukan status. Grafik tidak memakai hijau, kuning,
  atau merah status. Palet grafik: teal, oranye, tanah, sage.

Kontras diverifikasi otomatis di `web/tests/designSystem.test.tsx`: semua token
teks terhadap semua surface di kedua tema minimal 4.5:1.

---

## 3. Primitive

Kelas CSS (semua di bawah `.av-app`):

| Kelas | Fungsi |
|---|---|
| `.av-hero`, `.av-display`, `.av-heading`, `.av-title` | Skala judul Chakra Petch |
| `.av-body`, `.av-caption`, `.av-label`, `.av-num` | Teks, keterangan, label mikro, angka tabular |
| `.av-section` | Wilayah informasi tanpa kotak, dipisah garis atas |
| `.av-surface`, `--raised`, `--sunken` | Wadah hanya untuk area yang memang terangkat (form, kontrol, overlay peta) |
| `.av-focal` | Tepi oranye 2 px, satu per layar |
| `.av-divider` | Garis pemisah |
| `.av-btn` + `--primary`, `--secondary`, `--ghost`, `--danger`, `--sm` | Tombol dengan state hover, active, disabled |
| `.av-field`, `.av-field__label`, `.av-input`, `.av-field__hint`, `.av-field__error` | Field berlabel, `aria-invalid` memberi tepi merah |
| `.av-status` | Titik dan teks status (`data-tone`) |
| `.av-card`, `.av-card__head` | Kartu dasar: kepala bergaris, ikon opsional, status di kanan |
| `.av-kpis`, `.av-kpi` | Baris kartu angka utama |
| `.av-metrics`, `.av-list` | Isi kartu selebar kartu: grid angka dan daftar status bergaris halus |
| `.av-progress`, `.av-meter` | Angka utama dengan bar, dan bar 0 sampai 100 |
| `.av-segments` | Bar segmen untuk kesiapan atau progres (`data-state`) |
| `.av-empty` | Keadaan tidak ada data |

Komponen React di `web/src/components/av/`:

- `CardHead` + `CardIcon`: kepala kartu dengan ikon opsional.
- `Kpi`: kartu angka utama. `progress` hanya untuk nilai yang punya batas atas.
- `MetricGrid`: grid label dan angka telemetri. `null`, `undefined`, atau `NaN`
  tampil `-` tanpa satuan dan berwarna netral.
- `StatusList`: nama di kiri, status bertitik atau nilai di kanan.
- `ProgressFigure`, `Meter`: angka utama dengan bar. `null` = jalur kosong.
- `StatusIndicator`: titik dan teks untuk tone `ok`, `warn`, `danger`,
  `offline`, `info`.
- `Section`: wilayah berjudul tanpa kotak, dengan level heading 2 atau 3.

Tidak semua informasi masuk kartu. Prioritasnya: `Section` lebih dulu,
`.av-surface` hanya bila area itu memang terpisah secara fungsi, dan surface
tidak boleh bersarang di dalam surface.

---

## 4. Isolasi dari landing

- Semua selector di `dashboard.css` diawali `.av-app`. Tes
  `designSystem.test.tsx` gagal bila ada selector global.
- `.av-app` dipasang di `AppLayout` (`app-shell`) dan `DetailLayout`
  (`detail-shell`).
- Nilai `:root`, `variables.css`, dan base layer `globals.css` tidak diubah.
- Toast dirender di luar `.av-app` (di `main.tsx`). Gayanya akan disesuaikan
  saat shell dirombak.

---

## 5. Alasan keputusan

| Keputusan | Alasan |
|---|---|
| Default terang | Identitas landing terang dan alami. Gelap tersedia lewat toggle untuk operasi malam atau layar silau. |
| Forest untuk aksi utama | Hijau murni dipakai status aman. Aksi utama butuh warna yang tidak bisa dibaca sebagai "status OK". |
| Teal untuk link dan fokus | Warna label landing, berbeda dari merah, kuning, dan hijau status, dan lulus AA. |
| Oranye satu per layar | Di landing oranye menandai drone dan langkah aktif. Bila dipakai di mana-mana, ia kehilangan arti. |
| Chakra Petch untuk judul dan angka besar | Suara tipografi landing. Karakter teknik untuk pembacaan instrumen. |
| Inter untuk teks | Sama dengan landing. Mudah dibaca di ukuran kecil. |
| Angka tabular | Nilai telemetri yang berubah tidak menggeser layout. |
| Radius 4, 8, 12 | Lebih kecil dari landing (14 dan 18) supaya terasa seperti instrumen industrial, tetapi masih satu keluarga. |
| Tanpa blur | Landing memakai blur di atas scene 3D. Dashboard berlatar solid, jadi blur tidak punya fungsi. |
| Shadow hanya untuk elevasi | Overlay di atas peta dan modal. Bagian lain dipisah garis, bukan dibuat melayang. |
| Gerak 120 sampai 320 ms | Sesuai transisi landing 0.18 dtk dan cukup cepat agar tidak menunda pembacaan data. |
