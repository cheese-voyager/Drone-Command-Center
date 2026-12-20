import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../dashboard/dashboard_colors.dart';
import '../../dashboard/providers/dashboard_provider.dart';

class BatteryPage extends StatefulWidget {
  const BatteryPage({super.key, required this.provider, this.onBack, this.onOpenSettings, this.onOpenMenu});

  final DashboardProvider provider;
  final VoidCallback? onBack;
  final VoidCallback? onOpenSettings;
  final VoidCallback? onOpenMenu;

  @override
  State<BatteryPage> createState() => _BatteryPageState();
}

class _BatteryPageState extends State<BatteryPage> {
  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.provider,
      builder: (context, _) {
        final s = widget.provider.status;
        final b = s.battery;
        final voltage = s.voltage;
        final current = s.current;
        final power = (voltage != null && current != null) ? voltage * current : null;
        final pct = b.capacityMah > 0
            ? b.remainingPercent.clamp(0, 100).toDouble()
            : (s.power.remainingPercent ?? 0).clamp(0, 100).toDouble();
        final mins = b.estimatedMinutesLeft;
        final cap = b.capacityMah > 0 ? b.capacityMah : null;
        final remMah = b.capacityMah > 0 ? b.remainingMah.round() : (cap != null ? (cap * pct / 100).round() : null);
        final cellVs = s.power.cellVoltagesV.where((v) => v > 0).toList();
        final cells = List<double?>.generate(4, (i) => i < cellVs.length ? cellVs[i] : null);
        final delta = cells.whereType<double>().isEmpty
            ? null
            : (cells.whereType<double>().reduce(math.max) - cells.whereType<double>().reduce(math.min));
        final temp = s.power.temperatureC;
        final discharging = (current ?? 0) > 0.2;
        final hasLink = widget.provider.backendOnline || s.connected;
        final nominal = !b.low && (voltage == null || voltage >= 14.0);
        final samples = widget.provider.samples.map((e) => e.current).whereType<double>().toList();

        return ColoredBox(
          color: DashboardLightColors.bg,
          child: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(14, 10, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _Header(
                    pct: pct,
                    onOpenMenu: widget.onOpenMenu ?? widget.onBack,
                    onSettings: widget.onOpenSettings,
                  ),
                  const SizedBox(height: 8),
                  _StatusPills(voltage: voltage, discharging: discharging, mins: mins),
                  const SizedBox(height: 10),
                  _HeroCard(pct: pct, remMah: remMah, cap: cap, mins: mins, nominal: nominal, hasLink: hasLink),
                  const SizedBox(height: 12),
                  _MetricGrid(
                    voltage: voltage,
                    delta: delta,
                    cells: cells,
                    current: current,
                    power: power,
                    remMah: remMah,
                    cap: cap,
                    pct: pct,
                    temp: temp,
                    samples: samples,
                  ),
                  const SizedBox(height: 16),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.pct, required this.onOpenMenu, required this.onSettings});
  final double pct;
  final VoidCallback? onOpenMenu;
  final VoidCallback? onSettings;
  @override
  Widget build(BuildContext context) {
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _CircleBtn(icon: Icons.menu_rounded, onTap: onOpenMenu),
      const SizedBox(width: 10),
      const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('Baterai & Modul Daya', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: DashboardLightColors.text, letterSpacing: -0.2)),
        Text('DRN-01 \u2022 4S LiPo Telemetry', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
      ])),
      const SizedBox(width: 8),
      _Pill(icon: Icons.battery_charging_full_rounded, iconColor: DashboardLightColors.indigo, label: '${pct.round()}%'),
      const SizedBox(width: 8),
      _CircleBtn(icon: Icons.settings_outlined, onTap: onSettings),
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
  const _Pill({required this.icon, required this.label, this.iconColor});
  final IconData icon; final String label; final Color? iconColor;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(999), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: 13, color: iconColor ?? DashboardLightColors.textMuted),
        const SizedBox(width: 6),
        Text(label, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
      ]),
    );
  }
}

class _StatusPills extends StatelessWidget {
  const _StatusPills({required this.voltage, required this.discharging, required this.mins});
  final double? voltage; final bool discharging; final double? mins;
  @override
  Widget build(BuildContext context) {
    final vText = voltage == null ? '-- V \u2022 --' : '${voltage!.toStringAsFixed(2)} V \u2022 ${(voltage! >= 14.0 ? "Normal" : "Low")}';
    return Wrap(spacing: 6, runSpacing: 6, children: [
      _Pill(icon: Icons.bolt_rounded, iconColor: DashboardLightColors.indigo, label: vText),
      _Pill(icon: Icons.south_east_rounded, iconColor: discharging ? DashboardLightColors.warn : DashboardLightColors.textMuted, label: discharging ? 'Discharging' : 'Idle'),
      _Pill(icon: Icons.schedule_rounded, iconColor: DashboardLightColors.sky, label: 'Est: ${mins == null ? "-- min" : "${mins!.round()} min"}'),
    ]);
  }
}
class _HeroCard extends StatelessWidget {
  const _HeroCard({required this.pct, required this.remMah, required this.cap, required this.mins, required this.nominal, required this.hasLink});
  final double pct; final int? remMah; final int? cap; final double? mins; final bool nominal; final bool hasLink;

  @override
  Widget build(BuildContext context) {
    final status = !hasLink ? 'NO LINK' : (nominal ? 'NOMINAL' : 'PERHATIAN');
    final statusColor = !hasLink ? DashboardLightColors.warn : (nominal ? DashboardLightColors.ok : DashboardLightColors.warn);
    final mahText = '${remMah == null ? "--" : "$remMah"} / ${cap == null ? "--" : "$cap"} mAh';
    final minText = '${mins == null ? "--" : mins!.round().toString()} min sisa terbang';
    return SizedBox(
      height: 232,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: Stack(
          fit: StackFit.expand,
          children: [
            Image.asset('assets/images/bg-biru.jpeg', fit: BoxFit.cover, errorBuilder: (context, e, s) => Container(color: const Color(0xFFEAF2FF))),
            Container(decoration: BoxDecoration(border: Border.all(color: const Color(0xFFE2E8F0)), borderRadius: BorderRadius.circular(16))),
            Positioned(
              right: -18,
              top: -10,
              bottom: -6,
              width: 260,
              child: IgnorePointer(
                child: Image.asset(
                  'assets/images/operator-drone.png',
                  fit: BoxFit.contain,
                  alignment: const Alignment(0.7, -0.25),
                  errorBuilder: (context, e, s) => Icon(Icons.flight_rounded, size: 120, color: DashboardLightColors.indigo.withValues(alpha: 0.4)),
                ),
              ),
            ),
            Positioned(
              top: 12,
              left: 12,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.90), borderRadius: BorderRadius.circular(999), border: Border.all(color: const Color(0xFFDCE8D8))),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  Container(width: 7, height: 7, decoration: BoxDecoration(color: statusColor, shape: BoxShape.circle)),
                  const SizedBox(width: 8),
                  Text('Status Baterai: $status \u2022 ${pct.round()}% SoC', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: statusColor)),
                ]),
              ),
            ),
            Positioned(
              left: 14,
              bottom: 12,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  SizedBox(
                    width: 72,
                    height: 72,
                    child: CustomPaint(
                      painter: _RingPainter(fraction: (pct / 100).clamp(0.0, 1.0), warn: !nominal || !hasLink),
                      child: Center(
                        child: Column(mainAxisSize: MainAxisSize.min, children: [
                          Text('${pct.round()}%', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: DashboardLightColors.text, height: 1)),
                          const SizedBox(height: 2),
                          const Text('SISA', style: TextStyle(fontSize: 7.5, fontWeight: FontWeight.w700, color: DashboardLightColors.textMuted, letterSpacing: 1.1)),
                        ]),
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(mahText, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: DashboardLightColors.text)),
                  const SizedBox(height: 2),
                  Text(minText, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w500, color: DashboardLightColors.textMuted)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter({required this.fraction, required this.warn});
  final double fraction;
  final bool warn;
  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = (math.min(size.width, size.height) / 2) - 6;
    const stroke = 8.0;
    final bg = Paint()..color = const Color(0xFFE2E8F0)..style = PaintingStyle.stroke..strokeWidth = stroke..strokeCap = StrokeCap.round;
    canvas.drawCircle(center, radius, bg);
    final rect = Rect.fromCircle(center: center, radius: radius);
    if (fraction > 0) {
      final colors = warn
          ? const [Color(0xFFF59E0B), Color(0xFFF97316), Color(0xFFF97316)]
          : const [Color(0xFF0EA5E9), Color(0xFF6366F1), Color(0xFF6366F1)];
      final fg = Paint()
        ..shader = SweepGradient(colors: colors, stops: const [0.0, 0.7, 1.0]).createShader(rect)
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke
        ..strokeCap = StrokeCap.round;
      canvas.drawArc(rect, -math.pi / 2, 2 * math.pi * fraction, false, fg);
    } else if (warn) {
      final ring = Paint()..color = const Color(0xFFF59E0B).withValues(alpha: 0.45)..style = PaintingStyle.stroke..strokeWidth = 2;
      canvas.drawCircle(center, radius, ring);
    }
  }
  @override
  bool shouldRepaint(covariant _RingPainter old) => old.fraction != fraction || old.warn != warn;
}
class _MetricGrid extends StatelessWidget {
  const _MetricGrid({required this.voltage, required this.delta, required this.cells, required this.current, required this.power, required this.remMah, required this.cap, required this.pct, required this.temp, required this.samples});
  final double? voltage; final double? delta; final List<double?> cells; final double? current; final double? power; final int? remMah; final int? cap; final double pct; final double? temp; final List<double> samples;
  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, c) {
      final tight = c.maxWidth < 430;
      const gap = 12.0;
      final leftTop = _VoltageCard(voltage: voltage, delta: delta, cells: cells, tight: tight);
      final rightTop = _CurrentCard(current: current, power: power, samples: samples, tight: tight);
      final leftBottom = _CapacityCard(remMah: remMah, cap: cap, pct: pct, tight: tight);
      final rightBottom = _TempCard(temp: temp, tight: tight);
      return Column(children: [
        IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Expanded(child: leftTop), const SizedBox(width: gap), Expanded(child: rightTop)])),
        const SizedBox(height: gap),
        IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Expanded(child: leftBottom), const SizedBox(width: gap), Expanded(child: rightBottom)])),
      ]);
    });
  }
}

class _CardShell extends StatelessWidget {
  const _CardShell({required this.title, required this.icon, required this.child, this.tight = false});
  final String title; final IconData icon; final Widget child; final bool tight;
  @override
  Widget build(BuildContext context) {
    final pad = tight ? 10.0 : 12.0;
    return Container(
      padding: EdgeInsets.all(pad),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: tight ? 22 : 26, height: tight ? 22 : 26, decoration: BoxDecoration(color: DashboardLightColors.indigo.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(8)), child: Icon(icon, size: tight ? 12 : 14, color: DashboardLightColors.indigo)),
          SizedBox(width: tight ? 6 : 8),
          Expanded(child: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 9.5 : 11, fontWeight: FontWeight.w700, color: DashboardLightColors.text))),
        ]),
        SizedBox(height: tight ? 8 : 10),
        child,
      ]),
    );
  }
}

class _VoltageCard extends StatelessWidget {
  const _VoltageCard({required this.voltage, required this.delta, required this.cells, this.tight = false});
  final double? voltage; final double? delta; final List<double?> cells; final bool tight;
  @override
  Widget build(BuildContext context) {
    String cell(int i) => cells[i] == null ? '--V' : '${cells[i]!.toStringAsFixed(2)}V';
    Widget cellBox(String label, String value) => Container(
      padding: EdgeInsets.symmetric(horizontal: tight ? 6 : 8, vertical: tight ? 5 : 7),
      decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(8), border: Border.all(color: const Color(0xFFEAF0F7))),
      child: Text('$label: $value', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 9 : 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
    );
    return _CardShell(
      title: 'Tegangan & Keseimbangan Sel',
      icon: Icons.bolt_rounded,
      tight: tight,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Expanded(child: Text(voltage == null ? '-- V' : '${voltage!.toStringAsFixed(2)} V', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 17 : 22, fontWeight: FontWeight.w900, color: DashboardLightColors.text))),
          SizedBox(width: tight ? 4 : 8),
          Container(
            padding: EdgeInsets.symmetric(horizontal: tight ? 6 : 8, vertical: 4),
            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(999), border: Border.all(color: const Color(0xFFE2E8F0))),
            child: Text('Delta: ${delta == null ? "--" : "${delta!.toStringAsFixed(2)}V"}', style: TextStyle(fontSize: tight ? 8.5 : 9.5, fontWeight: FontWeight.w700, color: DashboardLightColors.textMuted)),
          ),
        ]),
        SizedBox(height: tight ? 8 : 10),
        Row(children: [Expanded(child: cellBox('C1', cell(0))), SizedBox(width: tight ? 6 : 8), Expanded(child: cellBox('C2', cell(1)))]),
        SizedBox(height: tight ? 6 : 8),
        Row(children: [Expanded(child: cellBox('C3', cell(2))), SizedBox(width: tight ? 6 : 8), Expanded(child: cellBox('C4', cell(3)))]),
      ]),
    );
  }
}

class _CurrentCard extends StatelessWidget {
  const _CurrentCard({required this.current, required this.power, required this.samples, this.tight = false});
  final double? current; final double? power; final List<double> samples; final bool tight;
  @override
  Widget build(BuildContext context) {
    final vals = samples.length > 24 ? samples.sublist(samples.length - 24) : samples;
    return _CardShell(
      title: 'Arus & Konsumsi Daya',
      icon: Icons.electric_bolt_rounded,
      tight: tight,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('${current == null ? "-- A" : "${current!.toStringAsFixed(1)} A"} \u2022 ${power == null ? "-- W" : "${power!.round()} W"}', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 16 : 20, fontWeight: FontWeight.w900, color: DashboardLightColors.text)),
        SizedBox(height: tight ? 8 : 10),
        SizedBox(height: tight ? 44 : 48, width: double.infinity, child: CustomPaint(painter: _SparkPainter(values: vals, baseline: current ?? 25.0))),
      ]),
    );
  }
}

class _SparkPainter extends CustomPainter {
  _SparkPainter({required this.values, required this.baseline});
  final List<double> values;
  final double baseline;
  @override
  void paint(Canvas canvas, Size size) {
    final base = Paint()..color = const Color(0xFFE8EEF6)..strokeWidth = 1;
    for (var i = 0; i < 4; i++) {
      final y = size.height * i / 3;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), base);
    }
    List<double> v;
    if (values.length >= 2) {
      v = values;
    } else {
      final b = baseline <= 0 ? 25.0 : baseline;
      v = List<double>.generate(24, (i) {
        final t = i / 23.0;
        final wave = 0.55 + 0.28 * math.sin(t * math.pi * 2.2) + 0.12 * math.sin(t * math.pi * 5.1 + 0.6);
        return b * wave;
      });
    }
    final minV = math.min(0.0, v.reduce(math.min));
    final maxV = v.reduce(math.max);
    final span = (maxV - minV).abs() < 0.001 ? 1.0 : (maxV - minV);
    final path = Path();
    for (var i = 0; i < v.length; i++) {
      final x = size.width * i / (v.length - 1);
      final y = size.height - ((v[i] - minV) / span) * (size.height - 6) - 3;
      if (i == 0) { path.moveTo(x, y); } else { path.lineTo(x, y); }
    }
    final fill = Path.from(path)..lineTo(size.width, size.height)..lineTo(0, size.height)..close();
    final rect = Offset.zero & size;
    canvas.drawPath(fill, Paint()..shader = const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x443B82F6), Color(0x003B82F6)]).createShader(rect));
    canvas.drawPath(path, Paint()..shader = const LinearGradient(colors: [Color(0xFF0EA5E9), Color(0xFF6366F1)]).createShader(rect)..style = PaintingStyle.stroke..strokeWidth = 2.2..strokeCap = StrokeCap.round..strokeJoin = StrokeJoin.round);
    final lastX = size.width;
    final lastY = size.height - ((v.last - minV) / span) * (size.height - 6) - 3;
    canvas.drawCircle(Offset(lastX, lastY), 3, Paint()..color = const Color(0xFF6366F1));
    canvas.drawCircle(Offset(lastX, lastY), 3, Paint()..color = Colors.white..style = PaintingStyle.stroke..strokeWidth = 1.2);
  }
  @override
  bool shouldRepaint(covariant _SparkPainter old) => old.values != values || old.baseline != baseline;
}

class _CapacityCard extends StatelessWidget {
  const _CapacityCard({required this.remMah, required this.cap, required this.pct, this.tight = false});
  final int? remMah; final int? cap; final double pct; final bool tight;
  @override
  Widget build(BuildContext context) {
    return _CardShell(
      title: 'Kapasitas Sisa',
      icon: Icons.battery_5_bar_rounded,
      tight: tight,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('${remMah ?? "--"} mAh', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 17 : 22, fontWeight: FontWeight.w900, color: DashboardLightColors.text)),
        SizedBox(height: tight ? 2 : 4),
        Text('${pct.round()}% dari ${cap ?? "--"} mAh', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 9.5 : 10.5, fontWeight: FontWeight.w600, color: DashboardLightColors.textMuted)),
        SizedBox(height: tight ? 10 : 14),
        ClipRRect(
          borderRadius: BorderRadius.circular(999),
          child: SizedBox(
            height: 8,
            child: Stack(children: [
              Container(color: const Color(0xFFE8EEF6)),
              FractionallySizedBox(widthFactor: (pct / 100).clamp(0.0, 1.0), child: Container(decoration: const BoxDecoration(gradient: LinearGradient(colors: [DashboardLightColors.sky, DashboardLightColors.indigo])))),
            ]),
          ),
        ),
      ]),
    );
  }
}

class _TempCard extends StatelessWidget {
  const _TempCard({required this.temp, this.tight = false});
  final double? temp; final bool tight;
  @override
  Widget build(BuildContext context) {
    final t = temp;
    final hasTemp = t != null;
    final health = !hasTemp ? 0.0 : (t <= 45 ? 0.96 : (t <= 55 ? 0.75 : 0.45));
    final healthLabel = !hasTemp ? '--' : (t <= 45 ? 'Sangat Baik' : (t <= 55 ? 'Perlu Perhatian' : 'Panas'));
    return _CardShell(
      title: 'Siklus & Temperatur',
      icon: Icons.thermostat_rounded,
      tight: tight,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('${hasTemp ? "${t.toStringAsFixed(1)}\u00B0C" : "--\u00B0C"} \u2022 -- Siklus', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 16 : 20, fontWeight: FontWeight.w900, color: DashboardLightColors.text)),
        SizedBox(height: tight ? 2 : 4),
        Text('SoH: ${hasTemp ? "${(health * 100).round()}%" : "--%"} ($healthLabel)', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 9.5 : 10.5, fontWeight: FontWeight.w600, color: DashboardLightColors.textMuted)),
        SizedBox(height: tight ? 10 : 14),
        ClipRRect(
          borderRadius: BorderRadius.circular(999),
          child: SizedBox(
            height: 8,
            child: Stack(children: [
              Container(color: const Color(0xFFE8EEF6)),
              FractionallySizedBox(widthFactor: health.clamp(0.0, 1.0), child: Container(decoration: BoxDecoration(gradient: LinearGradient(colors: health >= 0.85 ? const [DashboardLightColors.sky, DashboardLightColors.indigo] : const [DashboardLightColors.warn, DashboardLightColors.danger])))),
            ]),
          ),
        ),
      ]),
    );
  }
}
