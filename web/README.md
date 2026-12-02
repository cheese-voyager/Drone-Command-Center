# Frontend Web — Astra Versa Ground Station

Dashboard React + TypeScript untuk monitoring dan operasi drone penebar benih. UI V2 memakai pendekatan **field operations / aviation ground station**: hierarki informasi lebih kuat, panel telemetri berlapis, navigasi yang dapat diperkecil, dan dark/light theme yang konsisten.

## Pembaruan UI V2

- Penyegaran warna graphite-blue dengan aksen teal, amber, dan status keselamatan yang terpisah.
- Dashboard menonjolkan peta langsung, KPI penerbangan, output motor, daya, orientasi, dan cuaca.
- Header menampilkan jam sistem dan konektivitas API, MQTT browser, serta Pixhawk dari state aplikasi.
- Sidebar punya ringkasan link airframe dan dapat diperkecil pada layar desktop untuk memberi ruang kerja lebih luas.
- Halaman peta, drop, thruster, baterai, benih, riwayat, kamera, cuaca, pengaturan, dan detail menggunakan komponen visual yang konsisten tetapi tetap mengikuti kebutuhan masing-masing halaman.
- Responsif untuk desktop, tablet, dan layar ponsel; dukungan dark/light theme tetap tersedia.

## Teknologi

- React 18 + TypeScript + Vite
- React Router
- Zustand
- MQTT.js (MQTT over WebSocket)
- Leaflet + React Leaflet
- Vitest + Testing Library
- jsPDF dan XLSX untuk ekspor data

## Menjalankan

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Default API: `http://localhost:8000`. Ganti `VITE_API_URL` atau alamat API di halaman Pengaturan sesuai alamat backend pada jaringan.

## Pemeriksaan

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Kontrak backend `data-gather`

UI V2 mempertahankan integrasi backend yang ada; tidak menambahkan endpoint maupun field telemetry baru.

- REST read: `/status`, `/mqtt`, `/drops`, `/debug/mavlink`, `/video`.
- REST command/config yang tersedia: `/battery`, `/seed/load`, `/drop/config`, `/drop`, `/thruster/test`, dan `/thruster/stop`.
- MQTT browser tersambung melalui `ws_port` dari `GET /mqtt`; topik dibaca dari `topics` pada respons yang sama.
- Perintah dikirim melalui topic command MQTT dengan `request_id` dan menunggu topic `response`.
- `WS /ws` menjadi fallback untuk membaca status ketika koneksi MQTT browser tidak tersedia.
- Video memakai stream MJPEG dari `GET /video`.

Jangan menulis topic MQTT manual atau menambah endpoint yang tidak disediakan backend. Lihat `../docs/FRONTEND-DATA-GATHER-INTEGRATION.md` untuk detail schema dan alur koneksi.

## Catatan operasional

- Data `null` ditampilkan sebagai belum tersedia; UI tidak membuat telemetri palsu.
- Status API, MQTT browser, publisher backend, Pixhawk, dan freshness telemetri tetap dibedakan.
- Password MQTT tidak disimpan ke localStorage; atur ulang setelah browser dimuat ulang bila broker memerlukan autentikasi.
- Tombol `STOP THRUSTER` menghentikan aktuator/tes thruster, bukan RTL dan bukan pengganti remote pilot.
- Penguncian UI untuk drop/tes motor bukan pengganti validasi backend, checklist keselamatan, atau kendali pilot.
