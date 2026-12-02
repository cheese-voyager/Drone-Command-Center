# Celah Integrasi: Rotary Chamber ESP32 dan Kontrol Drop Saat Ini

Tanggal: 2026-12-02. Dokumen ini mencatat ketidaksesuaian antara proposal
pengembangan (rotary chamber berbasis ESP32) dan implementasi yang ada di
repository. Redesign UI halaman Drop benih dan Benih **tidak** mengubah protokol
kontrol, tidak menambah endpoint, dan tidak mengimplementasikan mekanisme ESP32.

---

## 1. Kondisi repository saat ini (diverifikasi dari kode)

| Aspek | Implementasi | Sumber |
|---|---|---|
| Perintah drop | MQTT `drop` tanpa body, atau REST `POST /drop` | `web/src/api/droneMqtt.ts`, `backend/app/api/drop.py` |
| Pengaturan drop | MQTT `drop-config` dengan `thrust_percent` (0 sampai 100) dan `duration_s` (lebih dari 0, paling lama `MAX_DURATION_S`) | `backend/app/schemas/drop.py` |
| Aktuator | Pulsa servo lewat Pixhawk (`MAV_CMD_DO_SET_SERVO`, kanal servo dari konfigurasi, default 9) selama `duration_s` pada `thrust_percent` | `backend/app/services/drop_service.py`, `drone_service.py` |
| Hitungan benih | Penghitung perangkat lunak: `consume(seeds_per_drop)` setelah perintah ke Pixhawk berhasil dikirim | `drop_service.py` |
| Muat benih | MQTT `seed-load` dengan `loaded`. Hitungan ditebar di-reset. | `backend/app/schemas/seed.py` |
| Konfirmasi drop | Balasan perintah berisi `DropRecord` dan event `drop_event`, dikirim setelah perintah servo terkirim | `drop_service.py` |
| Firmware ESP32 | Tidak ada di `iot/` atau di bagian lain repository | Pencarian "esp32" di repository |

## 2. Ketidaksesuaian dengan proposal ESP32

1. **Model kontrol berbeda.** Proposal memakai rotary chamber dengan putaran
   rotor per kantong. Implementasi saat ini memakai thrust % dan durasi pulsa
   servo. Tidak ada parameter jumlah langkah, sudut, atau kantong.
2. **Tidak ada jalur komunikasi ke ESP32.** Belum ada topik MQTT, endpoint
   REST, atau serial bridge untuk ESP32.
3. **Konfirmasi bukan konfirmasi fisik.** `DropRecord` menyatakan perintah
   servo terkirim ke Pixhawk, bukan bahwa seed bomb benar-benar jatuh. Belum
   ada sensor jatuh atau umpan balik posisi rotor.
4. **Jumlah benih adalah estimasi.** `remaining` dihitung dari jumlah drop
   dikali `seeds_per_drop`, bukan dari sensor di magazine.
5. **Konfigurasi aktif tidak bisa dibaca saat halaman dibuka.** Tidak ada
   `GET /drop/config`. Konfigurasi baru diketahui dari balasan `drop-config`.

## 3. Yang dilakukan UI saat ini

- Form pengaturan tetap mengirim `thrust_percent` dan `duration_s`. Konfigurasi
  hasil balasan backend (thrust, durasi, kanal servo, benih per drop)
  ditampilkan setelah disimpan. Sebelumnya, nilai form ditandai sebagai isian,
  bukan konfigurasi aktif.
- Status perintah drop hanya menampilkan "Dikonfirmasi backend" setelah
  balasan sukses. Penolakan ditampilkan dengan teks dari `ERROR_TEXT`. Tidak ada
  simulasi keberhasilan.
- Model 3D rotary chamber dan seed bomb adalah **ilustrasi rasio sisa**
  (`remaining / loaded` dipetakan ke 16 slot visual), diberi keterangan bahwa
  ini bukan posisi benih dan bahwa perangkat tidak memiliki sensor posisi.
- Rotor pada model tidak berputar, karena tidak ada data posisi rotor.

## 4. Pertanyaan untuk tahap integrasi backend

Tidak ada yang diimplementasikan. Ini daftar keputusan yang dibutuhkan sebelum
kontrak baru dibuat:

1. Apakah ESP32 menggantikan servo Pixhawk, atau berjalan berdampingan?
2. Jalur komunikasi: MQTT langsung dari ESP32, atau lewat Raspberry Pi?
3. Satuan perintah drop: jumlah kantong, sudut rotor, atau tetap durasi?
4. Umpan balik yang tersedia: posisi rotor (encoder atau hall), sensor jatuh,
   arus motor?
5. Apakah backend akan menyediakan `GET` untuk konfigurasi drop aktif?
6. Bagaimana `seeds_per_drop` dan hitungan benih berubah bila rotor memiliki
   dua kantong per putaran?

Setelah kontrak disepakati, yang perlu diubah di frontend: `CommandName` dan
payload di `api/droneMqtt.ts`, `DropConfigForm`, `pages/drop/readiness.ts`, dan
animasi rotor di `components/drone3d` (hanya bila posisi rotor dilaporkan).
