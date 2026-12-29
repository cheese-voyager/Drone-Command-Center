import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Konversi sudut derajat kompas (0..360) ke arah mata angin standar (N, NE, E, SE, S, SW, W, NW).
String headingCardinal(double deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  final normalized = ((deg % 360) + 360) % 360;
  final idx = ((normalized + 22.5) ~/ 45) % 8;
  return dirs[idx];
}

/// Kompas taktis Dotwave/Nothing OS dengan ring tick, 1 set mata angin bersih
/// (N merah, E/S/W putih), angka derajat tegak, jarum heading dinamis, dan readout altitude.
class TacticalCompass extends StatelessWidget {
  const TacticalCompass({
    super.key,
    required this.headingDeg,
    required this.altitudeText,
    this.size = 152,
  });

  final double headingDeg;
  final String altitudeText;
  final double size;

  TextSpan _buildAltitudeSpan(double displaySize) {
    final mainStyle = AppTextStyles.dotDisplay(
      color: AppColors.textPrimary,
      size: displaySize,
      weight: 700,
      letterSpacing: 0.4,
      height: 1.0,
    );
    final dotIndex = altitudeText.indexOf('.');
    if (dotIndex == -1) {
      return TextSpan(text: altitudeText, style: mainStyle);
    }
    final intPart = altitudeText.substring(0, dotIndex);
    final fracPart = altitudeText.substring(dotIndex + 1);
    return TextSpan(
      children: [
        TextSpan(text: intPart, style: mainStyle),
        TextSpan(
          text: '.',
          style: AppTextStyles.mono(
            color: AppColors.textPrimary,
            size: displaySize * 0.78,
            weight: FontWeight.w700,
            letterSpacing: 0,
            height: 1.0,
          ),
        ),
        TextSpan(text: fracPart, style: mainStyle),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final displaySize = size * 0.145;
    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        alignment: Alignment.center,
        children: [
          RepaintBoundary(
            child: CustomPaint(
              size: Size.square(size),
              painter: TacticalCompassPainter(headingDeg: headingDeg),
            ),
          ),
          Padding(
            padding: EdgeInsets.symmetric(horizontal: size * 0.24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text.rich(
                    _buildAltitudeSpan(displaySize),
                    maxLines: 1,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  'ALTITUDE',
                  maxLines: 1,
                  style: AppTextStyles.mono(
                    color: AppColors.textMuted,
                    size: 8,
                    weight: FontWeight.w500,
                    letterSpacing: 1.1,
                    height: 1.0,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class TacticalCompassPainter extends CustomPainter {
  const TacticalCompassPainter({required this.headingDeg});

  final double headingDeg;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final outerR = math.min(size.width, size.height) / 2;
    final labelR = outerR - 8;
    final tickOuterR = outerR - 19;
    final tickInnerMajorR = tickOuterR - 7.5;
    final tickInnerMinorR = tickOuterR - 4.0;
    final innerCircleR = tickInnerMajorR - 7;

    // Subtle outer hairline circle & inner center frame
    final ringPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.08)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0;
    canvas.drawCircle(center, tickOuterR + 1.5, ringPaint);
    canvas.drawCircle(
      center,
      innerCircleR,
      Paint()
        ..color = Colors.white.withValues(alpha: 0.09)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.9,
    );

    // Subtle inner dark matte fill for crisp altitude contrast
    canvas.drawCircle(
      center,
      innerCircleR,
      Paint()
        ..color = const Color(0xFF0A0A0A).withValues(alpha: 0.72)
        ..style = PaintingStyle.fill,
    );

    // 72 fine tick marks (every 5 degrees)
    for (var deg = 0; deg < 360; deg += 5) {
      final rad = (deg - 90) * math.pi / 180;
      final isCardinal = deg % 90 == 0;
      final isMajor = deg % 30 == 0;
      final rIn = isCardinal
          ? tickInnerMajorR - 1.5
          : (isMajor ? tickInnerMajorR : tickInnerMinorR);

      final color = deg == 0
          ? AppColors.accentRed
          : (isCardinal
              ? AppColors.textPrimary.withValues(alpha: 0.85)
              : (isMajor
                  ? AppColors.textSecondary.withValues(alpha: 0.55)
                  : AppColors.textMuted.withValues(alpha: 0.45)));

      final p1 = Offset(
        center.dx + math.cos(rad) * rIn,
        center.dy + math.sin(rad) * rIn,
      );
      final p2 = Offset(
        center.dx + math.cos(rad) * tickOuterR,
        center.dy + math.sin(rad) * tickOuterR,
      );
      canvas.drawLine(
        p1,
        p2,
        Paint()
          ..color = color
          ..strokeWidth = isCardinal ? 1.5 : (isMajor ? 1.1 : 0.8)
          ..strokeCap = StrokeCap.round,
      );
    }

    // Helper to paint crisp upright monospace labels around the outer ring
    void drawLabel(
      String text,
      double deg,
      double radius, {
      required Color color,
      required double fontSize,
      FontWeight weight = FontWeight.w500,
    }) {
      final rad = (deg - 90) * math.pi / 180;
      final pos = Offset(
        center.dx + math.cos(rad) * radius,
        center.dy + math.sin(rad) * radius,
      );
      final tp = TextPainter(
        text: TextSpan(
          text: text,
          style: AppTextStyles.mono(
            color: color,
            size: fontSize,
            weight: weight,
            letterSpacing: 0,
            height: 1.0,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, pos - Offset(tp.width / 2, tp.height / 2));
    }

    // ONLY ONE clean set of cardinal letters (N red, E/S/W white)
    drawLabel('N', 0, labelR, color: AppColors.accentRed, fontSize: 9.5, weight: FontWeight.w700);
    drawLabel('E', 90, labelR, color: AppColors.textPrimary, fontSize: 9.5, weight: FontWeight.w700);
    drawLabel('S', 180, labelR, color: AppColors.textPrimary, fontSize: 9.5, weight: FontWeight.w700);
    drawLabel('W', 270, labelR, color: AppColors.textPrimary, fontSize: 9.5, weight: FontWeight.w700);

    // Upright degree numbers
    for (final deg in const [30, 60, 120, 150, 210, 240, 300, 330]) {
      drawLabel(
        '$deg',
        deg.toDouble(),
        labelR,
        color: AppColors.textMuted,
        fontSize: 7.5,
      );
    }

    // Dynamic heading pointer triangle pointing outward at headingDeg
    final hRad = (headingDeg - 90) * math.pi / 180;
    final tipR = tickOuterR - 1.5;
    final baseR = innerCircleR - 0.5;
    const halfBaseAngle = 0.14;

    final tip = Offset(
      center.dx + math.cos(hRad) * tipR,
      center.dy + math.sin(hRad) * tipR,
    );
    final baseLeft = Offset(
      center.dx + math.cos(hRad - halfBaseAngle) * baseR,
      center.dy + math.sin(hRad - halfBaseAngle) * baseR,
    );
    final baseRight = Offset(
      center.dx + math.cos(hRad + halfBaseAngle) * baseR,
      center.dy + math.sin(hRad + halfBaseAngle) * baseR,
    );

    final pointerPath = Path()
      ..moveTo(tip.dx, tip.dy)
      ..lineTo(baseLeft.dx, baseLeft.dy)
      ..lineTo(baseRight.dx, baseRight.dy)
      ..close();

    canvas.drawPath(
      pointerPath,
      Paint()
        ..color = AppColors.textPrimary
        ..style = PaintingStyle.fill,
    );
    canvas.drawPath(
      pointerPath,
      Paint()
        ..color = AppColors.canvas
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.8,
    );
  }

  @override
  bool shouldRepaint(covariant TacticalCompassPainter oldDelegate) =>
      oldDelegate.headingDeg != headingDeg;
}
