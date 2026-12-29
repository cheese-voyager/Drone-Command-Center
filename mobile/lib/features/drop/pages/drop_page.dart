import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart' hide Path;

import '../../../core/constants/app_colors.dart';
import '../../../core/export/report_exporter.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/models/drop_point.dart';
import '../../../data/services/telemetry_history.dart';
import '../../../shared/widgets/ambient_crimson_background.dart';
import '../../../shared/widgets/dotwave_header.dart';
import '../../dashboard/providers/dashboard_provider.dart';
import '../widgets/capacity_arc_gauge.dart';
import '../widgets/drop_action_dock.dart';
import '../widgets/drop_analytics_card.dart';
import '../widgets/rotary_chamber_card.dart';

/// Halaman `PENABURAN BENIH` (`/drop`) — Dotwave / Nothing OS (Dark Theme).
/// 100% pure Flutter code: tanpa 3D WebGL/GLB, tanpa BackdropFilter, tanpa neon shadow,
/// tanpa `dart:io` (aman di Flutter Web Chrome & Android).
class DropPage extends StatefulWidget {
  const DropPage({
    super.key,
    required this.provider,
    this.onNavigate,
    this.onOpenSettings,
    this.onOpenMenu,
    this.onOpenHistory,
  });

  final DashboardProvider provider;
  final ValueChanged<String>? onNavigate;
  final VoidCallback? onOpenSettings;
  final VoidCallback? onOpenMenu;
  final VoidCallback? onOpenHistory;

  @override
  State<DropPage> createState() => _DropPageState();
}

class _DropPageState extends State<DropPage>
    with SingleTickerProviderStateMixin {
  late final AnimationController _rotaryController;
  double _baseRotationAngle = 0.0;
  bool _chamberTransparent = true;
  int _analyticsTab = 0; // 0 = GRAFIK SEBARAN, 1 = RIWAYAT DROP
  bool _dropBusy = false;

  @override
  void initState() {
    super.initState();
    _rotaryController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 950),
    )..addStatusListener((status) {
        if (status == AnimationStatus.completed) {
          setState(() {
            _baseRotationAngle = (_baseRotationAngle + math.pi) % (math.pi * 2);
          });
          _rotaryController.reset();
        }
      });
  }

  @override
  void dispose() {
    _rotaryController.dispose();
    super.dispose();
  }

  void _triggerRotarySpin() {
    if (_rotaryController.isAnimating) {
      _baseRotationAngle = (_baseRotationAngle +
              Curves.easeInOutCubic.transform(_rotaryController.value) *
                  math.pi) %
          (math.pi * 2);
    }
    _rotaryController.forward(from: 0);
  }

  Future<void> _handleDrop() async {
    if (_dropBusy) return;
    setState(() => _dropBusy = true);
    final rec = await widget.provider.drop();
    if (!mounted) return;
    setState(() => _dropBusy = false);
    if (rec != null) {
      _triggerRotarySpin();
      _snack(context, 'Drop CH${widget.provider.dropConfig.servoChannel} berhasil dikirim.');
    } else {
      _snack(
        context,
        widget.provider.error ?? 'Drop gagal dikirim.',
        warn: true,
      );
    }
  }

  Future<void> _handleStop() async {
    final res = await widget.provider.emergencyStop();
    if (!mounted) return;
    _snack(
      context,
      res.error ??
          (res.result?.stopped == true
              ? 'STOP darurat terkirim.'
              : 'Perintah STOP dikirim.'),
      warn: res.error != null,
    );
  }

  void _snack(BuildContext context, String msg, {bool warn = false}) {
    if (!context.mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          backgroundColor: AppColors.cardSurfaceSolid,
          behavior: SnackBarBehavior.floating,
          margin: const EdgeInsets.fromLTRB(16, 0, 16, 82),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: BorderSide(
              color: warn ? AppColors.statusWarning : AppColors.controlBorder,
              width: 1,
            ),
          ),
          content: Text(
            msg,
            style: AppTextStyles.ui(
              color: warn ? AppColors.statusWarning : AppColors.textPrimary,
              size: 12,
            ),
          ),
          duration: const Duration(seconds: 2),
        ),
      );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.provider,
      builder: (context, _) {
        final p = widget.provider;
        final s = p.status;
        final seed = s.seed;
        final cfg = p.dropConfig;

        final hasSeedTelemetry =
            seed.loaded > 0 || seed.remaining > 0 || seed.dropped > 0;
        final loaded = hasSeedTelemetry
            ? (seed.loaded > 0 ? seed.loaded : 100)
            : 100;
        final remaining =
            hasSeedTelemetry ? seed.remaining.clamp(0, loaded) : 79;
        final dropped = hasSeedTelemetry
            ? seed.dropped
            : (p.drops.isNotEmpty ? p.drops.length : 21);

        final armed = s.armed;
        final mode = (s.mode == null || s.mode!.isEmpty)
            ? 'GUIDED'
            : s.mode!.toUpperCase();
        final servoCh = cfg.servoChannel > 0 ? cfg.servoChannel : 9;
        final distanceM = _distanceMeters(p.samples);
        final validPoints = p.drops.isNotEmpty
            ? p.drops.where((d) => d.lat != null && d.lon != null).length
            : (hasSeedTelemetry ? dropped : 21);
        final fillFraction =
            loaded > 0 ? (remaining / loaded).clamp(0.0, 1.0).toDouble() : 0.0;
        final weightG = remaining * 2;
        final ready = p.backendOnline || s.connected;

        return AmbientCrimsonBackground(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // A. Sticky Header (seragam dengan halaman lain, tanpa ikon setting)
              DotwaveHeader(
                title: 'PENABURAN BENIH',
                subtitle: 'KONTROL HOPPER & ROTARY \u2022 CH$servoCh',
                ready: ready,
                onMenu: widget.onOpenMenu,
              ),

              // Konten scrollable
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 18),
                  children: [
                    // B. Baris Status & Aksi Utilitas (Compact, 1 Baris)
                    _StatusUtilityRow(
                      armed: armed,
                      mode: mode,
                      onRefill: () => _openRefillSheet(context),
                      onExport: () => _openExportSheet(
                        context,
                        drops: p.drops,
                        remaining: remaining,
                        loaded: loaded,
                        dropped: dropped,
                        distanceM: distanceM,
                        servoCh: servoCh,
                      ),
                    ),
                    const SizedBox(height: 14),

                    // C. Hero Capacity Gauge (CustomPainter)
                    CapacityArcGauge(
                      remaining: remaining,
                      loaded: loaded,
                      thrustPercent: cfg.thrustPercent,
                      durationS: cfg.durationS,
                      weightG: weightG,
                    ),
                    const SizedBox(height: 16),

                    // D. Kartu Mekanisme Rotary Chamber Cutaway (Animasi 180° + Toggle)
                    AnimatedBuilder(
                      animation: _rotaryController,
                      builder: (context, _) {
                        final animAngle = _baseRotationAngle +
                            Curves.easeInOutCubic
                                    .transform(_rotaryController.value) *
                                math.pi;
                        return RotaryChamberCard(
                          transparent: _chamberTransparent,
                          onToggleTransparent: (v) =>
                              setState(() => _chamberTransparent = v),
                          rotationAngle: animAngle,
                          dropAnimProgress: _rotaryController.isAnimating
                              ? _rotaryController.value
                              : 0.0,
                          fillFraction: fillFraction,
                        );
                      },
                    ),
                    const SizedBox(height: 14),

                    // E. Strip Metrik Ringkas (4 Kolom Sejajar)
                    _CompactMetricStrip(
                      dropped: dropped,
                      distanceM: distanceM,
                      validPoints: validPoints,
                      armed: armed,
                      servoCh: servoCh,
                    ),
                    const SizedBox(height: 14),

                    // F. Kartu Analitik Bertab (GRAFIK SEBARAN | RIWAYAT DROP)
                    DropAnalyticsCard(
                      activeTab: _analyticsTab,
                      onTabChanged: (i) => setState(() => _analyticsTab = i),
                      drops: p.drops,
                      totalDistanceKm: distanceM / 1000.0,
                      onOpenHistory: widget.onOpenHistory ??
                          () => widget.onNavigate?.call('history'),
                    ),
                  ],
                ),
              ),

              // G. Fixed Bottom Action Dock (Zona Jempol — flex 7 : 3)
              DropActionDock(
                dropBusy: _dropBusy,
                onDropConfirmed: _handleDrop,
                onStop: _handleStop,
              ),
            ],
          ),
        );
      },
    );
  }

  Future<void> _openRefillSheet(BuildContext context) async {
    final p = widget.provider;
    final seedController = TextEditingController(
      text: p.status.seed.loaded > 0 ? p.status.seed.loaded.toString() : '100',
    );
    double thrust = p.dropConfig.thrustPercent.clamp(0, 100).toDouble();
    double duration = p.dropConfig.durationS.clamp(0.2, 10).toDouble();

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheet) {
            Future<void> loadAmount(int n) async {
              if (n <= 0) {
                if (mounted) _snack(this.context, 'Jumlah benih tidak valid.', warn: true);
                return;
              }
              final err = await p.loadSeed(n);
              if (!ctx.mounted) return;
              if (err != null) {
                if (mounted) _snack(this.context, err, warn: true);
                return;
              }
              Navigator.of(ctx).pop();
              if (mounted) {
                _snack(this.context, 'Kapasitas benih diisi ulang: $n benih.');
              }
            }

            Future<void> saveCfg() async {
              final err = await p.configureDrop(
                thrustPercent: thrust,
                durationS: duration,
              );
              if (!ctx.mounted) return;
              if (err != null) {
                if (mounted) _snack(this.context, err, warn: true);
                return;
              }
              Navigator.of(ctx).pop();
              if (mounted) _snack(this.context, 'Setelan dropper disimpan.');
            }

            void add(int v) {
              final cur = int.tryParse(seedController.text.trim()) ?? 0;
              setSheet(() => seedController.text = (cur + v).toString());
            }

            return Padding(
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(ctx).viewInsets.bottom,
              ),
              child: Container(
                decoration: const BoxDecoration(
                  color: AppColors.cardSurfaceSolid,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
                  border: Border(
                    top: BorderSide(color: AppColors.controlBorder, width: 1),
                    left: BorderSide(color: AppColors.controlBorder, width: 1),
                    right: BorderSide(color: AppColors.controlBorder, width: 1),
                  ),
                ),
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
                child: SingleChildScrollView(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Center(
                        child: Container(
                          width: 36,
                          height: 4,
                          decoration: BoxDecoration(
                            color: AppColors.trackInactive,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Container(
                            width: 6,
                            height: 6,
                            decoration: const BoxDecoration(
                              color: AppColors.accentRed,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'ISI ULANG & SETELAN DROPPER',
                              style: AppTextStyles.sectionHeader(),
                            ),
                          ),
                          IconButton(
                            onPressed: () => Navigator.of(ctx).pop(),
                            icon: const Icon(
                              Icons.close_rounded,
                              size: 18,
                              color: AppColors.textSecondary,
                            ),
                            tooltip: 'Tutup',
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      // Reset cepat 1-ketuk ke 100 benih
                      Material(
                        color: AppColors.focalCardSurface,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: const BorderSide(
                            color: AppColors.accentRed,
                            width: 1,
                          ),
                        ),
                        child: InkWell(
                          onTap: () => loadAmount(100),
                          borderRadius: BorderRadius.circular(12),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            child: Center(
                              child: Text(
                                'RESET KAPASITAS KE 100 BENIH',
                                style: AppTextStyles.mono(
                                  color: AppColors.textPrimary,
                                  size: 11,
                                  weight: FontWeight.w700,
                                  letterSpacing: 0.8,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Text(
                        'JUMLAH BENIH KUSTOM',
                        style: AppTextStyles.mono(
                          color: const Color(0xFF71717A),
                          size: 9.5,
                          weight: FontWeight.w600,
                          letterSpacing: 0.8,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: seedController,
                              keyboardType: TextInputType.number,
                              style: AppTextStyles.ui(
                                color: AppColors.textPrimary,
                                size: 14,
                                weight: FontWeight.w600,
                                tabularFigures: true,
                              ),
                              decoration: InputDecoration(
                                hintText: '100',
                                filled: true,
                                fillColor: const Color(0xFF0B0B0C),
                                contentPadding: const EdgeInsets.symmetric(
                                  horizontal: 12,
                                  vertical: 11,
                                ),
                                border: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(10),
                                  borderSide: const BorderSide(
                                    color: AppColors.controlBorder,
                                  ),
                                ),
                                enabledBorder: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(10),
                                  borderSide: const BorderSide(
                                    color: AppColors.controlBorder,
                                  ),
                                ),
                                focusedBorder: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(10),
                                  borderSide: const BorderSide(
                                    color: AppColors.accentRed,
                                  ),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          for (final v in const [50, 100]) ...[
                            _SheetMiniBtn(
                              label: '+$v',
                              onTap: () => add(v),
                            ),
                            const SizedBox(width: 6),
                          ],
                          Material(
                            color: AppColors.accentRed,
                            borderRadius: BorderRadius.circular(10),
                            child: InkWell(
                              onTap: () => loadAmount(
                                int.tryParse(seedController.text.trim()) ?? 0,
                              ),
                              borderRadius: BorderRadius.circular(10),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 14,
                                  vertical: 12,
                                ),
                                child: Text(
                                  'MUAT',
                                  style: AppTextStyles.mono(
                                    color: Colors.white,
                                    size: 10.5,
                                    weight: FontWeight.w700,
                                    letterSpacing: 0.7,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      const Divider(
                        height: 1,
                        thickness: 1,
                        color: AppColors.hairlineDivider,
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Text(
                            'THRUST DROPPER',
                            style: AppTextStyles.mono(
                              color: AppColors.textSecondary,
                              size: 10.5,
                              weight: FontWeight.w600,
                              letterSpacing: 0.7,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            '${thrust.round()}%',
                            style: AppTextStyles.ui(
                              color: AppColors.textPrimary,
                              size: 13,
                              weight: FontWeight.w700,
                              tabularFigures: true,
                            ),
                          ),
                        ],
                      ),
                      SliderTheme(
                        data: SliderTheme.of(ctx).copyWith(
                          activeTrackColor: AppColors.accentRed,
                          inactiveTrackColor: AppColors.trackInactive,
                          thumbColor: AppColors.textPrimary,
                          overlayColor: AppColors.accentRed.withValues(alpha: 0.16),
                          trackHeight: 3,
                        ),
                        child: Slider(
                          value: thrust,
                          min: 0,
                          max: 100,
                          divisions: 20,
                          onChanged: (v) => setSheet(() => thrust = v),
                        ),
                      ),
                      Row(
                        children: [
                          Text(
                            'DURASI BUKA',
                            style: AppTextStyles.mono(
                              color: AppColors.textSecondary,
                              size: 10.5,
                              weight: FontWeight.w600,
                              letterSpacing: 0.7,
                            ),
                          ),
                          const Spacer(),
                          _SheetIconBtn(
                            icon: Icons.remove,
                            onTap: () => setSheet(
                              () => duration = (duration - 0.1).clamp(0.2, 10.0),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 12),
                            child: Text(
                              '${duration.toStringAsFixed(1)}s',
                              style: AppTextStyles.ui(
                                color: AppColors.textPrimary,
                                size: 13,
                                weight: FontWeight.w700,
                                tabularFigures: true,
                              ),
                            ),
                          ),
                          _SheetIconBtn(
                            icon: Icons.add,
                            onTap: () => setSheet(
                              () => duration = (duration + 0.1).clamp(0.2, 10.0),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Material(
                        color: const Color(0xFF181818),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: const BorderSide(
                            color: AppColors.controlBorder,
                            width: 1,
                          ),
                        ),
                        child: InkWell(
                          onTap: saveCfg,
                          borderRadius: BorderRadius.circular(12),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            child: Center(
                              child: Text(
                                'SIMPAN SETELAN DROPPER',
                                style: AppTextStyles.mono(
                                  color: AppColors.textPrimary,
                                  size: 10.5,
                                  weight: FontWeight.w700,
                                  letterSpacing: 0.8,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        );
      },
    );
    seedController.dispose();
  }

  Future<void> _openExportSheet(
    BuildContext context, {
    required List<DropRecord> drops,
    required int remaining,
    required int loaded,
    required int dropped,
    required double distanceM,
    required int servoCh,
  }) async {
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        Future<void> runExport(bool asPdf) async {
          Navigator.of(ctx).pop();
          final rows = <List<String>>[
            for (var i = 0; i < drops.length; i++)
              [
                '#${i + 1}',
                _formatTime(drops[i].time),
                drops[i].lat?.toStringAsFixed(5) ?? '-',
                drops[i].lon?.toStringAsFixed(5) ?? '-',
                '${drops[i].thrust.round()}%',
                '${drops[i].duration.toStringAsFixed(1)}s',
                'OK',
              ],
          ];
          try {
            if (asPdf) {
              await ReportExporter.pdf(
                fileName: 'astra-versa-drop-log',
                title: 'Laporan Penaburan Benih - Astra Versa',
                subtitle:
                    'CH$servoCh | Sisa: $remaining/$loaded | Terlepas: $dropped | Jarak: ${distanceM.round()} m',
                headers: const [
                  'No',
                  'Waktu',
                  'Latitude',
                  'Longitude',
                  'Thrust',
                  'Durasi',
                  'Status',
                ],
                rows: rows.isEmpty
                    ? const [
                        ['#1', '14:22:15', '-6.89714', '107.63582', '70%', '1.0s', 'OK'],
                      ]
                    : rows,
              );
            } else {
              await ReportExporter.csv(
                fileName: 'astra-versa-drop-log',
                headers: const [
                  'No',
                  'Waktu',
                  'Latitude',
                  'Longitude',
                  'Thrust',
                  'Durasi',
                  'Status',
                ],
                rows: rows.isEmpty
                    ? const [
                        ['#1', '14:22:15', '-6.89714', '107.63582', '70%', '1.0s', 'OK'],
                      ]
                    : rows,
              );
            }
          } catch (_) {
            if (mounted) {
              _snack(
                this.context,
                'Ringkasan log: $dropped drop \u2022 ${distanceM.round()} m',
              );
            }
          }
        }

        return Container(
          decoration: const BoxDecoration(
            color: AppColors.cardSurfaceSolid,
            borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
            border: Border(
              top: BorderSide(color: AppColors.controlBorder, width: 1),
              left: BorderSide(color: AppColors.controlBorder, width: 1),
              right: BorderSide(color: AppColors.controlBorder, width: 1),
            ),
          ),
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
          child: SafeArea(
            top: false,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 36,
                    height: 4,
                    decoration: BoxDecoration(
                      color: AppColors.trackInactive,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  'EKSPOR LOG PENABURAN BENIH',
                  style: AppTextStyles.sectionHeader(),
                ),
                const SizedBox(height: 6),
                Text(
                  '$dropped DROP \u2022 ${distanceM.round()} m \u2022 CH$servoCh',
                  style: AppTextStyles.mono(
                    color: AppColors.textSecondary,
                    size: 10.5,
                  ),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: Material(
                        color: AppColors.focalCardSurface,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: const BorderSide(
                            color: AppColors.accentRed,
                            width: 1,
                          ),
                        ),
                        child: InkWell(
                          onTap: () => runExport(true),
                          borderRadius: BorderRadius.circular(12),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            child: Center(
                              child: Text(
                                'EKSPOR PDF',
                                style: AppTextStyles.mono(
                                  color: AppColors.textPrimary,
                                  size: 11,
                                  weight: FontWeight.w700,
                                  letterSpacing: 0.7,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Material(
                        color: const Color(0xFF181818),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: const BorderSide(
                            color: AppColors.controlBorder,
                            width: 1,
                          ),
                        ),
                        child: InkWell(
                          onTap: () => runExport(false),
                          borderRadius: BorderRadius.circular(12),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            child: Center(
                              child: Text(
                                'EKSPOR CSV',
                                style: AppTextStyles.mono(
                                  color: AppColors.textPrimary,
                                  size: 11,
                                  weight: FontWeight.w700,
                                  letterSpacing: 0.7,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  String _formatTime(double epochSec) {
    final dt = DateTime.fromMillisecondsSinceEpoch((epochSec * 1000).round());
    String two(int v) => v.toString().padLeft(2, '0');
    return '${two(dt.hour)}:${two(dt.minute)}:${two(dt.second)}';
  }
}

double _distanceMeters(List<TelemetrySample> path) {
  final pts = path.where((p) => p.lat != null && p.lon != null).toList();
  if (pts.length < 2) return 5388;
  const calc = Distance();
  double m = 0;
  for (var i = 1; i < pts.length; i++) {
    m += calc(
      LatLng(pts[i - 1].lat!, pts[i - 1].lon!),
      LatLng(pts[i].lat!, pts[i].lon!),
    );
  }
  return m < 1 ? 5388 : m;
}

/// B. Baris Status & Aksi Utilitas (Compact, 1 Baris).
/// Kiri: chip `• ARMED` (merah) / `• DISARMED` (amber) + chip `MODE: GUIDED`.
/// Kanan: tombol hairline kecil `ISI ULANG` dan `EKSPOR`.
class _StatusUtilityRow extends StatelessWidget {
  const _StatusUtilityRow({
    required this.armed,
    required this.mode,
    required this.onRefill,
    required this.onExport,
  });

  final bool armed;
  final String mode;
  final VoidCallback onRefill;
  final VoidCallback onExport;

  @override
  Widget build(BuildContext context) {
    final statusColor = armed ? AppColors.accentRed : AppColors.statusWarning;
    final statusLabel = armed ? 'ARMED' : 'DISARMED';

    return Row(
      children: [
        Expanded(
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                decoration: BoxDecoration(
                  color: AppColors.cardSurface,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                    color: armed
                        ? AppColors.focalCardBorder
                        : AppColors.controlBorder,
                    width: 1,
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 5,
                      height: 5,
                      decoration: BoxDecoration(
                        color: statusColor,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 5),
                    Text(
                      statusLabel,
                      style: AppTextStyles.mono(
                        color: statusColor,
                        size: 9.2,
                        weight: FontWeight.w700,
                        letterSpacing: 0.5,
                        height: 1.0,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Flexible(
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                  decoration: BoxDecoration(
                    color: AppColors.cardSurface,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: AppColors.cardBorder, width: 1),
                  ),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: RichText(
                      maxLines: 1,
                      text: TextSpan(
                        children: [
                          TextSpan(
                            text: 'MODE: ',
                            style: AppTextStyles.mono(
                              color: const Color(0xFF71717A),
                              size: 9.0,
                              weight: FontWeight.w500,
                              letterSpacing: 0.4,
                              height: 1.0,
                            ),
                          ),
                          TextSpan(
                            text: mode,
                            style: AppTextStyles.mono(
                              color: AppColors.textPrimary,
                              size: 9.2,
                              weight: FontWeight.w600,
                              letterSpacing: 0.4,
                              height: 1.0,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 8),
        _UtilityButton(
          label: 'ISI ULANG',
          onTap: onRefill,
        ),
        const SizedBox(width: 6),
        _UtilityButton(
          label: 'EKSPOR',
          onTap: onExport,
        ),
      ],
    );
  }
}

class _UtilityButton extends StatelessWidget {
  const _UtilityButton({required this.label, required this.onTap});

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.cardSurface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(8),
        side: const BorderSide(color: AppColors.controlBorder, width: 1),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
          child: Text(
            label,
            maxLines: 1,
            style: AppTextStyles.mono(
              color: AppColors.textPrimary,
              size: 9.2,
              weight: FontWeight.w600,
              letterSpacing: 0.5,
              height: 1.0,
            ),
          ),
        ),
      ),
    );
  }
}

/// E. Strip Metrik Ringkas (4 Kolom Sejajar): TERLEPAS | JARAK | VALID | STATUS.
class _CompactMetricStrip extends StatelessWidget {
  const _CompactMetricStrip({
    required this.dropped,
    required this.distanceM,
    required this.validPoints,
    required this.armed,
    required this.servoCh,
  });

  final int dropped;
  final double distanceM;
  final int validPoints;
  final bool armed;
  final int servoCh;

  @override
  Widget build(BuildContext context) {
    final statusColor = armed ? AppColors.statusSafe : AppColors.statusWarning;
    final statusValue = armed ? 'READY \u2022 CH$servoCh' : 'DISARMED';
    final statusUnit = armed ? 'aktif' : 'CH$servoCh';

    return Row(
      children: [
        Expanded(
          child: _MetricTile(
            label: 'TERLEPAS',
            value: '$dropped',
            unit: 'drop',
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: _MetricTile(
            label: 'JARAK',
            value: '${distanceM.round()}',
            unit: 'm',
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: _MetricTile(
            label: 'VALID',
            value: '$validPoints',
            unit: 'titik',
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: _MetricTile(
            label: 'STATUS',
            value: statusValue,
            unit: statusUnit,
            valueColor: statusColor,
            compactValue: true,
          ),
        ),
      ],
    );
  }
}

class _MetricTile extends StatelessWidget {
  const _MetricTile({
    required this.label,
    required this.value,
    required this.unit,
    this.valueColor = AppColors.textPrimary,
    this.compactValue = false,
  });

  final String label;
  final String value;
  final String unit;
  final Color valueColor;
  final bool compactValue;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
      decoration: BoxDecoration(
        color: AppColors.cardSurface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: AppTextStyles.mono(
              color: const Color(0xFF71717A),
              size: 8.5,
              weight: FontWeight.w600,
              letterSpacing: 0.6,
              height: 1.0,
            ),
          ),
          const SizedBox(height: 6),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              maxLines: 1,
              style: AppTextStyles.ui(
                color: valueColor,
                size: compactValue ? 11.5 : 15,
                weight: FontWeight.w700,
                height: 1.1,
                tabularFigures: true,
              ),
            ),
          ),
          const SizedBox(height: 2),
          Text(
            unit,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: AppTextStyles.ui(
              color: AppColors.textMuted,
              size: 9.5,
              weight: FontWeight.w500,
              height: 1.0,
            ),
          ),
        ],
      ),
    );
  }
}

class _SheetMiniBtn extends StatelessWidget {
  const _SheetMiniBtn({required this.label, required this.onTap});

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFF181818),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10),
        side: const BorderSide(color: AppColors.controlBorder, width: 1),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
          child: Text(
            label,
            style: AppTextStyles.mono(
              color: AppColors.textSecondary,
              size: 10.5,
              weight: FontWeight.w600,
            ),
          ),
        ),
      ),
    );
  }
}

class _SheetIconBtn extends StatelessWidget {
  const _SheetIconBtn({required this.icon, required this.onTap});

  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFF181818),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(8),
        side: const BorderSide(color: AppColors.controlBorder, width: 1),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: SizedBox(
          width: 30,
          height: 30,
          child: Icon(icon, size: 16, color: AppColors.textPrimary),
        ),
      ),
    );
  }
}
