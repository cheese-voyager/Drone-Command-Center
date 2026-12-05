# Drone Command Center (web)

Dashboard React + Three.js untuk drone penebar benih. Drone 3D di dashboard, tiap bagian bisa diklik untuk membuka halaman datanya.

## Jalankan

```bash
cd web
npm install
cp .env.example .env.local      # isi VITE_API_URL (IP Raspi atau http://localhost:8000)
npm run dev                     # http://localhost:5173
```

Tanpa drone: buka halaman **Sistem**, centang **Mode demo**, lalu Terapkan. Data tiruan, bentuknya sama dengan `GET /status`.

## Halaman

| Rute | Isi | Sumber data |
|---|---|---|
| `/` | Drone 3D + label tiap subsistem | `status` (MQTT) |
| `/baterai` | %, mAh, V, A, estimasi, grafik, form ganti baterai | `status.battery`, `voltage`, `current`, cmd `battery` |
| `/motor` | Output 4 motor, grafik, tes thruster | `status.motors`, cmd `thruster-test` |
| `/penerbangan` | Model 3D mengikuti IMU, horizon, kompas, alt/speed | `pitch roll yaw alt speed avg_speed mode armed` |
| `/peta` | GPS fix, satelit, posisi, jejak, titik drop | `gps_fix satellites lat lon`, `GET /drops` |
| `/benih` | Hopper, hitungan, isi benih | `status.seed`, cmd `seed-load` |
| `/drop` | Tombol drop, thrust, durasi | cmd `drop`, `drop-config` |
| `/riwayat` | Tabel semua drop | `GET /drops` + event `drop/event` |
| `/kamera` | Video MJPEG | `GET /video` |
| `/sistem` | Koneksi, info broker, diagnostik MAVLink, JSON mentah | `GET /mqtt`, `/debug/mavlink` |

Tombol **STOP** ada di semua halaman dan tidak pernah dimatikan.

## Catatan
- Font dan model 3D dibundel lokal, jadi dashboard jalan di hotspot Raspi tanpa internet. Hanya ubin peta OpenStreetMap yang butuh internet (tanpa itu jejak tetap tampil di atas kisi).
- Kerangka lama dipindah ke `src/legacy/` (tidak dipakai, tidak ikut type-check).
