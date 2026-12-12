# Tindak lanjut audit 001: Overview berlapis

Nomor yang disetujui: 1, 2, 3, 5, 6 (perbaiki), 4 (review diff saja).

| No | Status | Yang dilakukan | Bukti |
|---|---|---|---|
| 1 | Selesai | Wash desktop/tablet solid sampai `--ov-head-w + 48px`, nilai yang sama dengan lebar kolom kepala. Di seluler kepala membawa latar solid sendiri plus pudaran 32 px. | Uji piksel: tile peta dibalik warnanya, area kepala tetap identik di 8 viewport/tema. Kontrol negatif (wash dimatikan) terdeteksi berbeda. |
| 2 | Selesai | `snapHeights` (sheetSnap.ts): snap sebagian berhenti di bawah elemen `clearance` (kepala misi). Bila sisa ruang di bawah 96 px isi, snap sebagian sama dengan diciutkan. Instrumen ringkas 4 kolom mulai 1199 px. | 1280x680: panel y=493, instrumen berakhir 477. 1024x768: 399 vs 373. 360x640: 467 vs 411. Tes unit `snapHeights`. |
| 3 | Selesai | Click-through browser 66 cek, semua lolos. Kontrol hardware memakai mock di harness (`client.send` mencatat ke `window.__qaCommands`, tanpa MQTT) dan `vi.fn` di tes unit. | Drop: dialog, Escape batal tanpa perintah, Jalankan drop mengirim `drop`, toast sukses. 8 tautan menavigasi ke halaman yang ada. Tab, panah, Enter, Space. Roda di panel/peta. Sentuh asli lewat CDP: seret panel, usap isi, ketuk tombol, geser peta di atas model. Reduced motion 0 dtk. |
| 4 | Ditinjau | Diff `DashboardPage.tsx` dibanding HEAD: semua tautan detail, selector store, DropButton, pesan error, dan muat ulang cuaca tetap ada. Edit ronde ini memakai Edit tool, bukan skrip. Landing page dan backend tidak tersentuh. | 27 file tes, 152 tes lolos. Build produksi lolos. |
| 5 | Selesai | Panel turun ke `--av-shadow-2` (elevasi 3 disimpan untuk dialog konfirmasi drop). Semua chip di atas peta (posisi, status model, keterangan tile) memakai `--av-shadow-1`. Alasan ditulis di CSS. | overview.css |
| 6 | Selesai | `TileHealth` membaca event tile Leaflet. Bila error dan tidak ada tile termuat: bidang peta menjadi permukaan cekung dan muncul keterangan dengan penanda yang tetap valid serta cara mencoba lagi. | Tile diblokir di 1440 dan 390: keterangan tampil. Tile normal: tidak tampil. |

Persiapan inspeksi 3D: `sceneMode.ts` mendefinisikan `monitor | inspect`. `.ov[data-scene]` menentukan siapa yang memegang pointer
(monitor: peta; inspect: model dengan orbit, peta dibekukan). `DroneModel` meneruskan `interactive` ke viewer. Belum ada tombol
pengalih; mode tetap `monitor`.
