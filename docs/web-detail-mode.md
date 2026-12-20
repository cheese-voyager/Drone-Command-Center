# Halaman status lengkap (pengganti mode detail)

Sembilan halaman `/detail/*` sudah dihapus karena delapan di antaranya mengulang halaman utamanya. Isi yang unik dipindah:

| Isi | Sekarang di |
|---|---|
| Telemetri Mission Planner dan payload mentah | `/status`, dibuka dari status tautan di header ("Buka status lengkap") |
| Peta jalur per sesi terbang | `/flights`, rincian sesi terpilih |
| Grafik sisa benih dan riwayat drop | `/seed` |

Bookmark lama `/detail/*` dialihkan ke `/dashboard`.

## Data Mission Planner

Jika payload status mengandung grup berikut, `/status` merangkumnya menjadi kartu Status misi, GPS dan waktu, Navigasi, Kesehatan sistem, Daya dan tautan, Servo, dan Pesan status:

- `time`
- `power`
- `gps`
- `nav`
- `mission`
- `health`
- `link`
- `servo`
- `messages`
- `schema_version`

Jika field belum ada, tampilan menunjukkan `-` atau pesan menunggu data. Payload mentah tetap tersedia melalui panel `Lihat payload mentah` pada kartu Mission Planner. Backend tidak diubah untuk fitur ini.

## Field yang sengaja dikosongkan

Field berikut belum tersedia dari endpoint yang ada dan saat ini ditampilkan kosong/`-`:

- Konfigurasi drop aktif: thrust, durasi, channel servo, PWM min/max, benih per drop.
- Metadata kamera: nama kamera, resolusi, frame rate, exposure, zoom, fokus, waktu terakhir.
- Riwayat penerbangan backend dan jalur peta backend: saat ini memakai data lokal browser.
- Riwayat baterai dan riwayat benih: saat ini diturunkan dari sampel telemetri browser, bukan endpoint backend.

Jika backend kelak mengirim field-field ini, cukup tambahkan pemetaan di frontend dan perbarui dokumen ini. Tidak perlu mengubah endpoint agar halaman tetap berfungsi.
