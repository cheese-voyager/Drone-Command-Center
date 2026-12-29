import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Hero Section — Tactical Wind Rose Radar (borderless di atas kanvas obsidian)
/// + Bar Keamanan Batas Angin di bawah radar.
/// 100% pure Flutter code (`CustomPainter` + `RepaintBoundary`).
class WindRoseRadarHero extends StatelessWidget {
  const WindRoseRadarHero({
    super.key,
    required this.hasData,
    required this.flightScore,
    required this.temperatureC,
    required this.conditionSummary,
    required this.windKmh,
    required this.gustKmh,
    required this.windDirShort,
    required this.windDirDeg,
    required this.shearMs,
  });

  final bool hasData;
  final int? flightScore;
  final double? temperatureC;
  final String conditionSummary;
  final double? windKmh;
  final double? gustKmh;
  final String windDirShort;
  final double windDirDeg;
  final double? shearMs;

  static const double maxWindKmh = 28.0;
  static const double warnWindKmh = 20.0;

  @override
  Widget build(BuildContext context) {
    final scoreText = hasData && flightScore != null ? '$flightScore/100' : '--/100';
    final tempText = hasData && temperatureC != null
        ? '${temperatureC!.round()}\u00B0C'
        : '--\u00B0C';
    final windValueText =
        hasData && windKmh != null ? '${windKmh!.round()}' : '--';
    final degStr = windDirDeg.round().toString().padLeft(3, '0');
    final windMetaText = hasData && windKmh != null
        ? '$windDirShort $degStr\u00B0 \u2022 GUST ${(gustKmh ?? 0).round()}'
        : '-- \u2022 GUST --';
    final windRatioText = hasData && windKmh != null
        ? '${windKmh!.round()} / ${maxWindKmh.round()} km/h'
        : '-- / ${maxWindKmh.round()} km/h';
    final maxAltText =
        !hasData || (windKmh ?? 0) <= maxWindKmh ? 'MAX ALT 120m' : 'MAX ALT 60m';
    final shearText = hasData && shearMs != null
        ? 'SHEAR ${shearMs!.toStringAsFixed(1)} m/s'
        : 'SHEAR -- m/s';

    final fillFraction = hasData && windKmh != null
        ? (windKmh! / maxWindKmh).clamp(0.0, 1.0).toDouble()
        : 0.0;

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Corner Readouts (Kiri: Skor Terbang, Kanan: Suhu & Kondisi • RH)
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    scoreText,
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
                    'SKOR TERBANG',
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
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    tempText,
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
                    conditionSummary,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.right,
                    style: AppTextStyles.mono(
                      color: const Color(0xFF71717A),
                      size: 8.8,
                      weight: FontWeight.w500,
                      letterSpacing: 0.6,
                      height: 1.0,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 2),

        // 360° Wind Rose & Turbulence Radar
        SizedBox(
          height: 248,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Positioned.fill(
                child: RepaintBoundary(
                  child: CustomPaint(
                    painter: WindRoseRadarPainter(
                      hasData: hasData,
                      windDirDeg: windDirDeg,
                    ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      windValueText,
                      style: AppTextStyles.dotDisplay(
                        color: AppColors.textPrimary,
                        size: 46,
                        weight: 700,
                        letterSpacing: 1.0,
                        height: 0.95,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'km/h',
                      style: AppTextStyles.ui(
                        color: AppColors.textSecondary,
                        size: 11.5,
                        weight: FontWeight.w500,
                        height: 1.0,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      windMetaText,
                      style: AppTextStyles.ui(
                        color: const Color(0xFF8A8A92),
                        size: 9.8,
                        weight: FontWeight.w500,
                        letterSpacing: 0.5,
                        height: 1.0,
                        tabularFigures: true,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),

        // Bar Keamanan Batas Angin
        RichText(
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          text: TextSpan(
            children: [
              TextSpan(
                text: 'BATAS ANGIN: ',
                style: AppTextStyles.mono(
                  color: const Color(0xFF71717A),
                  size: 9.5,
                  weight: FontWeight.w600,
                  letterSpacing: 0.6,
                ),
              ),
              TextSpan(
                text: windRatioText,
                style: AppTextStyles.ui(
                  color: AppColors.textPrimary,
                  size: 11,
                  weight: FontWeight.w600,
                  tabularFigures: true,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 7),
        SizedBox(
          height: 12,
          child: RepaintBoundary(
            child: CustomPaint(
              painter: WindLimitBarPainter(
                fillFraction: fillFraction,
                warnFraction: warnWindKmh / maxWindKmh,
              ),
              child: const SizedBox.expand(),
            ),
          ),
        ),
        const SizedBox(height: 6),
        Align(
          alignment: Alignment.centerRight,
          child: Text(
            '$shearText \u2022 $maxAltText',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: AppTextStyles.mono(
              color: const Color(0xFF71717A),
              size: 9.0,
              weight: FontWeight.w500,
              letterSpacing: 0.5,
            ),
          ),
        ),
      ],
    );
  }
}

class WindRoseRadarPainter extends CustomPainter {
  const WindRoseRadarPainter({
    required this.hasData,
    required this.windDirDeg,
  });

  final bool hasData;
  final double windDirDeg;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width * 0.5, size.height * 0.51);
    final outerR = math.min(size.width * 0.37, size.height * 0.41);
    final tickOuterR = outerR + 7.5;
    final innerR = outerR * 0.54;

    // 1. Cincin konsentris halus `#262626`
    final ringPaint = Paint()
      ..color = AppColors.trackInactive
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0;

    canvas.drawCircle(center, outerR, ringPaint);
    canvas.drawCircle(center, outerR * 0.77, ringPaint);
    canvas.drawCircle(center, innerR, ringPaint);

    // Garis radial 8 arah sangat halus (hanya di antara innerR dan outerR agar pusat tetap bersih)
    final spokePaint = Paint()
      ..color = AppColors.trackInactive.withValues(alpha: 0.75)
      ..strokeWidth = 0.85;
    for (var i = 0; i < 8; i++) {
      final a = (math.pi / 4) * i;
      canvas.drawLine(
        Offset(center.dx + math.cos(a) * innerR, center.dy + math.sin(a) * innerR),
        Offset(center.dx + math.cos(a) * outerR, center.dy + math.sin(a) * outerR),
        spokePaint,
      );
    }

    // 2. Tick marks derajat melingkar (72 tick)
    const totalTicks = 72;
    for (var i = 0; i < totalTicks; i++) {
      final a = (math.pi * 2 / totalTicks) * i;
      final isMajor = i % 6 == 0;
      final r1 = outerR + 1.8;
      final r2 = isMajor ? tickOuterR : outerR + 4.8;
      canvas.drawLine(
        Offset(center.dx + math.cos(a) * r1, center.dy + math.sin(a) * r1),
        Offset(center.dx + math.cos(a) * r2, center.dy + math.sin(a) * r2),
        Paint()
          ..color = Colors.white.withValues(alpha: isMajor ? 0.28 : 0.12)
          ..strokeWidth = isMajor ? 1.0 : 0.75,
      );
    }

    // 3. Label mata angin N (merah #E52429), E, S, W
    void paintCardinal(String text, Offset pos, {bool north = false}) {
      final tp = TextPainter(
        text: TextSpan(
          text: text,
          style: AppTextStyles.mono(
            color: north ? AppColors.accentRed : const Color(0xFF8A8A92),
            size: 11.5,
            weight: north ? FontWeight.w700 : FontWeight.w500,
            height: 1.0,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, pos - Offset(tp.width / 2, tp.height / 2));
    }

    final labelR = tickOuterR + 13.0;
    paintCardinal('N', Offset(center.dx, center.dy - labelR), north: true);
    paintCardinal('E', Offset(center.dx + labelR, center.dy));
    paintCardinal('S', Offset(center.dx, center.dy + labelR));
    paintCardinal('W', Offset(center.dx - labelR, center.dy));

    // 4. Vektor panah arah angin merah `#E52429` + sektor kerucut gust semi-transparan
    if (hasData) {
      final angleRad = (windDirDeg - 90.0) * math.pi / 180.0;
      const coneHalfRad = 22.0 * math.pi / 180.0;

      // Kerucut gust semi-transparan di antara innerR dan outerR
      final gustPath = Path()
        ..arcTo(
          Rect.fromCircle(center: center, radius: outerR),
          angleRad - coneHalfRad,
          coneHalfRad * 2,
          true,
        )
        ..arcTo(
          Rect.fromCircle(center: center, radius: innerR * 0.85),
          angleRad + coneHalfRad,
          -coneHalfRad * 2,
          false,
        )
        ..close();

      canvas.drawPath(
        gustPath,
        Paint()
          ..shader = RadialGradient(
            colors: [
              AppColors.accentRed.withValues(alpha: 0.04),
              AppColors.accentRed.withValues(alpha: 0.22),
              AppColors.accentRed.withValues(alpha: 0.14),
            ],
            stops: const [0.35, 0.78, 1.0],
          ).createShader(Rect.fromCircle(center: center, radius: outerR)),
      );

      // Batang panah dari perimeter menuju pusat (arah datang angin)
      final tail = Offset(
        center.dx + math.cos(angleRad) * (outerR + 2),
        center.dy + math.sin(angleRad) * (outerR + 2),
      );
      final tip = Offset(
        center.dx + math.cos(angleRad) * (innerR * 0.74),
        center.dy + math.sin(angleRad) * (innerR * 0.74),
      );

      final arrowPaint = Paint()
        ..color = AppColors.accentRed
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round;

      canvas.drawLine(tail, tip, arrowPaint);

      // Ujung panah V tajam menghadap ke pusat
      final inwardAngle = angleRad + math.pi;
      const headLen = 9.0;
      const spread = 0.56;
      final wing1 = Offset(
        tip.dx - math.cos(inwardAngle - spread) * headLen,
        tip.dy - math.sin(inwardAngle - spread) * headLen,
      );
      final wing2 = Offset(
        tip.dx - math.cos(inwardAngle + spread) * headLen,
        tip.dy - math.sin(inwardAngle + spread) * headLen,
      );
      final headPath = Path()
        ..moveTo(wing1.dx, wing1.dy)
        ..lineTo(tip.dx, tip.dy)
        ..lineTo(wing2.dx, wing2.dy);
      canvas.drawPath(headPath, arrowPaint);
    }
  }

  @override
  bool shouldRepaint(covariant WindRoseRadarPainter oldDelegate) =>
      oldDelegate.hasData != hasData || oldDelegate.windDirDeg != windDirDeg;
}

class WindLimitBarPainter extends CustomPainter {
  const WindLimitBarPainter({
    required this.fillFraction,
    required this.warnFraction,
  });

  final double fillFraction;
  final double warnFraction;

  @override
  void paint(Canvas canvas, Size size) {
    const barH = 4.0;
    final barTop = (size.height - barH) / 2;
    final trackRect = RRect.fromRectAndRadius(
      Rect.fromLTWH(0, barTop, size.width, barH),
      const Radius.circular(2),
    );
    canvas.drawRRect(trackRect, Paint()..color = AppColors.trackInactive);

    final clampedFill = fillFraction.clamp(0.0, 1.0);
    if (clampedFill > 0) {
      final fillW = math.max(4.0, size.width * clampedFill);
      final fillRect = RRect.fromRectAndRadius(
        Rect.fromLTWH(0, barTop, fillW, barH),
        const Radius.circular(2),
      );
      canvas.drawRRect(fillRect, Paint()..color = AppColors.accentRed);
    }

    // Garis vertikal putus-putus putih statis di batas waspada (20 / 28 km/h)
    final markerX = (size.width * warnFraction.clamp(0.1, 0.95));
    final markerPaint = Paint()
      ..color = AppColors.textPrimary.withValues(alpha: 0.90)
      ..strokeWidth = 1.4
      ..strokeCap = StrokeCap.round;

    const dash = 2.6;
    const gap = 2.0;
    double y = 0;
    while (y < size.height) {
      canvas.drawLine(
        Offset(markerX, y),
        Offset(markerX, math.min(y + dash, size.height)),
        markerPaint,
      );
      y += dash + gap;
    }
  }

  @override
  bool shouldRepaint(covariant WindLimitBarPainter oldDelegate) =>
      oldDelegate.fillFraction != fillFraction ||
      oldDelegate.warnFraction != warnFraction;
}
