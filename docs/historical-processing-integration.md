# Kebutuhan Integrasi: Pengolahan Data Historis

Tanggal: 2026-12-02. Proposal project meminta pengolahan historis per periode 1, 3,
7, 14, dan 30 hari. Dokumen ini mencatat kondisi repository dan kebutuhan backend.
Halaman `/analytics` sudah siap memakai data historis, tetapi **tidak** memanggil
endpoint yang belum ada.

## 1. Kondisi saat ini (diverifikasi dari kode)

| Data | Disimpan di | Cakupan | Dipakai halaman `/analytics` |
|---|---|---|---|
| Titik drop (waktu, lat, lon, thrust, durasi) | Backend `data/drops.json`, `GET /drops` | Maksimal 1000 catatan (`MAX_DROP_HISTORY`) | Ya: jumlah penjatuhan per periode dan per jam/hari |
| Sesi terbang (durasi, jarak, benih, titik alt/speed tiap 5 dtk) | localStorage browser (`flightLogStore`) | Maksimal 40 sesi, per browser | Ya: total durasi, jumlah sesi, statistik ketinggian dan kecepatan |
| Telemetri lengkap (baterai, tegangan, arus, IMU) | Memori browser (`droneStore.history`) | Maksimal 1800 sampel, hilang saat halaman ditutup | Tidak |
| Riwayat muat benih | Tidak disimpan | - | Tidak |
| Database | Tidak ada (tanpa SQLite atau DB lain) | - | - |

Tidak ada endpoint berparameter periode di `backend/app/api/router.py`.

## 2. Yang ditampilkan halaman sekarang

- Filter periode 1, 3, 7, 14, 30 hari (periode 1 hari dibagi per jam).
- Total durasi terbang dan jumlah sesi dari sesi browser. Durasi dipotong tepat pada batas periode.
- Jumlah penjatuhan dari backend.
- Rata-rata, minimum, maksimum, dan jumlah data ketinggian dan kecepatan.
- Grafik ketinggian (rata-rata, minimum, maksimum) dan grafik penjatuhan per jam/hari.
- Waktu pembaruan terakhir: data terbaru di periode itu.
- Status "Pengolahan historis di backend belum tersedia" dan sumber setiap angka.
- Metrik yang belum bisa dihitung ditulis "Belum tersedia" beserta alasannya. Tidak
  ada angka pengganti.

## 3. Kebutuhan backend

1. **Penyimpanan telemetri per waktu.** Minimal: waktu, lat, lon, alt, speed,
   voltage, current, battery %, mode, armed, seed.remaining. Frekuensi dan masa
   simpan perlu disepakati (30 hari adalah periode terpanjang).
2. **Riwayat muat benih.** Simpan setiap `seed-load` (waktu, jumlah dimuat) agar
   persentase benih terpakai per periode bisa dihitung.
3. **Sesi terbang di backend.** Agar riwayat tidak terikat ke satu browser.
4. **Agregasi per periode.** Untuk setiap nilai: rata-rata, minimum, maksimum,
   jumlah data, dan bucket per jam (1 hari) atau per hari (3 sampai 30 hari). Juga
   total durasi terbang, jumlah penjatuhan, persentase benih terpakai, dan waktu
   pembaruan terakhir.

Bentuk endpoint (REST atau MQTT, nama path, format respons) **belum ditentukan** dan
perlu disepakati dengan tim backend. Frontend tidak memakai endpoint usulan apa pun.

## 4. Titik integrasi di frontend

- `web/src/pages/analytics/periodStats.ts`: `summarizePeriod()` menghasilkan
  `PeriodSummary`. Setelah backend tersedia, respons agregasi backend cukup
  dipetakan ke tipe ini, sehingga tampilan tidak perlu diubah.
- `web/src/pages/AnalyticsPage.tsx`: ganti sumber data dan hapus label "browser ini"
  untuk metrik yang sudah berasal dari backend. Isi "Persentase benih terpakai" dan
  bagian "Belum tersedia".
