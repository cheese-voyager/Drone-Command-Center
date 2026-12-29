import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Section borderless `KESEIMBANGAN SEL (${cellCount}S)` dengan Differential
/// Cell Equalizer (`CustomPainter`) yang otomatis menyesuaikan 3S–6S.
class CellBalanceEqualizerSection extends StatelessWidget {
  const CellBalanceEqualizerSection({
    super.key,
    required this.cellCount,
    required this.cellVoltages,
  });

  final int cellCount;
  final List<double?> cellVoltages;

  @override
  Widget build(BuildContext context) {
    final safeCount = cellCount.clamp(3, 6);
    final normalizedCells = List<double?>.generate(
      safeCount,
      (i) => i < cellVoltages.length ? cellVoltages[i] : null,
    );
    final valid = normalizedCells.whereType<double>().toList();
    final delta = valid.length >= 2
        ? (valid.reduce(math.max) - valid.reduce(math.min))
        : (valid.length == 1 ? 0.0 : null);

    final Color statusColor;
    final String statusText;
    if (delta == null) {
      statusColor = AppColors.textMuted;
      statusText = '\u0394 --V \u2022 OFFLINE';
    } else if (delta > 0.10) {
      statusColor = AppColors.accentRed;
      statusText = '\u0394 ${delta.toStringAsFixed(2)}V \u2022 KRITIS';
    } else if (delta > 0.05) {
      statusColor = AppColors.statusWarning;
      statusText = '\u0394 ${delta.toStringAsFixed(2)}V \u2022 WASPADA';
    } else {
      statusColor = AppColors.statusSafe;
      statusText = '\u0394 ${delta.toStringAsFixed(2)}V \u2022 SEIMBANG';
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Baris judul + pill delta tegangan
        Row(
          children: [
            Expanded(
              child: Text(
                'KESEIMBANGAN SEL (${safeCount}S)',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTextStyles.sectionHeader(),
              ),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
              decoration: BoxDecoration(
                color: statusColor.withValues(alpha: 0.10),
                borderRadius: BorderRadius.circular(7),
                border: Border.all(
                  color: statusColor.withValues(alpha: 0.45),
                  width: 1,
                ),
              ),
              child: Text(
                statusText,
                style: AppTextStyles.mono(
                  color: statusColor,
                  size: 9.2,
                  weight: FontWeight.w600,
                  letterSpacing: 0.4,
                  height: 1.0,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),

        // Differential Cell Equalizer Canvas
        SizedBox(
          height: 92,
          child: RepaintBoundary(
            child: CustomPaint(
              painter: CellEqualizerPainter(
                cellCount: safeCount,
                cellVoltages: normalizedCells,
              ),
              child: const SizedBox.expand(),
            ),
          ),
        ),
        const SizedBox(height: 8),

        // Label bawah rapi per sel: C1 3.86V, C2 3.85V, ...
        Row(
          children: [
            for (var i = 0; i < safeCount; i++)
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 2),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: RichText(
                      maxLines: 1,
                      text: TextSpan(
                        children: [
                          TextSpan(
                            text: 'C${i + 1} ',
                            style: AppTextStyles.mono(
                              color: const Color(0xFF71717A),
                              size: safeCount >= 6 ? 9.0 : 10.0,
                              weight: FontWeight.w500,
                            ),
                          ),
                          TextSpan(
                            text: normalizedCells[i] != null
                                ? '${normalizedCells[i]!.toStringAsFixed(2)}V'
                                : '--V',
                            style: AppTextStyles.mono(
                              color: AppColors.textPrimary,
                              size: safeCount >= 6 ? 9.0 : 10.0,
                              weight: FontWeight.w600,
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
      ],
    );
  }
}

class CellEqualizerPainter extends CustomPainter {
  const CellEqualizerPainter({
    required this.cellCount,
    required this.cellVoltages,
  });

  final int cellCount;
  final List<double?> cellVoltages;

  @override
  void paint(Canvas canvas, Size size) {
    final midY = size.height * 0.50;
    const topPad = 4.0;
    const botPad = 4.0;
    const railTop = topPad;
    final railBot = size.height - botPad;
    final railH = math.max(20.0, railBot - railTop);

    // 1. Garis baseline horizontal tipis di tengah + tick vertikal mikro sepanjang garis
    final basePaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.14)
      ..strokeWidth = 1.0;
    canvas.drawLine(Offset(0, midY), Offset(size.width, midY), basePaint);

    final baseTickPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.12)
      ..strokeWidth = 0.8;
    const baseTicks = 36;
    for (var i = 0; i <= baseTicks; i++) {
      final x = size.width * (i / baseTicks);
      final h = i % 6 == 0 ? 5.5 : 3.0;
      canvas.drawLine(Offset(x, midY - h), Offset(x, midY + h), baseTickPaint);
    }

    // 2. Kolom equalizer per sel (proporsional terhadap 3.30V .. 4.20V)
    final colW = size.width / cellCount;
    final trackPaint = Paint()
      ..color = const Color(0xFF202024)
      ..style = PaintingStyle.fill;
    final scaleTickPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.16)
      ..strokeWidth = 0.75;

    for (var i = 0; i < cellCount; i++) {
      final cx = colW * (i + 0.5);
      const barW = 4.0;

      // Rel track vertikal gelap
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset(cx, railTop + railH / 2),
            width: barW,
            height: railH,
          ),
          const Radius.circular(2),
        ),
        trackPaint,
      );

      // Tick skala kecil di sisi kanan rel vertikal
      const vTicks = 12;
      for (var t = 0; t <= vTicks; t++) {
        final ty = railTop + railH * (t / vTicks);
        final len = t % 3 == 0 ? 5.0 : 3.0;
        canvas.drawLine(
          Offset(cx + barW / 2 + 2.5, ty),
          Offset(cx + barW / 2 + 2.5 + len, ty),
          scaleTickPaint,
        );
      }

      // Jarum/bar merah aktif sesuai voltase sel (3.30V .. 4.20V)
      final v = i < cellVoltages.length ? cellVoltages[i] : null;
      if (v != null && v > 0) {
        final norm = ((v - 3.30) / 0.90).clamp(0.06, 1.0);
        final fillH = railH * norm;
        final barTop = railBot - fillH;
        final fillRect = Rect.fromLTRB(
          cx - barW / 2,
          barTop,
          cx + barW / 2,
          railBot,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(fillRect, const Radius.circular(2)),
          Paint()..color = AppColors.accentRed,
        );
        // Titik ujung atas tipis untuk kejelasan bacaan
        canvas.drawLine(
          Offset(cx - barW / 2, barTop + 1),
          Offset(cx + barW / 2, barTop + 1),
          Paint()
            ..color = AppColors.textPrimary.withValues(alpha: 0.85)
            ..strokeWidth = 1.4,
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant CellEqualizerPainter oldDelegate) =>
      oldDelegate.cellCount != cellCount ||
      oldDelegate.cellVoltages != cellVoltages;
}
