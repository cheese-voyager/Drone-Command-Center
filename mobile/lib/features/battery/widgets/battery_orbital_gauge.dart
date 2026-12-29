import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Hero Section Avionics Dual-Concentric Orbital Gauge (borderless di atas obsidian).
/// - Baris sudut atas: Total Tegangan (kiri) & Rata-Rata Sel (kanan).
/// - Ring luar (~260°): segmen radial SoC merah `#E52429` + tick marks avionik
///   + garis putus-putus dinamis `RTL XX%`.
/// - Ring dalam: beban daya live (`384W • 25.0A`) dengan transisi putih → amber → merah.
/// - Pusat: angka dot-matrix besar (`88%`), `4576 / 5200 mAh`, `EST. 32 MNT`.
class BatteryOrbitalGauge extends StatelessWidget {
  const BatteryOrbitalGauge({
    super.key,
    required this.hasData,
    required this.percent,
    required this.minSafePercent,
    required this.voltage,
    required this.avgCellVoltage,
    required this.currentA,
    required this.powerW,
    required this.remainingMah,
    required this.capacityMah,
    required this.estimatedMinutes,
    required this.cellCount,
  });

  final bool hasData;
  final double? percent;
  final int minSafePercent;
  final double? voltage;
  final double? avgCellVoltage;
  final double? currentA;
  final double? powerW;
  final int? remainingMah;
  final int capacityMah;
  final double? estimatedMinutes;
  final int cellCount;

  @override
  Widget build(BuildContext context) {
    final totalVText =
        hasData && voltage != null ? '${voltage!.toStringAsFixed(2)}V' : '--V';
    final avgCellText = hasData && avgCellVoltage != null
        ? '${avgCellVoltage!.toStringAsFixed(2)}V/SEL'
        : '--V/SEL';
    final pctText =
        hasData && percent != null ? '${percent!.round()}%' : '--%';
    final mahText = hasData && remainingMah != null
        ? '$remainingMah / $capacityMah mAh'
        : '-- / $capacityMah mAh';
    final estText = hasData && estimatedMinutes != null
        ? 'EST. ${estimatedMinutes!.round()} MNT'
        : 'EST. -- MNT';
    final loadText = hasData && powerW != null && currentA != null
        ? '${powerW!.round()}W \u2022 ${currentA!.toStringAsFixed(1)}A'
        : '--W \u2022 --A';

    // Normalisasi beban daya relatif terhadap daya tipikal pack (cellCount * 3.7V * 40A)
    final maxRatedPowerW = math.max(200.0, cellCount * 3.7 * 40.0);
    final loadFraction = hasData && powerW != null
        ? (powerW! / maxRatedPowerW).clamp(0.0, 1.0).toDouble()
        : 0.0;
    final socFraction = hasData && percent != null
        ? (percent! / 100.0).clamp(0.0, 1.0).toDouble()
        : 0.0;

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Corner Readouts (kiri & kanan atas)
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    totalVText,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.ui(
                      color: AppColors.textPrimary,
                      size: 17,
                      weight: FontWeight.w600,
                      height: 1.05,
                      tabularFigures: true,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    'TOTAL TEGANGAN',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.mono(
                      color: const Color(0xFF71717A),
                      size: 8.8,
                      weight: FontWeight.w500,
                      letterSpacing: 0.7,
                      height: 1.0,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    avgCellText,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.ui(
                      color: AppColors.textPrimary,
                      size: 17,
                      weight: FontWeight.w600,
                      height: 1.05,
                      tabularFigures: true,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    'RATA-RATA SEL',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.mono(
                      color: const Color(0xFF71717A),
                      size: 8.8,
                      weight: FontWeight.w500,
                      letterSpacing: 0.7,
                      height: 1.0,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 2),

        // Dual-Concentric Orbital Gauge
        SizedBox(
          height: 264,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Positioned.fill(
                child: RepaintBoundary(
                  child: CustomPaint(
                    painter: BatteryOrbitalGaugePainter(
                      socFraction: socFraction,
                      loadFraction: loadFraction,
                      minSafePercent: minSafePercent,
                      loadLabel: loadText,
                      hasData: hasData,
                    ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.only(top: 22),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      pctText,
                      style: AppTextStyles.dotDisplay(
                        color: AppColors.textPrimary,
                        size: 46,
                        weight: 700,
                        letterSpacing: 1.2,
                        height: 0.98,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      mahText,
                      style: AppTextStyles.mono(
                        color: AppColors.textSecondary,
                        size: 11,
                        weight: FontWeight.w500,
                        letterSpacing: 0.5,
                        height: 1.15,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      estText,
                      style: AppTextStyles.mono(
                        color: const Color(0xFF71717A),
                        size: 10,
                        weight: FontWeight.w500,
                        letterSpacing: 0.7,
                        height: 1.15,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class BatteryOrbitalGaugePainter extends CustomPainter {
  const BatteryOrbitalGaugePainter({
    required this.socFraction,
    required this.loadFraction,
    required this.minSafePercent,
    required this.loadLabel,
    required this.hasData,
  });

  final double socFraction;
  final double loadFraction;
  final int minSafePercent;
  final String loadLabel;
  final bool hasData;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width * 0.5, size.height * 0.53);
    final maxR = math.min(size.width * 0.43, size.height * 0.47);

    // Busur terbuka di bawah ~260° (mulai 140° kiri bawah, menyapu searah jarum jam)
    const startAngle = math.pi * 140 / 180;
    const sweepAngle = math.pi * 260 / 180;

    final outerTickOuterR = maxR;
    final outerTickInnerR = maxR - 5.5;
    final outerRingOuterR = maxR - 11.0;
    final outerRingInnerR = maxR - 23.0;
    final innerRingR = maxR - 33.5;

    // 1. Lingkaran tipis & tick marks avionik luar (72 tick mengelilingi dial)
    final dialGuide = Paint()
      ..color = Colors.white.withValues(alpha: 0.08)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.8;
    canvas.drawCircle(center, outerTickInnerR - 2.0, dialGuide);

    const dialTicks = 72;
    for (var i = 0; i < dialTicks; i++) {
      final a = (math.pi * 2 / dialTicks) * i;
      final isMajor = i % 6 == 0;
      final r1 = isMajor ? outerTickInnerR - 1.5 : outerTickInnerR + 1.0;
      final r2 = outerTickOuterR;
      canvas.drawLine(
        Offset(center.dx + math.cos(a) * r1, center.dy + math.sin(a) * r1),
        Offset(center.dx + math.cos(a) * r2, center.dy + math.sin(a) * r2),
        Paint()
          ..color = Colors.white.withValues(alpha: isMajor ? 0.24 : 0.11)
          ..strokeWidth = isMajor ? 1.0 : 0.75,
      );
    }

    // 2. Ring Luar — Segmen Radial Kapasitas / SoC (merah matte #E52429 vs track #262626)
    const totalSegments = 56;
    final activeSegments = hasData
        ? (socFraction.clamp(0.0, 1.0) * totalSegments).round()
        : 0;

    for (var i = 0; i < totalSegments; i++) {
      final t = i / (totalSegments - 1);
      final angle = startAngle + sweepAngle * t;
      final active = i < activeSegments;
      final color = active ? AppColors.accentRed : AppColors.trackInactive;

      final p1 = Offset(
        center.dx + math.cos(angle) * outerRingInnerR,
        center.dy + math.sin(angle) * outerRingInnerR,
      );
      final p2 = Offset(
        center.dx + math.cos(angle) * outerRingOuterR,
        center.dy + math.sin(angle) * outerRingOuterR,
      );

      canvas.drawLine(
        p1,
        p2,
        Paint()
          ..color = color
          ..strokeWidth = 2.4
          ..strokeCap = StrokeCap.butt,
      );
    }

    // 3. Ring Dalam — Beban Daya Live (busur tipis konsentris dengan transisi putih → amber → merah)
    const innerStart = math.pi * 136 / 180;
    const innerSweep = math.pi * 268 / 180;
    final innerRect = Rect.fromCircle(center: center, radius: innerRingR);

    // Track ring dalam
    canvas.drawArc(
      innerRect,
      innerStart,
      innerSweep,
      false,
      Paint()
        ..color = Colors.white.withValues(alpha: 0.10)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0
        ..strokeCap = StrokeCap.round,
    );

    // Tick mikro halus di sisi dalam ring daya
    const innerTicks = 44;
    for (var i = 0; i < innerTicks; i++) {
      final t = i / (innerTicks - 1);
      final a = innerStart + innerSweep * t;
      final r1 = innerRingR - 6.0;
      final r2 = innerRingR - 3.2;
      canvas.drawLine(
        Offset(center.dx + math.cos(a) * r1, center.dy + math.sin(a) * r1),
        Offset(center.dx + math.cos(a) * r2, center.dy + math.sin(a) * r2),
        Paint()
          ..color = Colors.white.withValues(alpha: 0.14)
          ..strokeWidth = 0.75,
      );
    }

    if (hasData) {
      final activeLoadSweep = innerSweep * loadFraction.clamp(0.06, 1.0);
      // Busur beban dengan transisi warna: putih -> amber -> merah saat beban tinggi
      const loadSteps = 32;
      for (var i = 0; i < loadSteps; i++) {
        final f0 = i / loadSteps;
        final f1 = (i + 1) / loadSteps;
        final segStart = innerStart + activeLoadSweep * f0;
        final segSweep = activeLoadSweep * (f1 - f0);
        final globalFrac = (activeLoadSweep * f0) / innerSweep;
        final Color segColor;
        if (globalFrac < 0.48) {
          segColor = Color.lerp(
            AppColors.textPrimary,
            AppColors.statusWarning,
            globalFrac / 0.48,
          )!;
        } else {
          segColor = Color.lerp(
            AppColors.statusWarning,
            AppColors.accentRed,
            ((globalFrac - 0.48) / 0.52).clamp(0.0, 1.0),
          )!;
        }
        canvas.drawArc(
          innerRect,
          segStart,
          segSweep + 0.015,
          false,
          Paint()
            ..color = segColor
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.2
            ..strokeCap = StrokeCap.round,
        );
      }
    }

    // Penanda puncak 12 o'clock tipis di atas ring dalam
    final topMarkP1 = Offset(center.dx, center.dy - innerRingR - 4.0);
    final topMarkP2 = Offset(center.dx, center.dy - innerRingR + 4.0);
    canvas.drawLine(
      topMarkP1,
      topMarkP2,
      Paint()
        ..color = AppColors.textPrimary
        ..strokeWidth = 1.6,
    );

    // Label beban daya live di bagian atas dalam ring (`384W • 25.0A`)
    final loadTp = TextPainter(
      text: TextSpan(
        text: loadLabel,
        style: AppTextStyles.mono(
          color: AppColors.textSecondary,
          size: 9.2,
          weight: FontWeight.w500,
          letterSpacing: 0.6,
          height: 1.0,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    loadTp.paint(
      canvas,
      Offset(center.dx - loadTp.width / 2, center.dy - innerRingR + 14),
    );

    // 4. Penanda Batas Aman (`RTL XX%`) — garis putus-putus putih memotong busur luar
    final safeFrac = (minSafePercent.clamp(5, 80)) / 100.0;
    final rtlAngle = startAngle + sweepAngle * safeFrac;
    final rtlInner = Offset(
      center.dx + math.cos(rtlAngle) * (innerRingR - 2),
      center.dy + math.sin(rtlAngle) * (innerRingR - 2),
    );
    final rtlOuter = Offset(
      center.dx + math.cos(rtlAngle) * (outerTickOuterR + 14),
      center.dy + math.sin(rtlAngle) * (outerTickOuterR + 14),
    );
    _drawDashedLine(
      canvas,
      rtlInner,
      rtlOuter,
      Paint()
        ..color = AppColors.textPrimary.withValues(alpha: 0.90)
        ..strokeWidth = 1.25
        ..strokeCap = StrokeCap.round,
    );

    final rtlTp = TextPainter(
      text: TextSpan(
        text: 'RTL $minSafePercent%',
        style: AppTextStyles.mono(
          color: AppColors.textPrimary,
          size: 9.2,
          weight: FontWeight.w600,
          letterSpacing: 0.5,
          height: 1.0,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();

    final isLeftSide = math.cos(rtlAngle) < 0;
    final rawX = isLeftSide ? rtlOuter.dx - rtlTp.width - 5 : rtlOuter.dx + 5;
    final rawY = rtlOuter.dy - rtlTp.height / 2;
    rtlTp.paint(
      canvas,
      Offset(
        rawX.clamp(4.0, size.width - rtlTp.width - 4.0),
        rawY.clamp(4.0, size.height - rtlTp.height - 4.0),
      ),
    );
  }

  void _drawDashedLine(Canvas canvas, Offset p1, Offset p2, Paint paint) {
    final totalDist = (p2 - p1).distance;
    if (totalDist <= 0.1) return;
    const dash = 3.5;
    const gap = 3.0;
    final dir = (p2 - p1) / totalDist;
    double d = 0;
    while (d < totalDist) {
      final end = math.min(d + dash, totalDist);
      canvas.drawLine(p1 + dir * d, p1 + dir * end, paint);
      d += dash + gap;
    }
  }

  @override
  bool shouldRepaint(covariant BatteryOrbitalGaugePainter oldDelegate) =>
      oldDelegate.socFraction != socFraction ||
      oldDelegate.loadFraction != loadFraction ||
      oldDelegate.minSafePercent != minSafePercent ||
      oldDelegate.loadLabel != loadLabel ||
      oldDelegate.hasData != hasData;
}
