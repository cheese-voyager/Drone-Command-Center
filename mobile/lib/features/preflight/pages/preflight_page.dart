import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/repositories/drone_repository.dart';
import '../../../shared/widgets/ambient_crimson_background.dart';
import '../../dashboard/providers/dashboard_provider.dart';
import '../../shell/app_shell.dart';
import '../widgets/dotwave_boot_widgets.dart';

/// Auto-Boot Loading Screen bertema **Dotwave / Nothing OS (Dark Theme)** untuk
/// Astra Versa Ground Control Station. Otomatis bertransisi ke `Overview`
/// setelah animasi boot selesai tanpa interaksi manual.
class PreflightPage extends StatefulWidget {
  const PreflightPage({
    super.key,
    required this.themeMode,
    this.provider,
    this.bootDuration = const Duration(milliseconds: 2500),
    this.redirectDelay = const Duration(milliseconds: 220),
  });

  final ValueNotifier<ThemeMode> themeMode;
  final DashboardProvider? provider;
  final Duration bootDuration;
  final Duration redirectDelay;

  @override
  State<PreflightPage> createState() => _PreflightPageState();
}

class _PreflightPageState extends State<PreflightPage>
    with TickerProviderStateMixin {
  late final AnimationController _waveController;
  late final AnimationController _bootController;
  late final Animation<double> _bootCurve;
  Timer? _redirectTimer;
  bool _launched = false;

  @override
  void initState() {
    super.initState();

    _waveController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat();

    _bootController = AnimationController(
      vsync: this,
      duration: widget.bootDuration,
    );

    _bootCurve = CurvedAnimation(
      parent: _bootController,
      curve: Curves.easeInOutCubic,
    );

    _bootController.addStatusListener((status) {
      if (status == AnimationStatus.completed && !_launched) {
        _redirectTimer?.cancel();
        _redirectTimer = Timer(widget.redirectDelay, _launchToDashboard);
      }
    });

    // Pre-inisialisasi koneksi secara non-blocking (fire-and-forget);
    // tidak pernah menahan atau memblokir bootController.
    if (widget.provider == null) {
      unawaited(_prewarmBackend());
    }

    _bootController.forward();
  }

  Future<void> _prewarmBackend() async {
    final repo = DroneRepository();
    try {
      await repo.status().timeout(const Duration(seconds: 2));
    } catch (_) {
      // Abaikan jika backend/internet offline agar boot tetap mulus
    } finally {
      repo.close();
    }
  }

  void _launchToDashboard() {
    if (!mounted || _launched) return;
    _launched = true;
    _waveController.stop();
    Navigator.of(context).pushReplacement(
      PageRouteBuilder<void>(
        transitionDuration: const Duration(milliseconds: 350),
        pageBuilder: (context, animation, secondaryAnimation) => AppShell(
          themeMode: widget.themeMode,
          provider: widget.provider,
        ),
        transitionsBuilder: (context, animation, secondaryAnimation, child) {
          return FadeTransition(
            opacity: CurvedAnimation(
              parent: animation,
              curve: Curves.easeOut,
            ),
            child: child,
          );
        },
      ),
    );
  }

  @override
  void dispose() {
    _redirectTimer?.cancel();
    _waveController.dispose();
    _bootController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      body: AmbientCrimsonBackground(
        child: SafeArea(
          child: AnimatedBuilder(
            animation: Listenable.merge([_waveController, _bootCurve]),
            builder: (context, _) {
              final progress = _bootCurve.value.clamp(0.0, 1.0);
              final progressPercent = (progress * 100).round();

              return LayoutBuilder(
                builder: (context, constraints) {
                  final compactH = constraints.maxHeight < 680;
                  final frameSize = compactH ? 162.0 : 196.0;
                  final logoSize = compactH ? 128.0 : 154.0;
                  final waveHeight = compactH ? 88.0 : 112.0;

                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // A. Top Metadata Bar (Compact, Tanpa Divider)
                      Padding(
                        padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
                        child: Row(
                          children: [
                            Expanded(
                              flex: 6,
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  'DRN-01 \u2022 LAB I-WILL ITENAS',
                                  maxLines: 1,
                                  style: AppTextStyles.mono(
                                    color: const Color(0xFF71717A),
                                    size: 11,
                                    weight: FontWeight.w500,
                                    letterSpacing: 1.0,
                                    height: 1.0,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              flex: 4,
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: Alignment.centerRight,
                                child: Text(
                                  'SYSTEM BOOT \u2022 $progressPercent%',
                                  maxLines: 1,
                                  style: AppTextStyles.mono(
                                    color: const Color(0xFF71717A),
                                    size: 11,
                                    weight: FontWeight.w500,
                                    letterSpacing: 0.9,
                                    height: 1.0,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),

                      const Spacer(flex: 3),

                      // B. Centerpiece — Stealth Emblem & Corner Viewfinder + Tipografi Brand
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 24),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            StealthEmblemFrame(
                              frameSize: frameSize,
                              logoSize: logoSize,
                            ),
                            SizedBox(height: compactH ? 16 : 24),
                            FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                'ASTRA VERSA',
                                maxLines: 1,
                                style: AppTextStyles.dotDisplay(
                                  color: AppColors.textPrimary,
                                  size: 30,
                                  weight: 700,
                                  letterSpacing: 3.0,
                                  height: 1.0,
                                ),
                              ),
                            ),
                            const SizedBox(height: 8),
                            FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                'GROUND CONTROL STATION \u2022 V2.4',
                                maxLines: 1,
                                style: AppTextStyles.mono(
                                  color: const Color(0xFF71717A),
                                  size: 11.2,
                                  weight: FontWeight.w500,
                                  letterSpacing: 1.8,
                                  height: 1.1,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),

                      const Spacer(flex: 4),

                      // C. Lower-Middle — Dotwave Spectral Matrix + Segmented Progress Bar
                      Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 420),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 24),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                DotwaveSpectralWave(
                                  wavePhase: _waveController.value,
                                  progress: progress,
                                  height: waveHeight,
                                ),
                                const SizedBox(height: 18),
                                BootSegmentedProgressBar(progress: progress),
                              ],
                            ),
                          ),
                        ),
                      ),

                      // D. Area Bawah — Clean Negative Space (Wajib Kosong)
                      const Spacer(flex: 3),
                    ],
                  );
                },
              );
            },
          ),
        ),
      ),
    );
  }
}
