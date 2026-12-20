# DESIGN.md — Drone Command Center

Kunci gaya desain untuk UI Drone Command Center. Dokumen ini merangkum pola visual yang sudah ada di codebase; gunakan sebagai acuan saat menambah atau mengubah antarmuka.

## Arah Visual

- **Karakter**: command center taktis, bersih, teknis, dan terpercaya. Bukan gaya neon sci-fi berlebihan.
- **Dua permukaan utama**:
  - **Dashboard/app**: dark tactical HUD dengan aksen cyan (`web/src/styles/variables.css`, `web/src/styles/globals.css`).
  - **Landing 3D**: terang, atmosferik, hijau/oranye/cyan dengan panel kaca dan scene isometrik low-poly (`web/src/pages/landing/landing.css`, `web/src/pages/landing/scene/theme.ts`).
- **Prinsip**: informasi operasional harus terbaca cepat; dekorasi mendukung konteks, bukan mengganggu data.

## Tipografi

| Peran | Font | Pakai untuk | Catatan |
|---|---|---|---|
| Body/UI | `Inter` | teks umum, label, deskripsi, kontrol | Font utama dashboard dan landing. |
| Display/heading | `Chakra Petch` | judul, brand, heading HUD, badge teknis | Memberi nuansa teknis/tactical. |
| Mono/data | `JetBrains Mono` | telemetry, kode, metrik, timestamp, data padat | Gunakan saat nilai perlu dipindai cepat. |
| Serif aksen | `Instrument Serif` | aksen editorial terbatas | Jangan jadi font UI default. |

- Jangan ganti font tanpa alasan brand/fungsi. Hindari font default AI generik tanpa justifikasi.
- Hierarki: judul tegas dan ringkas; body 12-14px dengan line-height nyaman; label kecil uppercase hanya untuk metadata.

## Warna & Token

### Dashboard (`web/src/styles/variables.css`)

- **Background**: `--bg #05090e`, `--bg-elev #0a111a`, `--surface #0a111a`, `--inset #070d14`.
- **Text**: `--text #e8f2fb`, `--text-muted #8fa6bb`, `--text-dim #5a7086`.
- **Border**: `--border #15222f`, `--border-strong #233648`.
- **Aksen utama**: cyan `--primary #2de2e6`.
- **Status**: ok `#3ddc97`, warn `#ffb020`, error `#ff4560`, info `#5aa9ff`.
- **Light mode**: token setara melalui `[data-theme="light"]`; pertahankan kontras dan makna status.

### Landing 3D (`web/src/pages/landing/landing.css`)

- **Aksen**: hijau `--lp-green #2f9e5e`, oranye `--lp-orange #e46b24`, cyan `--lp-cyan #2a7f97`.
- **Text**: `--lp-text #162b23`, `--lp-muted #4f6b60`.
- **Panel**: putih kaca `rgba(255,255,255,0.86..0.96)`, border hijau transparan.
- **Theme scene**: `day/sunset/night` didefinisikan di `web/src/pages/landing/scene/theme.ts`; ubah preset lewat token, bukan hardcode tersebar.

### Aturan Warna

- Gunakan warna status secara semantik; jangan pakai merah/hijau/oranye hanya sebagai dekorasi.
- Kontras teks harus tetap terbaca di atas glass/background atmosfer.
- Batasi aksen aktif: satu aksi utama, status sekunder tidak boleh bersaing.

## Layout & Spacing

- **Dashboard spacing**: basis 4px (`--space-1..6`), radius `6/10/14px`.
- **Layout dashboard**: sidebar + topbar + content; panel padat, alignment grid jelas.
- **Landing**: stage 3D full-bleed, HUD overlay pointer-events terkontrol, panel kanan/atas tidak menutupi scene utama.
- **Responsif**: konten tetap dapat dipakai di mobile; hindari horizontal scroll yang tidak perlu. Target touch minimum 44x44 untuk kontrol penting.

## Komponen

- **Panel/card**: permukaan gelap/elevated di dashboard; kaca ringan di landing. Border halus, shadow seperlunya.
- **Button**: primary untuk aksi utama, secondary/ghost untuk aksi pendukung. State hover/focus/active/disabled harus jelas.
- **Badge/status**: kecil, kontras, berlabel teks; jangan bergantung pada warna saja.
- **Modal/drawer**: gunakan untuk detail sekunder; tutup mudah, fokus keyboard terkelola.
- **Data**: tabel/grafik/telemetry harus mengutamakan keterbacaan; gunakan mono untuk angka dinamis.

## 3D / Landing Scene

- **Gaya**: low-poly prosedural, ringan, bersih; hindari aset berat yang tidak perlu.
- **Kamera**: isometrik fixed; jangan tambah drag/pan/zoom manual kecuali diminta.
- **Tema**: day/sunset/night via `LANDING_THEMES`; lampu drone/fixture mengikuti preset.
- **Interaksi**: elemen dekoratif tidak boleh mengaku interaktif. Tooltip/click hanya jika ada perilaku nyata.
- **Performa**: jaga geometri/material sederhana; reuse material bila memungkinkan; hindari efek postprocessing berat.

## Motion

- Gunakan animasi untuk transisi state, orientasi, atau feedback; durasi pendek dan halus.
- Hormati `prefers-reduced-motion`: nonaktifkan/parringkan animasi non-esensial.
- Hindari bounce berlebihan, parallax dekoratif, atau loop yang mengganggu pembacaan data.

## Aksesibilitas

- HTML semantik: button untuk aksi, link untuk navigasi, label untuk input.
- Keyboard: semua kontrol bisa dijangkau Tab; fokus terlihat (`:focus-visible`).
- `aria-label` untuk kontrol ikon; kontras teks minimal setara WCAG AA.
- Jangan gunakan warna sebagai satu-satunya indikator status.

## Anti-Slop / Guardrails

- Jangan tambah gradient/glow/kaca/pattern default AI tanpa fungsi.
- Jangan pakai card di dalam card tanpa alasan hierarki.
- Jangan buat elemen terlihat clickable bila tidak ada aksi.
- Jangan tambah animasi/dekorasi yang menambah noise operasional.
- Ikuti pola file sekitar; reuse token/komponen existing sebelum membuat baru.
- Perubahan visual landing/dashboard perlu verifikasi visual. Simpan screenshot bukti saat workflow membutuhkan artefak.