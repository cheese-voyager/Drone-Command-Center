# Frontend Web — Astra Versa Ground Station

Dashboard React + TypeScript untuk monitoring dan operasi drone penebar benih. Antarmuka menggunakan tema industrial ground-control dengan dukungan dark/light mode, layout responsif, dan status koneksi terpisah.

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

Frontend menggunakan kontrak pada branch `data-gather`:

- REST: `/status`, `/mqtt`, `/drops`, `/debug/mavlink`, `/video`.
- REST command/config tersedia pada `/battery`, `/seed/load`, `/drop/config`, `/drop`, `/thruster/test`, dan `/thruster/stop`.
- MQTT browser tersambung melalui `ws_port` dari `GET /mqtt`; topik dibaca dari `topics` pada respons yang sama.
- Perintah utama dikirim melalui topic command MQTT dengan `request_id` dan menunggu topic `response`.
- `WS /ws` dipakai sebagai fallback untuk membaca status jika koneksi MQTT browser tidak tersedia.
- Video adalah MJPEG dari `GET /video`.

Jangan menulis topic MQTT manual atau menambah endpoint yang tidak disediakan backend. Lihat `../docs/FRONTEND-DATA-GATHER-INTEGRATION.md` untuk detail schema dan alur koneksi.

## Catatan

- Data `null` ditampilkan sebagai belum tersedia; UI tidak membuat telemetri palsu.
- Status API, MQTT browser, publisher backend, Pixhawk, dan freshness telemetri dibedakan.
- Password MQTT tidak disimpan ke localStorage; atur ulang setelah browser dimuat ulang bila broker memerlukan autentikasi.
- Tombol `STOP THRUSTER` menghentikan aktuator/tes thruster, bukan RTL dan bukan pengganti remote pilot.
