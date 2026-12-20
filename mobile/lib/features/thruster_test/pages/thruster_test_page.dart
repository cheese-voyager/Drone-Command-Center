import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../dashboard/dashboard_colors.dart';
import '../../dashboard/providers/dashboard_provider.dart';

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

class _ThrusterTestPageState extends State<ThrusterTestPage> {
  String _target = 'all_motors';
  double _thrust = 25;
  int _duration = 2;
  bool _running = false;
  int _tab = 0;
  final List<_TestResult> _results = [];

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.provider,
      builder: (context, _) {
        final s = widget.provider.status;
        final armed = s.armed;
        final voltage = s.voltage;
        final current = s.current;
        final fix = s.gps.fixType ?? s.gpsFix;
        final sats = s.gps.satellitesVisible ?? s.satellites;
        final motors = s.motors;
        int pwmFor(int id) {
          for (final m in motors) { if (m.id == id) return m.pwm; }
          return 0;
        }
        double pctFor(int id) {
          for (final m in motors) { if (m.id == id) return m.percent; }
          return 0;
        }
        final motorStatus = !widget.provider.backendOnline && !s.connected
            ? 'STANDBY \u2022 SIAP UJI'
            : (s.armed ? 'ARMED \u2022 MOTOR LOCKED' : 'STANDBY \u2022 SIAP UJI');

        return ColoredBox(
          color: DashboardLightColors.bg,
          child: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(14, 10, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _Header(
                    armed: armed,
                    fix: fix,
                    sats: sats,
                    voltage: voltage,
                    current: current,
                    onOpenMenu: widget.onOpenMenu ?? widget.onBack,
                    onHelp: () => _showSafety(context),
                    onStopAll: _stopAll,
                  ),
                  const SizedBox(height: 12),
                  _HeroCard(
                    motorStatus: motorStatus,
                    armed: armed,
                    m1Pwm: pwmFor(1), m1Pct: pctFor(1),
                    m2Pwm: pwmFor(2), m2Pct: pctFor(2),
                    m3Pwm: pwmFor(3), m3Pct: pctFor(3),
                    m4Pwm: pwmFor(4), m4Pct: pctFor(4),
                  ),
                  const SizedBox(height: 12),
                  _ParamCard(
                    target: _target,
                    thrust: _thrust,
                    duration: _duration,
                    onTarget: (v) => setState(() => _target = v),
                    onThrust: (v) => setState(() => _thrust = v),
                    onDuration: (v) => setState(() => _duration = v.clamp(1, 30)),
                  ),
                  const SizedBox(height: 12),
                  _ActionBar(running: _running, onRun: _runTest, onStop: _stopAll),
                  const SizedBox(height: 12),
                  _ScopeCard(tab: _tab, onTab: (i) => setState(() => _tab = i), m1: pctFor(1), m2: pctFor(2), m3: pctFor(3), m4: pctFor(4), results: _results),
                  const SizedBox(height: 8),
                  Text('Target: ${_targetLabel(_target)} \u2022 Batas Target: 30% \u2022 Status: ${_running ? "Menguji..." : "Siap Jalankan"}', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: DashboardLightColors.textMuted)),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  String _targetLabel(String t) {
    switch (t) {
      case 'all_motors': return 'Semua Motor';
      case 'motor_1': return 'M1';
      case 'motor_2': return 'M2';
      case 'motor_3': return 'M3';
      case 'motor_4': return 'M4';
      case 'seeder': return 'Seeder (CH9)';
      default: return t;
    }
  }

  Future<void> _runTest() async {
    final armed = widget.provider.status.armed;
    final err = validateThrusterTest(target: _target, armed: armed, thrustPercent: _thrust, durationS: _duration.toDouble());
    if (err != null) { _snack(err, warn: true); return; }
    setState(() => _running = true);
    final result = await widget.provider.testThruster(target: _target, thrustPercent: _thrust, durationS: _duration.toDouble());
    if (!mounted) return;
    setState(() {
      _running = false;
      _results.insert(0, _TestResult(target: _targetLabel(_target), thrust: _thrust, duration: _duration, ok: result != null, message: result != null ? 'OK' : (widget.provider.error ?? 'Gagal')));
      if (_results.length > 20) _results.removeLast();
    });
    _snack(result != null ? 'Tes ${_targetLabel(_target)} terkirim.' : (widget.provider.error ?? 'Gagal mengirim tes thruster.'), warn: result == null);
  }

  Future<void> _stopAll() async {
    final res = await widget.provider.emergencyStop();
    if (!mounted) return;
    _snack(res.error ?? (res.result?.stopped == true ? 'STOP ALL berhasil.' : 'STOP ALL dikirim.'), warn: res.error != null || res.result?.stopped != true);
  }

  void _snack(String msg, {bool warn = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg), backgroundColor: warn ? DashboardLightColors.warn : null, duration: const Duration(seconds: 2)));
  }

  void _showSafety(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 20),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Center(child: Container(width: 36, height: 4, decoration: BoxDecoration(color: const Color(0xFFE2E8F0), borderRadius: BorderRadius.circular(4)))),
          const SizedBox(height: 12),
          const Text('Prosedur Keselamatan Uji', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: DashboardLightColors.text)),
          const SizedBox(height: 12),
          for (final t in const [
            'Lepas baling-baling sebelum uji motor 1–4.',
            'Status drone wajib DISARMED sebelum uji motor.',
            'Uji seeder (CH9) tidak mengurangi stok benih.',
            'Tekan STOP jika putaran abnormal.',
          ])
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Icon(Icons.check_circle_rounded, size: 18, color: DashboardLightColors.ok),
                const SizedBox(width: 10),
                Expanded(child: Text(t, style: const TextStyle(fontSize: 12.5, color: DashboardLightColors.text, height: 1.35))),
              ]),
            ),
        ]),
      ),
    );
  }
}

class _TestResult {
  const _TestResult({required this.target, required this.thrust, required this.duration, required this.ok, required this.message});
  final String target; final double thrust; final int duration; final bool ok; final String message;
}
class _Header extends StatelessWidget {
  const _Header({required this.armed, required this.fix, required this.sats, required this.voltage, required this.current, required this.onOpenMenu, required this.onHelp, required this.onStopAll});
  final bool armed; final int? fix; final int? sats; final double? voltage; final double? current;
  final VoidCallback? onOpenMenu; final VoidCallback onHelp; final VoidCallback onStopAll;
  @override
  Widget build(BuildContext context) {
    final gps = 'GPS ${fix == null ? "--" : "${fix}D"} \u2022 ${sats == null ? "--" : "$sats"} SAT';
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _CircleBtn(icon: Icons.menu_rounded, onTap: onOpenMenu),
        const SizedBox(width: 10),
        const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Tes Thruster', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: DashboardLightColors.text, letterSpacing: -0.2)),
          Text('Uji Aktuator & Kalibrasi Propulsi', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
        ])),
        const SizedBox(width: 8),
        _CircleBtn(icon: Icons.question_mark_rounded, onTap: onHelp),
        const SizedBox(width: 8),
        InkWell(
          onTap: onStopAll,
          borderRadius: BorderRadius.circular(999),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
            decoration: BoxDecoration(color: const Color(0xFFFEF2F2), borderRadius: BorderRadius.circular(999), border: Border.all(color: const Color(0xFFFECACA))),
            child: const Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(Icons.stop_circle_rounded, size: 15, color: DashboardLightColors.danger),
              SizedBox(width: 6),
              Text('STOP ALL', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: DashboardLightColors.danger)),
            ]),
          ),
        ),
      ]),
      const SizedBox(height: 8),
      Wrap(spacing: 6, runSpacing: 6, children: [
        _Pill(icon: Icons.circle, iconSize: 8, iconColor: armed ? DashboardLightColors.ok : DashboardLightColors.warn, label: '\u2022 ${armed ? "ARMED" : "DISARMED"}'),
        _Pill(icon: Icons.satellite_alt_rounded, iconColor: DashboardLightColors.indigo, label: '\u2022 $gps'),
        _Pill(icon: Icons.bolt_rounded, iconColor: DashboardLightColors.sky, label: '\u2022 ${voltage == null ? "-- V" : "${voltage!.toStringAsFixed(1)} V"}'),
        _Pill(icon: Icons.electric_bolt_rounded, iconColor: DashboardLightColors.sky, label: '\u2022 ${current == null ? "-- A" : "${current!.toStringAsFixed(1)} A"}'),
      ]),
    ]);
  }
}

class _CircleBtn extends StatelessWidget {
  const _CircleBtn({required this.icon, required this.onTap});
  final IconData icon; final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      shape: const CircleBorder(side: BorderSide(color: Color(0xFFE2E8F0))),
      child: InkWell(customBorder: const CircleBorder(), onTap: onTap, child: SizedBox(width: 36, height: 36, child: Icon(icon, size: 18, color: DashboardLightColors.text))),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.icon, required this.label, this.iconColor, this.iconSize = 13});
  final IconData icon; final String label; final Color? iconColor; final double iconSize;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(999), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: iconSize, color: iconColor ?? DashboardLightColors.textMuted),
        const SizedBox(width: 6),
        Text(label, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
      ]),
    );
  }
}
class _HeroCard extends StatelessWidget {
  const _HeroCard({required this.motorStatus, required this.armed, required this.m1Pwm, required this.m1Pct, required this.m2Pwm, required this.m2Pct, required this.m3Pwm, required this.m3Pct, required this.m4Pwm, required this.m4Pct});
  final String motorStatus; final bool armed;
  final int m1Pwm; final double m1Pct; final int m2Pwm; final double m2Pct; final int m3Pwm; final double m3Pct; final int m4Pwm; final double m4Pct;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE2E8F0))),
      padding: const EdgeInsets.all(14),
      child: Column(children: [
        Row(children: [
          const Expanded(child: Text('Visualisasi Unit & Telemetri Real-Time', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: DashboardLightColors.text))),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(color: const Color(0xFFECFDF5), borderRadius: BorderRadius.circular(999), border: Border.all(color: const Color(0xFFA7F3D0))),
            child: Text(armed ? 'LOCKED' : 'SIAP UJI', style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: DashboardLightColors.ok)),
          ),
        ]),
        const SizedBox(height: 10),
        LayoutBuilder(builder: (context, c) {
          final narrow = c.maxWidth < 620;
          final radar = SizedBox(
            height: 230,
            child: Stack(alignment: Alignment.center, children: [
              Positioned.fill(child: ClipRRect(borderRadius: BorderRadius.circular(14), child: Image.asset('assets/images/bg-biru.jpeg', fit: BoxFit.cover, errorBuilder: (context, e, s) => const ColoredBox(color: Color(0xFFF4F8FF))))),
              CustomPaint(size: const Size(220, 220), painter: _RadarPainter()),
              Image.asset('assets/images/operator-drone.png', width: 170, height: 170, fit: BoxFit.contain, errorBuilder: (context, e, s) => Icon(Icons.flight_rounded, size: 84, color: DashboardLightColors.indigo.withValues(alpha: 0.9))),
            ]),
          );
          Widget badge(String title, String value) => _MotorBadge(title: title, value: value);
          if (narrow) {
            return Column(children: [
              Row(children: [Expanded(child: badge('M3 (CW) \u2022 Front L', _fmt(m3Pct, m3Pwm))), const SizedBox(width: 8), Expanded(child: badge('M1 (CCW) \u2022 Front R', _fmt(m1Pct, m1Pwm)))]),
              const SizedBox(height: 8),
              radar,
              const SizedBox(height: 8),
              Row(children: [Expanded(child: badge('M2 (CCW) \u2022 Rear L', _fmt(m2Pct, m2Pwm))), const SizedBox(width: 8), Expanded(child: badge('M4 (CW) \u2022 Rear R', _fmt(m4Pct, m4Pwm)))]),
            ]);
          }
          return SizedBox(
            height: 250,
            child: Stack(children: [
              Positioned.fill(child: radar),
              Positioned(left: 0, top: 16, width: 170, child: badge('M3 (CW) \u2022 Front L', _fmt(m3Pct, m3Pwm))),
              Positioned(right: 0, top: 16, width: 170, child: badge('M1 (CCW) \u2022 Front R', _fmt(m1Pct, m1Pwm))),
              Positioned(left: 0, bottom: 16, width: 170, child: badge('M2 (CCW) \u2022 Rear L', _fmt(m2Pct, m2Pwm))),
              Positioned(right: 0, bottom: 16, width: 170, child: badge('M4 (CW) \u2022 Rear R', _fmt(m4Pct, m4Pwm))),
            ]),
          );
        }),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
          decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(999), border: Border.all(color: const Color(0xFFE2E8F0))),
          child: Text('\u2022 Motor Status: $motorStatus', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: armed ? DashboardLightColors.warn : DashboardLightColors.ok)),
        ),
      ]),
    );
  }

  static String _fmt(double pct, int pwm) => '${pct <= 0 ? "--" : "${pct.round()}%"} \u2022 ${pwm <= 0 ? "1000" : "$pwm"} PWM';
}

class _MotorBadge extends StatelessWidget {
  const _MotorBadge({required this.title, required this.value});
  final String title; final String value;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.94), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFE2E8F0)), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 8)]),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: DashboardLightColors.text)),
        const SizedBox(height: 4),
        Text(value, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: DashboardLightColors.indigo)),
      ]),
    );
  }
}

class _RadarPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    final r = size.width / 2;
    final ring = Paint()..color = const Color(0xFF6B8FCF).withValues(alpha: 0.28)..style = PaintingStyle.stroke..strokeWidth = 1;
    for (final f in [1.0, 0.74, 0.48]) { canvas.drawCircle(c, r * f, ring); }
    final cross = Paint()..color = const Color(0xFF7FA3DD).withValues(alpha: 0.20)..strokeWidth = 1;
    canvas.drawLine(Offset(c.dx - r, c.dy), Offset(c.dx + r, c.dy), cross);
    canvas.drawLine(Offset(c.dx, c.dy - r), Offset(c.dx, c.dy + r), cross);
    final tick = Paint()..color = const Color(0xFF6B8FCF).withValues(alpha: 0.35)..strokeWidth = 1;
    for (var i = 0; i < 24; i++) {
      final a = (math.pi * 2 / 24) * i;
      final inner = r * (i % 6 == 0 ? 0.90 : 0.95);
      canvas.drawLine(Offset(c.dx + math.cos(a) * inner, c.dy + math.sin(a) * inner), Offset(c.dx + math.cos(a) * r, c.dy + math.sin(a) * r), tick);
    }
  }
  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
class _ParamCard extends StatelessWidget {
  const _ParamCard({required this.target, required this.thrust, required this.duration, required this.onTarget, required this.onThrust, required this.onDuration});
  final String target; final double thrust; final int duration;
  final ValueChanged<String> onTarget; final ValueChanged<double> onThrust; final ValueChanged<int> onDuration;

  @override
  Widget build(BuildContext context) {
    const targets = [
      ('all_motors', 'Semua Motor'),
      ('motor_1', 'M1'),
      ('motor_2', 'M2'),
      ('motor_3', 'M3'),
      ('motor_4', 'M4'),
      ('seeder', 'Seeder (CH9)'),
    ];
    return Container(
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE2E8F0))),
      padding: const EdgeInsets.all(14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('Parameter & Target Pengujian', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: DashboardLightColors.text)),
        const SizedBox(height: 10),
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final t in targets)
            _ChoiceChip(label: t.$2, active: target == t.$1, onTap: () => onTarget(t.$1)),
        ]),
        const SizedBox(height: 14),
        Text('Daya Dorong / Thrust: ${thrust.round()}%', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
        SliderTheme(
          data: SliderTheme.of(context).copyWith(
            activeTrackColor: DashboardLightColors.indigo,
            inactiveTrackColor: const Color(0xFFE2E8F0),
            thumbColor: DashboardLightColors.indigo,
            overlayColor: DashboardLightColors.indigo.withValues(alpha: 0.12),
            trackHeight: 5,
          ),
          child: Slider(value: thrust, min: 0, max: 100, divisions: 20, onChanged: onThrust),
        ),
        Wrap(spacing: 8, children: [
          for (final v in [10.0, 20.0, 30.0])
            _QuickPill(label: '${v.round()}%', active: thrust.round() == v.round(), onTap: () => onThrust(v)),
        ]),
        const SizedBox(height: 14),
        Row(children: [
          Expanded(child: Text('Durasi Pengujian: ${duration}s', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: DashboardLightColors.text))),
          _Step(icon: Icons.remove, onTap: () => onDuration(duration - 1)),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 10), child: Text('${duration}s', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: DashboardLightColors.text))),
          _Step(icon: Icons.add, onTap: () => onDuration(duration + 1)),
        ]),
        const SizedBox(height: 8),
        Wrap(spacing: 8, children: [
          for (final v in [1, 2, 5, 10])
            _QuickPill(label: '${v}s', active: duration == v, onTap: () => onDuration(v)),
        ]),
      ]),
    );
  }
}

class _ChoiceChip extends StatelessWidget {
  const _ChoiceChip({required this.label, required this.active, required this.onTap});
  final String label; final bool active; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(999),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          gradient: active ? DashboardLightColors.accent : null,
          color: active ? null : Colors.white,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: active ? Colors.transparent : const Color(0xFFE2E8F0)),
        ),
        child: Text(label, style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: active ? Colors.white : DashboardLightColors.textMuted)),
      ),
    );
  }
}

class _QuickPill extends StatelessWidget {
  const _QuickPill({required this.label, required this.active, required this.onTap});
  final String label; final bool active; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(color: active ? const Color(0xFFEEF2FF) : const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(8), border: Border.all(color: active ? const Color(0xFFC7D2FE) : const Color(0xFFE2E8F0))),
        child: Text(label, style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: active ? DashboardLightColors.indigo : DashboardLightColors.textMuted)),
      ),
    );
  }
}

class _Step extends StatelessWidget {
  const _Step({required this.icon, required this.onTap});
  final IconData icon; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFFF8FAFC),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8), side: const BorderSide(color: Color(0xFFE2E8F0))),
      child: InkWell(onTap: onTap, borderRadius: BorderRadius.circular(8), child: SizedBox(width: 30, height: 30, child: Icon(icon, size: 16, color: DashboardLightColors.text))),
    );
  }
}

class _ActionBar extends StatelessWidget {
  const _ActionBar({required this.running, required this.onRun, required this.onStop});
  final bool running; final VoidCallback onRun; final VoidCallback onStop;
  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 48,
      child: Row(children: [
        Expanded(
          child: InkWell(
            onTap: running ? null : onRun,
            borderRadius: BorderRadius.circular(999),
            child: Ink(
              decoration: BoxDecoration(gradient: DashboardLightColors.accent, borderRadius: BorderRadius.circular(999)),
              child: Center(child: Row(mainAxisSize: MainAxisSize.min, children: [
                Icon(running ? Icons.hourglass_top_rounded : Icons.play_arrow_rounded, color: Colors.white, size: 18),
                const SizedBox(width: 8),
                Text(running ? 'MENJALANKAN TES...' : 'JALANKAN TES THRUSTER', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: Colors.white, letterSpacing: 0.3)),
              ])),
            ),
          ),
        ),
        const SizedBox(width: 10),
        Material(
          color: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: DashboardLightColors.danger.withValues(alpha: 0.35))),
          child: InkWell(onTap: onStop, borderRadius: BorderRadius.circular(12), child: const SizedBox(width: 52, height: 48, child: Icon(Icons.stop_rounded, color: DashboardLightColors.danger, size: 24))),
        ),
      ]),
    );
  }
}

class _ScopeCard extends StatelessWidget {
  const _ScopeCard({required this.tab, required this.onTab, required this.m1, required this.m2, required this.m3, required this.m4, required this.results});
  final int tab; final ValueChanged<int> onTab; final double m1; final double m2; final double m3; final double m4; final List<_TestResult> results;
  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE2E8F0))),
      padding: const EdgeInsets.all(12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          _TabBtn(label: 'Live Scope (PWM)', active: tab == 0, onTap: () => onTab(0)),
          _TabBtn(label: 'Hasil Uji', active: tab == 1, onTap: () => onTab(1)),
        ]),
        const SizedBox(height: 12),
        IndexedStack(index: tab, children: [
          _ScopeChart(m1: m1, m2: m2, m3: m3, m4: m4),
          _ResultsList(results: results),
        ]),
      ]),
    );
  }
}

class _TabBtn extends StatelessWidget {
  const _TabBtn({required this.label, required this.active, required this.onTap});
  final String label; final bool active; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: active ? DashboardLightColors.indigo : Colors.transparent, width: 2))),
        child: Text(label, style: TextStyle(fontSize: 11.5, fontWeight: active ? FontWeight.w800 : FontWeight.w600, color: active ? DashboardLightColors.text : DashboardLightColors.textMuted)),
      ),
    );
  }
}

class _ScopeChart extends StatelessWidget {
  const _ScopeChart({required this.m1, required this.m2, required this.m3, required this.m4});
  final double m1; final double m2; final double m3; final double m4;
  @override
  Widget build(BuildContext context) {
    return Column(children: [
      Container(
        height: 180,
        width: double.infinity,
        padding: const EdgeInsets.fromLTRB(8, 8, 8, 6),
        decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFEAF0F7))),
        child: CustomPaint(painter: _ScopePainter(m1: m1, m2: m2, m3: m3, m4: m4), child: const SizedBox.expand()),
      ),
      const SizedBox(height: 8),
      const Wrap(spacing: 12, runSpacing: 6, children: [
        _LegendDot(color: Color(0xFF6366F1), label: 'M1'),
        _LegendDot(color: Color(0xFF0EA5E9), label: 'M2'),
        _LegendDot(color: Color(0xFF10B981), label: 'M3'),
        _LegendDot(color: Color(0xFFF97316), label: 'M4'),
      ]),
    ]);
  }
}

class _LegendDot extends StatelessWidget {
  const _LegendDot({required this.color, required this.label});
  final Color color; final String label;
  @override
  Widget build(BuildContext context) {
    return Row(mainAxisSize: MainAxisSize.min, children: [Container(width: 8, height: 8, decoration: BoxDecoration(color: color, shape: BoxShape.circle)), const SizedBox(width: 6), Text(label, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: DashboardLightColors.textMuted))]);
  }
}

class _ScopePainter extends CustomPainter {
  _ScopePainter({required this.m1, required this.m2, required this.m3, required this.m4});
  final double m1; final double m2; final double m3; final double m4;
  @override
  void paint(Canvas canvas, Size size) {
    final grid = Paint()..color = const Color(0xFFE2E8F0)..strokeWidth = 1;
    for (var i = 0; i < 4; i++) {
      final y = size.height * i / 3;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), grid);
    }
    void line(Color color, double base, double amp, double phase) {
      final p = Path();
      for (var i = 0; i <= 60; i++) {
        final x = size.width * i / 60;
        final v = (base + math.sin((i / 60 * math.pi * 3) + phase) * amp).clamp(0.0, 100.0);
        final y = size.height - (v / 100) * (size.height - 10) - 5;
        if (i == 0) { p.moveTo(x, y); } else { p.lineTo(x, y); }
      }
      canvas.drawPath(p, Paint()..color = color..style = PaintingStyle.stroke..strokeWidth = 2..strokeCap = StrokeCap.round);
    }
    final b1 = m1 > 0 ? m1 : 8.0;
    final b2 = m2 > 0 ? m2 : 6.0;
    final b3 = m3 > 0 ? m3 : 7.0;
    final b4 = m4 > 0 ? m4 : 5.0;
    line(const Color(0xFF6366F1), b1, 6, 0.0);
    line(const Color(0xFF0EA5E9), b2, 5, 0.8);
    line(const Color(0xFF10B981), b3, 5.5, 1.6);
    line(const Color(0xFFF97316), b4, 4.5, 2.2);
  }
  @override
  bool shouldRepaint(covariant _ScopePainter old) => old.m1 != m1 || old.m2 != m2 || old.m3 != m3 || old.m4 != m4;
}

class _ResultsList extends StatelessWidget {
  const _ResultsList({required this.results});
  final List<_TestResult> results;
  @override
  Widget build(BuildContext context) {
    if (results.isEmpty) {
      return const Padding(padding: EdgeInsets.symmetric(vertical: 18), child: Text('Belum ada hasil uji. Jalankan tes untuk melihat log.', style: TextStyle(color: DashboardLightColors.textMuted)));
    }
    return SizedBox(
      height: 190,
      child: ListView.builder(
        itemCount: results.length,
        itemBuilder: (context, i) {
          final r = results[i];
          return Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
            decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0xFFF1F5F9)))),
            child: Row(children: [
              Expanded(child: Text(r.target, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: DashboardLightColors.text))),
              SizedBox(width: 56, child: Text('${r.thrust.round()}%', style: const TextStyle(fontSize: 10.5, color: DashboardLightColors.textMuted))),
              SizedBox(width: 44, child: Text('${r.duration}s', style: const TextStyle(fontSize: 10.5, color: DashboardLightColors.textMuted))),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(color: r.ok ? const Color(0xFFECFDF5) : const Color(0xFFFEF2F2), borderRadius: BorderRadius.circular(999)),
                child: Text(r.ok ? 'SUKSES' : 'GAGAL', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w800, color: r.ok ? DashboardLightColors.ok : DashboardLightColors.danger)),
              ),
            ]),
          );
        },
      ),
    );
  }
}




