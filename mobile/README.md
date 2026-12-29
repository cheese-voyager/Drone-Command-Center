# Drone Command Center - Mobile (Flutter)

Aplikasi ground station **Astra Versa** untuk pilot monitoring. UI mengikuti token `docs/design-system/01_DESIGN_TOKENS.md` (Spatial Floating HUD, 2 mode: Light Morning / Dark Night).

## Fitur
Dashboard, Peta, Cuaca, Drop, Thruster, Baterai, Benih, Riwayat, Kamera, Setelan. Data dari backend (`GET /status`, `/drops`, `/mqtt`, `/video`, aksi drop/thruster/seed/battery) atau mode dummy.

Alamat default `http://192.168.100.68:8000` bisa diubah di **Setelan**. Emulator Android: `http://10.0.2.2:8000`.

## Mode data dummy
Menu **Setelan > Mode data dummy** mengisi seluruh fitur dengan data sintetis (payload sama dengan backend) tanpa backend/BMKG/kamera. Flag awal: `--dart-define=DCC_DUMMY=true`.

## Menjalankan
```bash
cd mobile
flutter create . --platforms=android,ios
flutter pub get
flutter run
flutter test
```

## Struktur
- `lib/core/constants/app_colors.dart` - token warna 2 mode (`DccColors`, `context.dcc`)
- `lib/core/theme/app_theme.dart` - `ThemeData` + gaya teks
- `lib/shared/widgets/hud_panel.dart` - glass card
- `lib/shared/widgets/app_top_bar.dart` - top bar + tombol STOP
- `lib/shared/widgets/bottom_dock.dart` - dock + menu sheet 10 fitur
- `lib/features/shell/app_shell.dart` - shell navigasi
- `lib/features/dashboard/` - dashboard + provider backend terpusat
- `lib/features/*/` - halaman fitur
- `lib/data/` - model, datasource, repository

## Navigasi
Dock bawah: Dashboard, Peta, Drop, Kamera, Menu. Tombol Menu membuka sheet berisi 10 modul. Tombol STOP darurat selalu ada di top bar (terpisah dari nav).

## Font
Plus Jakarta Sans (UI) dan JetBrains Mono (telemetri, tabular-nums) dibundel di `assets/fonts/` (SIL OFL).
