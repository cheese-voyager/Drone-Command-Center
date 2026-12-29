import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../shared/widgets/ambient_crimson_background.dart';
import '../../../shared/widgets/dotwave_header.dart';
import '../../dashboard/providers/dashboard_provider.dart';
import '../widgets/thruster_action_dock.dart';
import '../widgets/thruster_param_card.dart';
import '../widgets/thruster_radar_hero.dart';
import '../widgets/thruster_scope_card.dart';

const double motorTestMaxPercent = 30.0;

bool isMotorTarget(String target) => target != 'seeder';

String? validateThrusterTest({
  required String target,
  required bool armed,
  required double thrustPercent,
  required double durationS,
}) {
  if (thrustPercent < 0 || thrustPercent > 100 || durationS <= 0) {
    return 'Thrust 0-100% dan durasi lebih dari 0 detik.';
  }
  if (isMotorTarget(target) && armed) {
    return 'Tes motor ditolak saat drone ARMED. Disarm drone terlebih dahulu.';
  }
  if (isMotorTarget(target) && thrustPercent > motorTestMaxPercent) {
    return 'Tes motor maksimal ${motorTestMaxPercent.round()}%.';
  }
  return null;
}

/// Halaman `TES THRUSTER` (`/thruster`) — Dotwave / Nothing OS (Dark Theme).
/// Pure Flutter code (+ aset foto drone asli monokrom), tanpa BackdropFilter,
/// tanpa neon drop shadow, tanpa `dart:io` (aman di Web Chrome & Android).
class ThrusterTestPage extends StatefulWidget {
  const ThrusterTestPage({
    super.key,
    required this.provider,
    this.onBack,
    this.onNavigate,
    this.onOpenSettings,
    this.onOpenMenu,
  });

  final DashboardProvider provider;
  final VoidCallback? onBack;
  final ValueChanged<String>? onNavigate;
  final VoidCallback? onOpenSettings;
  final VoidCallback? onOpenMenu;

  @override
  State<ThrusterTestPage> createState() => _ThrusterTestPageState();
}

class _ThrusterTestPageState extends State<ThrusterTestPage>
    with TickerProviderStateMixin {
  late final AnimationController _spinController;
  late final AnimationController _runProgressController;

  String _target = 'all_motors';
  double _thrust = 25.0;
  double _durationS = 2.0;
  bool _running = false;
  int _runToken = 0;
  int _tab = 0; // 0 = LIVE SCOPE (PWM), 1 = HASIL UJI
  final List<ThrusterTestRunRecord> _results = [];

  @override
  void initState() {
    super.initState();
    _spinController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );
    _runProgressController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2000),
    );
  }

  @override
  void dispose() {
    _runToken++;
    _spinController.dispose();
    _runProgressController.dispose();
    super.dispose();
  }

  String _targetLabel(String t) {
    switch (t) {
      case 'all_motors':
        return 'SEMUA MOTOR';
      case 'motor_1':
        return 'M1';
      case 'motor_2':
        return 'M2';
      case 'motor_3':
        return 'M3';
      case 'motor_4':
        return 'M4';
      case 'seeder':
        return 'SEEDER (CH9)';
      default:
        return t.toUpperCase();
    }
  }

  String _nowStamp() {
    final now = DateTime.now();
    String two(int v) => v.toString().padLeft(2, '0');
    return '${two(now.hour)}:${two(now.minute)}:${two(now.second)}';
  }

  int _activeTargetPwm(int motorId, int livePwm) {
    final base = livePwm <= 0 ? 1000 : livePwm;
    if (!_running) return base;
    if (base > 1020) return base;
    final targeted = _target == 'all_motors' || _target == 'motor_$motorId';
    if (!targeted) return base;
    return (1000 + (_thrust / 100.0) * 1000).round().clamp(1000, 2000);
  }

  void _recordResult({
    required String targetLabel,
    required double thrustPercent,
    required double durationS,
    required int peakPwm,
    required bool ok,
    required String statusLabel,
  }) {
    _results.insert(
      0,
      ThrusterTestRunRecord(
        targetLabel: targetLabel,
        thrustPercent: thrustPercent,
        durationS: durationS,
        peakPwm: peakPwm,
        statusLabel: statusLabel,
        ok: ok,
        timeText: _nowStamp(),
      ),
    );
    if (_results.length > 20) _results.removeLast();
  }

  Future<void> _runTest() async {
    final armed = widget.provider.status.armed;
    final err = validateThrusterTest(
      target: _target,
      armed: armed,
      thrustPercent: _thrust,
      durationS: _durationS,
    );
    if (err != null) {
      _snack(err, warn: true);
      return;
    }

    final token = ++_runToken;
    final targetSnapshot = _target;
    final targetLabel = _targetLabel(targetSnapshot);
    final thrustSnapshot = _thrust;
    final durationSnapshot = _durationS;
    final peakPwm = (1000 + (thrustSnapshot / 100.0) * 1000).round().clamp(1000, 2000);

    _runProgressController.duration = Duration(
      milliseconds: (durationSnapshot * 1000).round().clamp(500, 30000),
    );
    setState(() => _running = true);
    _spinController.repeat();
    final animFuture = _runProgressController.forward(from: 0);

    final result = await widget.provider.testThruster(
      target: targetSnapshot,
      thrustPercent: thrustSnapshot,
      durationS: durationSnapshot,
    );

    if (!mounted || token != _runToken) return;

    if (result == null) {
      _spinController.stop();
      _spinController.reset();
      _runProgressController.stop();
      _runProgressController.reset();
      setState(() {
        _running = false;
        _recordResult(
          targetLabel: targetLabel,
          thrustPercent: thrustSnapshot,
          durationS: durationSnapshot,
          peakPwm: 1000,
          ok: false,
          statusLabel: 'ABORT',
        );
      });
      _snack(
        widget.provider.error ?? 'Gagal mengirim tes thruster.',
        warn: true,
      );
      return;
    }

    try {
      await animFuture;
    } catch (_) {
      // Dibatalkan oleh STOP ALL atau dispose
      return;
    }

    if (!mounted || token != _runToken) return;
    _spinController.stop();
    _spinController.reset();
    _runProgressController.reset();
    setState(() {
      _running = false;
      _recordResult(
        targetLabel: targetLabel,
        thrustPercent: thrustSnapshot,
        durationS: durationSnapshot,
        peakPwm: peakPwm,
        ok: true,
        statusLabel: 'OK',
      );
    });
    _snack('Tes $targetLabel selesai (${thrustSnapshot.round()}% \u2022 ${durationSnapshot.toStringAsFixed(1)}s).');
  }

  Future<void> _stopAll() async {
    final wasRunning = _running;
    final targetLabel = _targetLabel(_target);
    final thrustSnapshot = _thrust;
    final durationSnapshot = _durationS;

    if (wasRunning) {
      _runToken++;
      _spinController.stop();
      _spinController.reset();
      _runProgressController.stop();
      _runProgressController.reset();
      setState(() {
        _running = false;
        _recordResult(
          targetLabel: targetLabel,
          thrustPercent: thrustSnapshot,
          durationS: durationSnapshot,
          peakPwm: 1000,
          ok: false,
          statusLabel: 'ABORT',
        );
      });
    }

    final res = await widget.provider.emergencyStop();
    if (!mounted) return;
    _snack(
      res.error ??
          (res.result?.stopped == true
              ? 'STOP ALL berhasil: semua aktuator dihentikan.'
              : 'STOP ALL dikirim.'),
      warn: res.error != null || res.result?.stopped != true,
    );
  }

  void _snack(String msg, {bool warn = false}) {
    if (!mounted) return;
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
        final armed = s.armed;
        final voltage = s.voltage ?? 13.6;
        final current = s.current ?? 0.0;
        final sats = s.gps.satellitesVisible ?? s.satellites ?? 12;
        final ready = p.backendOnline || s.connected;

        int rawPwm(int id) {
          for (final m in s.motors) {
            if (m.id == id) return m.pwm;
          }
          return 1000;
        }

        final m1Pwm = _activeTargetPwm(1, rawPwm(1));
        final m2Pwm = _activeTargetPwm(2, rawPwm(2));
        final m3Pwm = _activeTargetPwm(3, rawPwm(3));
        final m4Pwm = _activeTargetPwm(4, rawPwm(4));

        return AmbientCrimsonBackground(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // A. Sticky Header seragam (tanpa tombol ? dan tanpa STOP ALL duplikat)
              DotwaveHeader(
                title: 'TES THRUSTER',
                subtitle: 'UJI AKTUATOR & KALIBRASI PROPULSI \u2022 DRN-01',
                ready: ready,
                onMenu: widget.onOpenMenu ?? widget.onBack,
              ),

              // Konten scrollable
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 18),
                  children: [
                    // B. Baris Status Telemetri Ringkas (1 baris, 4 chip hairline)
                    _CompactTelemetryRow(
                      armed: armed,
                      sats: sats,
                      voltage: voltage,
                      current: current,
                    ),
                    const SizedBox(height: 14),

                    // C. Kartu Hero Visualisasi Unit & Telemetri Real-Time
                    AnimatedBuilder(
                      animation: _spinController,
                      builder: (context, _) => ThrusterRadarHeroCard(
                        running: _running,
                        selectedTarget: _target,
                        spinPhase: _spinController.value,
                        m1Pwm: m1Pwm,
                        m2Pwm: m2Pwm,
                        m3Pwm: m3Pwm,
                        m4Pwm: m4Pwm,
                      ),
                    ),
                    const SizedBox(height: 14),

                    // D. Kartu Parameter & Target Pengujian
                    ThrusterParamCard(
                      target: _target,
                      thrust: _thrust,
                      durationS: _durationS,
                      onTarget: (v) => setState(() => _target = v),
                      onThrust: (v) => setState(() => _thrust = v),
                      onDuration: (v) =>
                          setState(() => _durationS = v.clamp(0.5, 30.0)),
                    ),
                    const SizedBox(height: 14),

                    // E. Kartu Analitik Bertab (LIVE SCOPE (PWM) | HASIL UJI)
                    AnimatedBuilder(
                      animation: _spinController,
                      builder: (context, _) => ThrusterScopeCard(
                        activeTab: _tab,
                        onTabChanged: (i) => setState(() => _tab = i),
                        m1Pwm: m1Pwm,
                        m2Pwm: m2Pwm,
                        m3Pwm: m3Pwm,
                        m4Pwm: m4Pwm,
                        durationS: _durationS,
                        phase: _spinController.value,
                        running: _running,
                        results: _results,
                      ),
                    ),
                  ],
                ),
              ),

              // F. Fixed Bottom Action Dock (Zona Jempol, tanpa teks footer)
              AnimatedBuilder(
                animation: _runProgressController,
                builder: (context, _) => ThrusterActionDock(
                  running: _running,
                  progress: _runProgressController.value,
                  onRun: _runTest,
                  onStopAll: _stopAll,
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

/// B. Baris Status Telemetri Ringkas (1 Baris, 4 chip hairline sejajar):
/// `• DISARMED` (amber/merah) | `GPS: 12 SAT` | `13.6V` | `0.0A`.
class _CompactTelemetryRow extends StatelessWidget {
  const _CompactTelemetryRow({
    required this.armed,
    required this.sats,
    required this.voltage,
    required this.current,
  });

  final bool armed;
  final int sats;
  final double voltage;
  final double current;

  @override
  Widget build(BuildContext context) {
    final armColor = armed ? AppColors.accentRed : AppColors.statusWarning;
    final armLabel = armed ? 'ARMED' : 'DISARMED';

    return Row(
      children: [
        Expanded(
          flex: 3,
          child: _TelemetryChip(
            leadingDotColor: armColor,
            text: armLabel,
            textColor: armColor,
            borderColor:
                armed ? AppColors.focalCardBorder : AppColors.cardBorder,
          ),
        ),
        const SizedBox(width: 6),
        Expanded(
          flex: 3,
          child: _TelemetryChip(
            text: 'GPS: $sats SAT',
            textColor: AppColors.textPrimary,
          ),
        ),
        const SizedBox(width: 6),
        Expanded(
          flex: 2,
          child: _TelemetryChip(
            text: '${voltage.toStringAsFixed(1)}V',
            textColor: AppColors.textPrimary,
          ),
        ),
        const SizedBox(width: 6),
        Expanded(
          flex: 2,
          child: _TelemetryChip(
            text: '${current.toStringAsFixed(1)}A',
            textColor: AppColors.textSecondary,
          ),
        ),
      ],
    );
  }
}

class _TelemetryChip extends StatelessWidget {
  const _TelemetryChip({
    required this.text,
    required this.textColor,
    this.leadingDotColor,
    this.borderColor = AppColors.cardBorder,
  });

  final String text;
  final Color textColor;
  final Color? leadingDotColor;
  final Color borderColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 7),
      decoration: BoxDecoration(
        color: AppColors.cardSurface,
        borderRadius: BorderRadius.circular(9),
        border: Border.all(color: borderColor, width: 1),
      ),
      alignment: Alignment.center,
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (leadingDotColor != null) ...[
              Container(
                width: 5,
                height: 5,
                decoration: BoxDecoration(
                  color: leadingDotColor,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 5),
            ],
            Text(
              text,
              maxLines: 1,
              style: AppTextStyles.ui(
                color: textColor,
                size: 10.5,
                weight: FontWeight.w600,
                letterSpacing: 0.3,
                height: 1.0,
                tabularFigures: true,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
