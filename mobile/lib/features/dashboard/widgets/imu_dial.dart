import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

enum ImuDialKind { pitch, roll, yaw }

/// Dial instrumen minimalis untuk 3 sumbu IMU lengkap: Pitch, Roll, dan Yaw.
class ImuDial extends StatelessWidget {
  const ImuDial({
    super.key,
    required this.kind,
    required this.valueDeg,
    this.size = 68,
  });

  final ImuDialKind kind;
  final double valueDeg;
  final double size;

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: CustomPaint(
        size: Size.square(size),
        painter: ImuDialPainter(kind: kind, valueDeg: valueDeg),
      ),
    );
  }
}

class ImuDialPainter extends CustomPainter {
  const ImuDialPainter({required this.kind, required this.valueDeg});

  final ImuDialKind kind;
  final double valueDeg;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = math.min(size.width, size.height) / 2 - 1;

    // Matte inner surface & subtle outer border
    canvas.drawCircle(
      center,
      radius,
      Paint()
        ..color = const Color(0xFF0E0E0E)
        ..style = PaintingStyle.fill,
    );
    canvas.drawCircle(
      center,
      radius,
      Paint()
        ..color = Colors.white.withValues(alpha: 0.14)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.0,
    );

    // Fine circular ticks
    final tickOuter = radius - 2.0;
    for (var i = 0; i < 36; i++) {
      final rad = (i * 10 - 90) * math.pi / 180;
      final isMajor = i % 9 == 0;
      final isMid = i % 3 == 0;
      final len = isMajor ? 5.0 : (isMid ? 3.4 : 2.0);
      final tickColor = (kind == ImuDialKind.yaw && i == 0)
          ? AppColors.accentRed
          : Colors.white.withValues(alpha: isMajor ? 0.42 : 0.17);
      canvas.drawLine(
        Offset(
          center.dx + math.cos(rad) * (tickOuter - len),
          center.dy + math.sin(rad) * (tickOuter - len),
        ),
        Offset(
          center.dx + math.cos(rad) * tickOuter,
          center.dy + math.sin(rad) * tickOuter,
        ),
        Paint()
          ..color = tickColor
          ..strokeWidth = isMajor ? 1.1 : 0.7,
      );
    }

    switch (kind) {
      case ImuDialKind.pitch:
        _paintPitch(canvas, center, radius);
      case ImuDialKind.roll:
        _paintRoll(canvas, center, radius);
      case ImuDialKind.yaw:
        _paintYaw(canvas, center, radius);
    }
  }

  /// Pitch: garis horizon horizontal bergeser naik-turun sesuai sudut pitch
  /// dengan skala tangga pitch vertikal halus.
  void _paintPitch(Canvas canvas, Offset center, double radius) {
    final clamped = valueDeg.clamp(-30.0, 30.0);
    final dy = -(clamped / 30.0) * (radius * 0.44);
    final lineW = radius * 0.56;

    // Vertical pitch ladder guide
    final ladderPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.18)
      ..strokeWidth = 0.9;
    canvas.drawLine(
      Offset(center.dx, center.dy - radius * 0.50),
      Offset(center.dx, center.dy + radius * 0.50),
      ladderPaint,
    );
    for (final step in const [-0.30, -0.15, 0.15, 0.30]) {
      final y = center.dy + radius * step;
      final w = step.abs() > 0.2 ? 5.0 : 3.0;
      canvas.drawLine(
        Offset(center.dx - w, y),
        Offset(center.dx + w, y),
        ladderPaint,
      );
    }

    // Moving horizontal pitch bar
    canvas.drawLine(
      Offset(center.dx - lineW, center.dy + dy),
      Offset(center.dx + lineW, center.dy + dy),
      Paint()
        ..color = AppColors.textPrimary
        ..strokeWidth = 1.8
        ..strokeCap = StrokeCap.round,
    );

    // Center reference pip
    canvas.drawCircle(
      Offset(center.dx, center.dy + dy),
      2.2,
      Paint()..color = AppColors.accentRed,
    );
  }

  /// Roll: garis horizon berotasi miring sesuai derajat roll dengan indikator sayap.
  void _paintRoll(Canvas canvas, Offset center, double radius) {
    final clamped = valueDeg.clamp(-45.0, 45.0);
    final rad = clamped * math.pi / 180;
    final lineW = radius * 0.56;

    // Top bank-angle reference triangle
    final topRef = Path()
      ..moveTo(center.dx, center.dy - radius + 7.5)
      ..lineTo(center.dx - 2.6, center.dy - radius + 11.5)
      ..lineTo(center.dx + 2.6, center.dy - radius + 11.5)
      ..close();
    canvas.drawPath(
      topRef,
      Paint()..color = Colors.white.withValues(alpha: 0.35),
    );

    // Rotating horizon line with winglet ticks
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.rotate(rad);

    final horizonPaint = Paint()
      ..color = AppColors.textPrimary
      ..strokeWidth = 1.8
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(-lineW, 0), const Offset(-5, 0), horizonPaint);
    canvas.drawLine(const Offset(5, 0), Offset(lineW, 0), horizonPaint);
    // Subtle downward wing tips to distinguish roll attitude clearly
    canvas.drawLine(Offset(-lineW, 0), Offset(-lineW, 4), horizonPaint);
    canvas.drawLine(Offset(lineW, 0), Offset(lineW, 4), horizonPaint);

    // Center pivot ring
    canvas.drawCircle(
      Offset.zero,
      2.4,
      Paint()
        ..color = AppColors.textSecondary
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.2,
    );
    canvas.restore();
  }

  /// Yaw: ring derajat dengan penanda `N` merah di atas dan jarum top-down berputar sesuai sudut yaw.
  void _paintYaw(Canvas canvas, Offset center, double radius) {
    final labelR = radius - 11.5;
    void drawDir(String t, double deg, Color color) {
      final rad = (deg - 90) * math.pi / 180;
      final pos = Offset(
        center.dx + math.cos(rad) * labelR,
        center.dy + math.sin(rad) * labelR,
      );
      final tp = TextPainter(
        text: TextSpan(
          text: t,
          style: AppTextStyles.mono(
            color: color,
            size: 7.4,
            weight: FontWeight.w700,
            letterSpacing: 0,
            height: 1.0,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, pos - Offset(tp.width / 2, tp.height / 2));
    }

    drawDir('N', 0, AppColors.accentRed);
    drawDir('E', 90, AppColors.textPrimary);
    drawDir('S', 180, AppColors.textPrimary);
    drawDir('W', 270, AppColors.textPrimary);

    // Top-down yaw needle rotated by yaw angle
    final needleRad = (valueDeg - 90) * math.pi / 180;
    final tipLen = radius * 0.48;
    final tailLen = radius * 0.40;
    const halfW = 3.2;

    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.rotate(needleRad + math.pi / 2);

    // Forward nose pointer (white)
    final front = Path()
      ..moveTo(0, -tipLen)
      ..lineTo(-halfW, 0)
      ..lineTo(halfW, 0)
      ..close();
    canvas.drawPath(front, Paint()..color = AppColors.textPrimary);

    // Rear tail (muted)
    final back = Path()
      ..moveTo(0, tailLen)
      ..lineTo(-halfW, 0)
      ..lineTo(halfW, 0)
      ..close();
    canvas.drawPath(back, Paint()..color = AppColors.textMuted);

    // Red pivot dot
    canvas.drawCircle(Offset.zero, 2.0, Paint()..color = AppColors.accentRed);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant ImuDialPainter oldDelegate) =>
      oldDelegate.kind != kind || oldDelegate.valueDeg != valueDeg;
}
