# 03. Navigation & Flows (Astra Versa Mobile)

## Struktur navigasi
- Shell tunggal: `AppTopBar` + area konten + `BottomDock`.
- Dock: Dashboard, Peta, Drop, Kamera, Menu.
- MenuSheet: semua 10 modul (Dashboard, Peta, Cuaca, Drop, Thruster, Baterai, Benih, Riwayat, Kamera, Setelan).
- STOP darurat: tombol global di AppTopBar (bukan nav item). Memanggil `emergencyStop()` existing; menampilkan hasil.

## Prinsip
- Mode: pilot monitoring. Dashboard = layar utama.
- Angka penting terbaca cepat; aksi berisiko (DROP/STOP/Thruster/Load) punya konteks/konfirmasi.

## Prioritas data Dashboard
P0 (selalu terlihat):
- Koneksi backend, Pixhawk connected.
- Armed/Disarmed + Mode.
- GPS fix + satelit.
- Baterai % (warning bila low).
- Altitude rel, Groundspeed, Heading.
- Seed remaining.
- Akses STOP.

P1 (ringkas di dashboard):
- Tegangan/arus, estimasi menit.
- Koordinat/map snapshot + drop/path.
- RSSI/link, EKF/failsafe, pesan terakhir.
- Misi (WP) dan servo last drop ringkas.

P2 (detail/sekunder):
- Attitude detail, motor PWM, nav/mission lengkap, grafik riwayat, export, MQTT detail, debug.

## Konten per layar
- **Dashboard**: status strip, KPI hero, map snapshot, power+seed, health/link, detail sekunder.
- **Peta**: peta full, posisi drone, path, marker drop, koordinat, alt/speed/heading/mode.
- **Cuaca**: BMKG berdasar koordinat drone; state saat koordinat belum ada.
- **Drop**: readiness, config thrust/durasi, tombol drop, riwayat drop.
- **Thruster**: test target/thrust/durasi + stop thruster; hasil.
- **Baterai**: status + grafik + config (capacity/cells/min safe).
- **Benih**: loaded/dropped/remaining + muat benih.
- **Riwayat**: drop & penerbangan, metrik, chart, export PDF/CSV/JSON, hapus riwayat lokal.
- **Kamera**: MJPEG `/video` + status.
- **Setelan**: mode dummy, URL backend, status koneksi.

## Aturan interaksi
- Simpan config: snackbar sukses/gagal.
- DROP / aksi berisiko: dialog konfirmasi.
- STOP: selalu mudah dijangkau; feedback jelas.
- Kosong/offline: state jelas, tidak crash; dummy mode = data sintetis.
