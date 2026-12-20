# Keselarasan fitur Web dengan Mobile

Acuan: aplikasi Flutter di branch `riezky`. Tampilan Web dipertahankan; yang diikuti adalah fiturnya.

| Fitur | Mobile | Web |
|---|---|---|
| Preflight | Slider membuka dashboard tanpa syarat | Slider terkunci sampai MQTT, backend, telemetri, Pixhawk, GPS 3D, baterai, dan konfirmasi area terpenuhi; drop terkunci sampai selesai |
| Drop | Tahan 1,5 detik | Sama, ditambah semua interlock Web |
| Mode simulasi | Toggle di pengaturan | Sama; tidak tersimpan setelah muat ulang, tidak masuk riwayat terbang, terkunci selama drone nyata ARMED. Cuaca tetap BMKG nyata |
| Batas angin | Waspada > 18, maksimum 28 km/jam | Sama (`FLIGHT_LIMITS` di `web/src/utils/weather.ts`) |
| Hujan, jarak pandang | 0,5 / 2 mm, 4 / 2 km | Aturan Web dipertahankan karena lebih ketat: > 0 / 2 mm, 5 / 2 km |

## Sengaja tidak disalin dari Mobile

- Angka cadangan saat data kosong (jarak 5060 m, 21 drop, 12 satelit). Web menampilkan "-" atau keadaan kosong.
- Hembusan angin dan wind shear yang dihitung dari kecepatan angin dengan faktor tetap. BMKG tidak menyediakan datanya.
- Konversi angin x 3,6. `ws` dari BMKG sudah dalam km/jam.

## Menunggu backend

**Kembali ke Home (RTH).** Tombol di Mobile hanya menampilkan pesan "belum dikonfigurasi", dan backend tidak punya perintahnya, jadi Web tidak menampilkan tombol. Yang dibutuhkan:

1. Perintah MQTT (dan REST bila perlu) yang mengubah mode Pixhawk ke RTL, dengan balasan sukses hanya setelah `COMMAND_ACK` diterima.
2. Penolakan dengan kode jelas saat Pixhawk terputus, drone tidak armed, atau home position belum ada.
3. Home position di payload status agar peta dapat menampilkannya.

**Takeoff dan misi.** Tidak ada perintahnya di backend. Slider preflight hanya mengubah keadaan di browser.

**Validasi drop.** Backend menolak drop saat benih habis, sedang sibuk, atau Pixhawk gagal, tetapi tidak memeriksa GPS, baterai, atau preflight. Ketiganya hanya dijaga di browser.
