# Revisi Command Center

1. **Navbar datar** (`components/layout/navigation.ts`, `AppHeader.tsx`): Overview, Battery, Dropper, Mission Map, Flight Data, Camera, Motor Test, Seed, Weather, Analytics, Settings. Tanpa grup, sub-navigasi, atau menu bersarang.
2. **Satu layar** (`styles/onescreen.css`, dimuat terakhir): di layar >= 1151 px tiap halaman mengisi tinggi layar. Bila layar lebih pendek dari batas minimum halaman, area konten menggulir (tidak ada yang terpotong). Di tablet/seluler halaman mengalir biasa.
3. **Overview**: panel "Kondisi keseluruhan" (`pages/overview/CommandBrief.tsx`) merangkum status seluruh sistem dan tindakan paling mendesak.
4. **Dropper**: tab Kontrol/Riwayat digabung; kontrol di atas, riwayat di bawah.
5. **Interpretasi kondisi** (`utils/interpret.ts`, `components/av/Insight.tsx`): baterai, daya, GPS, benih, motor, attitude, tautan, kesiapan drop, misi, sesi. Contoh: baterai 20% = "Baterai rendah, segera kembali (RTL) dan mendarat".
6. Test baru: `tests/interpret.test.tsx`. Test yang berubah: `appShell`, `dropSeed`.

Desain visual (token warna, tipografi, komponen) dan bagian-bagian tiap halaman tidak diubah; hanya tata letak dan penambahan interpretasi.
