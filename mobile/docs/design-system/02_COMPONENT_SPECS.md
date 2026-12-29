# 02. Component Specs (Astra Versa Mobile)

## Prinsip
- Spatial floating HUD: tenang, operasional, mudah dibaca di lapangan. Bukan gaya neon/cyberpunk.
- Glass surface di atas canvas lingkungan; konten prioritas lebih dulu.
- Semua nilai telemetri pakai JetBrains Mono + `FontFeature.tabularFigures()` (angka stabil).
- Font UI: Plus Jakarta Sans (fallback Inter/Segoe UI/Roboto).

## Token (2 mode)
- Light/Morning: canvas `#DCE2DC`, glass `rgba(255,255,255,0.78)`, elevated `rgba(255,255,255,0.88)`, border `rgba(30,41,43,0.08)`, text `#1E292B/#526063`.
- Dark/Night: canvas `#141B22`, glass `rgba(24,32,40,0.82)`, elevated `rgba(30,40,50,0.92)`, border `rgba(255,255,255,0.08)`, text `#F1F5F9/#94A3B8`.
- Semantik (konsisten): primary `#2E8B57`, action `#E86A33`, warn `#F59E0B`, danger/STOP `#EF4444`, neutral `#389894`, info `#3D8FA3`.
- Radius: 24 sheet/modal, 20 hero, 16 card, 12 input/inner, 999 pill/button.
- Blur 16px. Shadow soft (light `0 8 24 rgba(15,23,26,0.06)`, dark `0 8 24 rgba(0,0,0,0.32)`).

## Komponen
### AppTopBar (glass)
- Kiri: brand "Astra Versa" + sublabel "Ground Station".
- Kanan: chip koneksi (ONLINE/OFFLINE/DUMMY), toggle tema, tombol STOP.
- STOP: merah `#EF4444`, label "STOP", tinggi min 48, selalu terlihat, terpisah dari nav.

### BottomDock (glass, floating)
- 5 slot: Dashboard, Peta, Drop, Kamera, Menu.
- Aktif: tint emerald + label emerald. Non-aktif: text secondary.
- Radius 24, blur 16, di atas safe-area.

### MenuSheet (glass elevated)
- Bottom sheet, radius atas 24.
- Grid 10 modul: Dashboard, Peta, Cuaca, Drop, Thruster, Baterai, Benih, Riwayat, Kamera, Setelan.
- Tiap item: ikon + label. Tap = navigasi lalu tutup sheet.

### GlassCard
- Radius 16 (hero 20), padding 12-16, border subtle, fill glass.
- Header opsional: micro label UPPERCASE + meta kanan.

### StatusPill
- Dot + label; tone: ok(emerald), warn(amber), danger(crimson), info(teal/cyan), neutral.
- Untuk Pixhawk, GPS, Armed/Disarmed, MQTT, RSSI, EKF, dummy.

### MetricTile
- Label micro muted, value 20-24 JetBrains Mono 700 tabular, unit kecil muted.

### ActionButton
- Primary emerald: simpan/muat. Action orange: aksi perangkat/drop. Danger crimson: STOP/destruktif.
- Secondary: outline/glass. Min height 48. State loading/disabled.

### FormField
- Radius 12, fill inset/glass, border subtle; focus emerald; error jelas.

### ChartBlock
- Warna dari token; grid halus; angka mono kecil; empty state jelas.

### MapSurface
- flutter_map + overlay glass (koordinat/status). Marker drone orange, drop amber, path halus.

### Feedback
- ConfirmDialog glass elevated, aksi destruktif jelas.
- SnackBar elevated, teks singkat.
- Loading skeleton/indicator halus; Error ikon + pesan + retry.
