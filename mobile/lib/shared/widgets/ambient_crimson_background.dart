import 'package:flutter/material.dart';

import '../../core/constants/app_colors.dart';

/// Latar belakang matte obsidian global dengan ambient crimson glow murni kode.
/// Tanpa gambar statis, tanpa BackdropFilter, ringan di Flutter Web & Android.
class AmbientCrimsonBackground extends StatelessWidget {
  const AmbientCrimsonBackground({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: AppColors.canvas,
      child: Stack(
        fit: StackFit.expand,
        children: [
          const IgnorePointer(
            child: RepaintBoundary(
              child: CustomPaint(
                painter: _AmbientCrimsonPainter(),
                child: SizedBox.expand(),
              ),
            ),
          ),
          child,
        ],
      ),
    );
  }
}

class _AmbientCrimsonPainter extends CustomPainter {
  const _AmbientCrimsonPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final topCenter = Offset(size.width * 0.86, size.height * 0.06);
    final topRadius = size.width * 0.95;
    final topPaint = Paint()
      ..shader = RadialGradient(
        colors: [
          AppColors.ambientGlow.withValues(alpha: 0.38),
          AppColors.ambientGlow.withValues(alpha: 0.14),
          Colors.transparent,
        ],
        stops: const [0.0, 0.45, 1.0],
      ).createShader(Rect.fromCircle(center: topCenter, radius: topRadius));
    canvas.drawCircle(topCenter, topRadius, topPaint);

    final bottomCenter = Offset(size.width * 0.78, size.height * 0.78);
    final bottomRadius = size.width * 0.85;
    final bottomPaint = Paint()
      ..shader = RadialGradient(
        colors: [
          AppColors.ambientGlow.withValues(alpha: 0.15),
          AppColors.ambientGlow.withValues(alpha: 0.05),
          Colors.transparent,
        ],
        stops: const [0.0, 0.5, 1.0],
      ).createShader(Rect.fromCircle(center: bottomCenter, radius: bottomRadius));
    canvas.drawCircle(bottomCenter, bottomRadius, bottomPaint);
  }

  @override
  bool shouldRepaint(covariant _AmbientCrimsonPainter oldDelegate) => false;
}

/// Tekstur micro-dot grid halus untuk permukaan hero card (opacity 0.05).
class MicroDotGridPainter extends CustomPainter {
  const MicroDotGridPainter({
    this.spacing = 10.0,
    this.dotRadius = 0.7,
    this.opacity = 0.05,
  });

  final double spacing;
  final double dotRadius;
  final double opacity;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = Colors.white.withValues(alpha: opacity)
      ..style = PaintingStyle.fill;
    for (double y = spacing * 0.5; y < size.height; y += spacing) {
      for (double x = spacing * 0.5; x < size.width; x += spacing) {
        canvas.drawCircle(Offset(x, y), dotRadius, paint);
      }
    }
  }

  @override
  bool shouldRepaint(covariant MicroDotGridPainter oldDelegate) =>
      oldDelegate.spacing != spacing ||
      oldDelegate.dotRadius != dotRadius ||
      oldDelegate.opacity != opacity;
}
