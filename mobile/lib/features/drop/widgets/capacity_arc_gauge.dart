import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Hero Capacity Gauge untuk halaman PENABURAN BENIH (`/drop`).
/// Busur terbuka bawah (~240°) berbentuk segmen garis radial tipis (merah `#E52429`
/// dengan ujung transisi putih tipis di atas track `#262626`), angka besar dot-matrix
/// di tengah, serta 3 chip parameter hairline (THRUST, BUKA, BOBOT) di bawahnya.
class CapacityArcGauge extends StatelessWidget {
  const CapacityArcGauge({
    super.key,
    required this.remaining,
    required this.loaded,
    required this.thrustPercent,
    required this.durationS,
    required this.weightG,
  });

  final int remaining;
  final int loaded;
  final double thrustPercent;
  final double durationS;
  final int weightG;

  @override
  Widget build(BuildContext context) {
    final safeLoaded = loaded <= 0 ? 100 : loaded;
    final progress = (remaining / safeLoaded).clamp(0.0, 1.0).toDouble();
    final pct = (progress * 100).round();

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          width: 228,
          height: 188,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Positioned.fill(
                child: RepaintBoundary(
                  child: CustomPaint(
                    painter: CapacityArcGaugePainter(progress: progress),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.only(top: 18),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      '$remaining',
                      style: AppTextStyles.dotDisplay(
                        color: AppColors.textPrimary,
                        size: 48,
                        weight: 700,
                        letterSpacing: 1.0,
                        height: 0.98,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      '/ $safeLoaded BENIH',
                      style: AppTextStyles.ui(
                        color: AppColors.textSecondary,
                        size: 11.5,
                        weight: FontWeight.w600,
                        letterSpacing: 0.9,
                        height: 1.1,
                        tabularFigures: true,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      '$pct% KAPASITAS',
                      style: AppTextStyles.ui(
                        color: const Color(0xFF71717A),
                        size: 10,
                        weight: FontWeight.w500,
                        letterSpacing: 1.0,
                        height: 1.1,
                        tabularFigures: true,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: _SpecChip(
                label: 'THRUST',
                value: '${thrustPercent.round()}%',
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _SpecChip(
                label: 'BUKA',
                value: '${durationS.toStringAsFixed(1)}s',
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _SpecChip(
                label: 'BOBOT',
                value: '${weightG}g',
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _SpecChip extends StatelessWidget {
  const _SpecChip({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
      decoration: BoxDecoration(
        color: AppColors.cardSurface,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      alignment: Alignment.center,
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: RichText(
          maxLines: 1,
          text: TextSpan(
            children: [
              TextSpan(
                text: '$label: ',
                style: AppTextStyles.ui(
                  color: const Color(0xFF71717A),
                  size: 10,
                  weight: FontWeight.w500,
                  letterSpacing: 0.5,
                ),
              ),
              TextSpan(
                text: value,
                style: AppTextStyles.ui(
                  color: AppColors.textPrimary,
                  size: 11.5,
                  weight: FontWeight.w600,
                  tabularFigures: true,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class CapacityArcGaugePainter extends CustomPainter {
  const CapacityArcGaugePainter({required this.progress});

  final double progress;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width * 0.5, size.height * 0.56);
    final outerRadius = math.min(size.width, size.height) * 0.47;
    final innerRadius = outerRadius - 14.0;
    final refRadius = innerRadius - 7.0;

    // Busur terbuka di bawah: ~240° (mulai 150°, menyapu searah jarum jam 240°)
    const startAngle = math.pi * 5 / 6; // 150°
    const sweepAngle = math.pi * 4 / 3; // 240°
    const totalSegments = 48;

    // Ring referensi tipis bagian dalam
    final refPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.08)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0;
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: refRadius),
      startAngle,
      sweepAngle,
      false,
      refPaint,
    );

    final clamped = progress.clamp(0.0, 1.0);
    final activeCount = (clamped * totalSegments).round();

    for (var i = 0; i < totalSegments; i++) {
      final t = totalSegments > 1 ? i / (totalSegments - 1) : 0.0;
      final angle = startAngle + sweepAngle * t;
      final isActive = i < activeCount;

      Color color;
      double segInner = innerRadius;
      double strokeW = 2.2;

      if (!isActive) {
        color = AppColors.trackInactive;
      } else if (i == activeCount - 1) {
        // Ujung transisi putih tipis di tepi aktif
        color = AppColors.textPrimary;
        segInner = innerRadius - 2.0;
        strokeW = 2.4;
      } else if (i == activeCount - 2 && activeCount > 2) {
        color = Color.lerp(AppColors.accentRed, Colors.white, 0.42)!;
      } else {
        color = AppColors.accentRed;
      }

      final p1 = Offset(
        center.dx + math.cos(angle) * segInner,
        center.dy + math.sin(angle) * segInner,
      );
      final p2 = Offset(
        center.dx + math.cos(angle) * outerRadius,
        center.dy + math.sin(angle) * outerRadius,
      );

      canvas.drawLine(
        p1,
        p2,
        Paint()
          ..color = color
          ..strokeWidth = strokeW
          ..strokeCap = StrokeCap.butt,
      );
    }

    // Label mikro 0% dan 100% di ujung bawah busur
    _paintEndLabel(
      canvas,
      '0%',
      Offset(
        center.dx + math.cos(startAngle) * (outerRadius + 4) - 10,
        center.dy + math.sin(startAngle) * (outerRadius + 4) + 6,
      ),
    );
    const endAngle = startAngle + sweepAngle;
    _paintEndLabel(
      canvas,
      '100%',
      Offset(
        center.dx + math.cos(endAngle) * (outerRadius + 4) - 12,
        center.dy + math.sin(endAngle) * (outerRadius + 4) + 6,
      ),
    );
  }

  void _paintEndLabel(Canvas canvas, String text, Offset offset) {
    final tp = TextPainter(
      text: TextSpan(
        text: text,
        style: AppTextStyles.mono(
          color: AppColors.textMuted,
          size: 8.5,
          weight: FontWeight.w500,
          letterSpacing: 0.4,
          height: 1.0,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, offset);
  }

  @override
  bool shouldRepaint(covariant CapacityArcGaugePainter oldDelegate) =>
      oldDelegate.progress != progress;
}
