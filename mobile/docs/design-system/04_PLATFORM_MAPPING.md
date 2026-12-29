# 04. Platform Mapping (Web Ref -> Flutter Mobile)

## Sumber acuan
- Token visual: `01_DESIGN_TOKENS.md` (utama).
- Nuansa tema: `web/src/pages/landing/landing.css` (referensi nuansa, bukan layout).
- Kontrak backend: endpoint existing mobile (kompatibel main/data-gather/esp). `/dataset/flights` (data-gather) hanya acuan data, bukan UI.

## Mapping tema
| Konsep | Acuan | Mobile Flutter |
|---|---|---|
| Light | Morning | `ThemeMode.light` = Morning token |
| Dark | Night | `ThemeMode.dark` = Night token |
| Sunset | web punya | diparkir (tidak aktif) |
| Aksen | green/orange | primary #2E8B57, action #E86A33, warn #F59E0B, danger #EF4444, neutral #389894 |
| Glass | blur panel | `ImageFilter.blur(sigma 16)` + glass fill + border subtle |
| Font UI | Inter/Plus Jakarta | Plus Jakarta Sans (fallback Inter/system) |
| Font data | mono | JetBrains Mono tabular-nums |

## Mapping file
- `core/constants/app_colors.dart`: `ThemeExtension<DccColors>` 2 mode + semantic.
- `core/theme/app_theme.dart`: ColorScheme/TextTheme/komponen M3/radius.
- `shared/widgets/hud_panel.dart` -> GlassCard.
- `shared/widgets/radial_menu.dart` diganti BottomDock + MenuSheet.
- `features/shell/app_shell.dart`: top bar + shell nav baru; STOP global.
- Painters/chart/map: warna dari `context.dcc`.

## Mapping fitur -> data (tetap)
| Fitur | Endpoint/sumber | Field utama |
|---|---|---|
| Dashboard | /status,/mqtt,/drops | connected,armed,mode,gps_fix/sat,battery%,voltage,alt,speed,heading,seed,link/health,mission |
| Peta | /status,/drops | lat/lon,path,drops,heading/speed/alt |
| Cuaca | BMKG + /status | kondisi cuaca berdasar koordinat |
| Drop | /drop/config,/drop,/drops,/mqtt | readiness,thrust/duration,record,seed |
| Thruster | /thruster/test,/thruster/stop | target/thrust/duration,result |
| Baterai | /battery,/status | remaining%,voltage/current,estimasi,config |
| Benih | /seed/load,/status.seed | loaded/dropped/remaining |
| Riwayat | history lokal + /drops + /mqtt | sesi,jarak,durasi,chart,export |
| Kamera | /video | MJPEG + status |
| Setelan | config lokal | dummy,backend URL,status koneksi |

## Aturan
- Jangan tambah endpoint/fitur baru tanpa kontrak backend.
- Angka telemetri: mono + tabular-nums + unit jelas.
- STOP selalu crimson dan terpisah dari nav.
- State kosong/error/loading konsisten.
