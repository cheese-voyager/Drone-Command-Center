import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Centerpiece bingkai 4 siku pembidik (`┌ ┐ └ ┘`) + logo wireframe transparan
/// resmi Astra Versa tanpa filter matriks grayscale.
class StealthEmblemFrame extends StatelessWidget {
  const StealthEmblemFrame({
    super.key,
    this.frameSize = 196,
    this.logoSize = 154,
  });

  final double frameSize;
  final double logoSize;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: frameSize,
      height: frameSize,
      child: Stack(
        alignment: Alignment.center,
        children: [
          const Positioned.fill(
            child: RepaintBoundary(
              child: CustomPaint(painter: ViewfinderBracketsPainter()),
            ),
          ),
          Opacity(
            opacity: 0.85,
            child: Image.asset(
              'assets/images/logo_astra_versa_wireframe.png',
              width: logoSize,
              height: logoSize,
              fit: BoxFit.contain,
              filterQuality: FilterQuality.high,
              color: const Color(0xFFA1A1AA),
              colorBlendMode: BlendMode.srcIn,
              errorBuilder: (context, _, __) => const Icon(
                Icons.shield_outlined,
                size: 86,
                color: Color(0xFF71717A),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// 4 siku pembidik tipis (`┌ ┐ └ ┘`, stroke `1px`, `#3F3F46`, lengan `16px`).
class ViewfinderBracketsPainter extends CustomPainter {
  const ViewfinderBracketsPainter();

  @override
  void paint(Canvas canvas, Size size) {
    const arm = 16.0;
    final paint = Paint()
      ..color = const Color(0xFF3F3F46)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0
      ..strokeCap = StrokeCap.square;

    final w = size.width;
    final h = size.height;

    // Kiri atas ┌
    canvas.drawLine(const Offset(0, arm), Offset.zero, paint);
    canvas.drawLine(Offset.zero, const Offset(arm, 0), paint);

    // Kanan atas ┐
    canvas.drawLine(Offset(w - arm, 0), Offset(w, 0), paint);
    canvas.drawLine(Offset(w, 0), Offset(w, arm), paint);

    // Kiri bawah └
    canvas.drawLine(Offset(0, h - arm), Offset(0, h), paint);
    canvas.drawLine(Offset(0, h), Offset(arm, h), paint);

    // Kanan bawah ┘
    canvas.drawLine(Offset(w - arm, h), Offset(w, h), paint);
    canvas.drawLine(Offset(w, h - arm), Offset(w, h), paint);
  }

  @override
  bool shouldRepaint(covariant ViewfinderBracketsPainter oldDelegate) => false;
}

/// Animasi gelombang **Dotwave Spectral Matrix** (`CustomPainter` + `RepaintBoundary`).
/// ~34 kolom vertikal berisi kapsul merah matte `#E52429` yang mengalir mulus
/// dari kiri ke kanan dengan gradasi opasitas ujung atas-bawah serta sweep progres.
class DotwaveSpectralWave extends StatelessWidget {
  const DotwaveSpectralWave({
    super.key,
    required this.wavePhase,
    required this.progress,
    this.height = 112,
  });

  final double wavePhase;
  final double progress;
  final double height;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: height,
      width: double.infinity,
      child: RepaintBoundary(
        child: CustomPaint(
          painter: DotwaveSpectralPainter(
            wavePhase: wavePhase,
            progress: progress,
          ),
        ),
      ),
    );
  }
}

class DotwaveSpectralPainter extends CustomPainter {
  const DotwaveSpectralPainter({
    required this.wavePhase,
    required this.progress,
  });

  final double wavePhase;
  final double progress;

  @override
  void paint(Canvas canvas, Size size) {
    const columns = 34;
    const capsuleW = 3.0;
    const capsuleH = 6.0;
    const rowStep = 9.0;
    const maxHalfRows = 6; // simetris atas & bawah di sekitar sumbu tengah

    final centerY = size.height / 2;
    final colStep = columns > 1 ? (size.width - capsuleW) / (columns - 1) : 0.0;
    final clampedProgress = progress.clamp(0.0, 1.0);

    for (var col = 0; col < columns; col++) {
      final normX = columns > 1 ? col / (columns - 1) : 0.5;
      final x = col * colStep;

      // Gelombang multi-harmonik mengalir mulus dari KIRI ke KANAN
      final travel1 = (normX * 2.1 - wavePhase) * math.pi * 2;
      final travel2 = (normX * 3.7 - wavePhase * 2.0) * math.pi * 2 + 0.9;
      final travel3 = (normX * 1.1 - wavePhase) * math.pi * 2 - 0.5;

      final rawWave = 0.52 +
          0.28 * math.sin(travel1) +
          0.16 * math.sin(travel2) +
          0.10 * math.cos(travel3);

      // Amplop lembut di tepi kiri & kanan agar proporsional seperti instrumen spektrum
      final edgeEnv = 0.58 + 0.42 * math.sin(normX * math.pi);
      final amp = (rawWave * edgeEnv).clamp(0.16, 1.0);
      final activeHalf = (amp * maxHalfRows).round().clamp(1, maxHalfRows);

      // Kolom di belakang posisi progres menyala penuh; di depan progres lebih redup
      final passedProgress = normX <= clampedProgress + 0.03;
      final colBoost = passedProgress ? 1.0 : 0.32;

      for (var row = -activeHalf; row <= activeHalf; row++) {
        final distFrac = activeHalf > 0 ? (row.abs() / activeHalf) : 0.0;
        // Gradasi opasitas halus: penuh di sumbu tengah, meredup di puncak/lembah
        final verticalAlpha = (1.0 - distFrac * 0.72).clamp(0.24, 1.0);
        final alpha = (verticalAlpha * colBoost).clamp(0.10, 1.0);

        final cy = centerY + row * rowStep;
        final rect = RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset(x + capsuleW / 2, cy),
            width: capsuleW,
            height: capsuleH,
          ),
          const Radius.circular(1.5),
        );

        canvas.drawRRect(
          rect,
          Paint()..color = AppColors.accentRed.withValues(alpha: alpha),
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant DotwaveSpectralPainter oldDelegate) =>
      oldDelegate.wavePhase != wavePhase || oldDelegate.progress != progress;
}

/// Segmented Progress Bar kapsul memanjang (`#0E0E0E`, border `#262626`,
/// tinggi `18px`, ~34 segmen kapsul `#E52429`) + 5 label skala `00 25 50 75 100`.
class BootSegmentedProgressBar extends StatelessWidget {
  const BootSegmentedProgressBar({
    super.key,
    required this.progress,
  });

  final double progress;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          height: 18,
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: const Color(0xFF0E0E0E),
            borderRadius: BorderRadius.circular(6),
            border: Border.all(color: AppColors.trackInactive, width: 1),
          ),
          child: RepaintBoundary(
            child: CustomPaint(
              painter: _SegmentedBarPainter(progress: progress),
              child: const SizedBox.expand(),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            for (final label in const ['00', '25', '50', '75', '100'])
              Text(
                label,
                style: AppTextStyles.mono(
                  color: const Color(0xFF52525B),
                  size: 10,
                  weight: FontWeight.w500,
                  letterSpacing: 0.4,
                  height: 1.0,
                ),
              ),
          ],
        ),
      ],
    );
  }
}

class _SegmentedBarPainter extends CustomPainter {
  const _SegmentedBarPainter({required this.progress});

  final double progress;

  @override
  void paint(Canvas canvas, Size size) {
    const segments = 34;
    const gap = 2.6;
    const totalGaps = gap * (segments - 1);
    final segW = math.max(1.5, (size.width - totalGaps) / segments);
    final filled = (progress.clamp(0.0, 1.0) * segments).round();

    final activePaint = Paint()..color = AppColors.accentRed;
    final inactivePaint = Paint()..color = const Color(0xFF1A1A1D);

    for (var i = 0; i < segments; i++) {
      final left = i * (segW + gap);
      final rrect = RRect.fromRectAndRadius(
        Rect.fromLTWH(left, 0, segW, size.height),
        const Radius.circular(1.5),
      );
      canvas.drawRRect(rrect, i < filled ? activePaint : inactivePaint);
    }
  }

  @override
  bool shouldRepaint(covariant _SegmentedBarPainter oldDelegate) =>
      oldDelegate.progress != progress;
}
