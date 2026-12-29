import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Matriks filter grayscale high-contrast gelap untuk mengubah foto drone asli
/// (`operator-drone.png`) menjadi monokrom gunmetal stealth yang menyatu di atas
/// kanvas radar `#0A0A0A` sambil mempertahankan alpha transparan penuh.
const List<double> stealthDroneMonoMatrix = <double>[
  0.25, 0.27, 0.22, 0, -10,
  0.26, 0.28, 0.23, 0, -10,
  0.27, 0.29, 0.24, 0, -8,
  0,    0,    0,    1, 0,
];

/// Kartu Hero `VISUALISASI UNIT & TELEMETRI REAL-TIME` untuk `/thruster`.
/// Menampilkan radar konsentris `#0A0A0A`, foto drone asli dalam mode stealth
/// monokrom, 4 callout motor dengan garis leader teknis, serta indikator rotasi
/// merah `#E52429` (atau cincin dropper untuk `SEEDER (CH9)`) secara real-time.
class ThrusterRadarHeroCard extends StatelessWidget {
  const ThrusterRadarHeroCard({
    super.key,
    required this.running,
    required this.selectedTarget,
    required this.spinPhase,
    required this.m1Pwm,
    required this.m2Pwm,
    required this.m3Pwm,
    required this.m4Pwm,
  });

  final bool running;
  final String selectedTarget;

  /// Nilai animasi 0..1 untuk rotasi panah motor & pulsa cincin dropper saat aktif.
  final double spinPhase;
  final int m1Pwm;
  final int m2Pwm;
  final int m3Pwm;
  final int m4Pwm;

  bool _isMotorTargeted(int motorId) {
    if (selectedTarget == 'all_motors') return true;
    return selectedTarget == 'motor_$motorId';
  }

  @override
  Widget build(BuildContext context) {
    final pillColor = running ? AppColors.accentRed : AppColors.textSecondary;
    final pillLabel = running ? 'AKTIF' : 'STANDBY';
    final seederTargeted = selectedTarget == 'seeder';

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.cardSurface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Header kartu: kiri judul, kanan 1 pill STANDBY / AKTIF (tanpa pill bawah duplikat)
          Row(
            children: [
              Container(
                width: 6,
                height: 6,
                decoration: const BoxDecoration(
                  color: AppColors.accentRed,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'VISUALISASI UNIT & TELEMETRI REAL-TIME',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.mono(
                    color: AppColors.textPrimary,
                    size: 10.2,
                    weight: FontWeight.w600,
                    letterSpacing: 0.9,
                    height: 1.1,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: running
                      ? AppColors.focalCardSurface
                      : const Color(0xFF0E0E0F),
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(
                    color: running
                        ? AppColors.accentRed
                        : AppColors.controlBorder,
                    width: 1,
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 5,
                      height: 5,
                      decoration: BoxDecoration(
                        color: pillColor,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 5),
                    Text(
                      pillLabel,
                      style: AppTextStyles.mono(
                        color: pillColor,
                        size: 9.0,
                        weight: FontWeight.w700,
                        letterSpacing: 0.7,
                        height: 1.0,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Kanvas Radar + Foto Drone Asli Stealth Monokrom + 4 Callout Motor
          Container(
            height: 274,
            decoration: BoxDecoration(
              color: const Color(0xFF0A0A0A),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppColors.hairlineDivider, width: 1),
            ),
            clipBehavior: Clip.antiAlias,
            child: LayoutBuilder(
              builder: (context, constraints) {
                final w = constraints.maxWidth;
                final h = constraints.maxHeight;
                final badgeW = math.min(132.0, (w - 28) * 0.43);

                return Stack(
                  fit: StackFit.expand,
                  children: [
                    // 1. Latar Radar Konsentris + Crosshair + Tick Derajat
                    const RepaintBoundary(
                      child: CustomPaint(
                        painter: _ThrusterRadarBgPainter(),
                      ),
                    ),

                    // 2. Foto Drone Asli Versi Stealth Monokrom (tanpa kotak batas kasar)
                    Center(
                      child: Padding(
                        padding: const EdgeInsets.only(top: 8),
                        child: ColorFiltered(
                          colorFilter: const ColorFilter.matrix(
                            stealthDroneMonoMatrix,
                          ),
                          child: Image.asset(
                            'assets/images/operator-drone.png',
                            width: math.min(w * 0.68, 224),
                            height: h * 0.62,
                            fit: BoxFit.contain,
                            filterQuality: FilterQuality.medium,
                            errorBuilder: (context, _, __) => Icon(
                              Icons.flight_rounded,
                              size: 84,
                              color: AppColors.textSecondary.withValues(alpha: 0.55),
                            ),
                          ),
                        ),
                      ),
                    ),

                    // 3. Leader lines teknis + indikator rotasi motor / cincin seeder aktif
                    RepaintBoundary(
                      child: CustomPaint(
                        painter: _ThrusterOverlayPainter(
                          running: running,
                          spinPhase: spinPhase,
                          m1Active: _isMotorTargeted(1),
                          m2Active: _isMotorTargeted(2),
                          m3Active: _isMotorTargeted(3),
                          m4Active: _isMotorTargeted(4),
                          seederActive: seederTargeted,
                          badgeW: badgeW,
                        ),
                      ),
                    ),

                    // 4. Empat Callout Motor Hairline di sudut kanvas
                    Positioned(
                      left: 10,
                      top: 10,
                      width: badgeW,
                      child: _MotorCalloutBox(
                        title: 'M3 (CW) \u2022 FRONT L',
                        pwm: m3Pwm,
                        highlighted: _isMotorTargeted(3),
                        running: running && _isMotorTargeted(3),
                      ),
                    ),
                    Positioned(
                      right: 10,
                      top: 10,
                      width: badgeW,
                      child: _MotorCalloutBox(
                        title: 'M1 (CCW) \u2022 FRONT R',
                        pwm: m1Pwm,
                        highlighted: _isMotorTargeted(1),
                        running: running && _isMotorTargeted(1),
                        alignRight: true,
                      ),
                    ),
                    Positioned(
                      left: 10,
                      bottom: 10,
                      width: badgeW,
                      child: _MotorCalloutBox(
                        title: 'M2 (CCW) \u2022 REAR L',
                        pwm: m2Pwm,
                        highlighted: _isMotorTargeted(2),
                        running: running && _isMotorTargeted(2),
                      ),
                    ),
                    Positioned(
                      right: 10,
                      bottom: 10,
                      width: badgeW,
                      child: _MotorCalloutBox(
                        title: 'M4 (CW) \u2022 REAR R',
                        pwm: m4Pwm,
                        highlighted: _isMotorTargeted(4),
                        running: running && _isMotorTargeted(4),
                        alignRight: true,
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _MotorCalloutBox extends StatelessWidget {
  const _MotorCalloutBox({
    required this.title,
    required this.pwm,
    required this.highlighted,
    required this.running,
    this.alignRight = false,
  });

  final String title;
  final int pwm;
  final bool highlighted;
  final bool running;
  final bool alignRight;

  @override
  Widget build(BuildContext context) {
    final safePwm = pwm <= 0 ? 1000 : pwm;
    final activeBorder = running
        ? AppColors.accentRed
        : (highlighted ? AppColors.focalCardBorder : AppColors.controlBorder);
    final bg = running
        ? AppColors.focalCardSurface
        : AppColors.cardSurfaceSolid.withValues(alpha: 0.90);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: activeBorder, width: 1),
      ),
      child: Column(
        crossAxisAlignment:
            alignRight ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: alignRight ? Alignment.centerRight : Alignment.centerLeft,
            child: Text(
              title,
              maxLines: 1,
              style: AppTextStyles.mono(
                color: highlighted
                    ? AppColors.textPrimary
                    : AppColors.textSecondary,
                size: 8.4,
                weight: FontWeight.w600,
                letterSpacing: 0.4,
                height: 1.05,
              ),
            ),
          ),
          const SizedBox(height: 3),
          Text(
            '$safePwm PWM',
            maxLines: 1,
            style: AppTextStyles.ui(
              color: running ? AppColors.accentRed : AppColors.textPrimary,
              size: 11.2,
              weight: FontWeight.w700,
              height: 1.05,
              tabularFigures: true,
            ),
          ),
        ],
      ),
    );
  }
}

class _ThrusterRadarBgPainter extends CustomPainter {
  const _ThrusterRadarBgPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width * 0.5, size.height * 0.52);
    final maxR = math.min(size.width, size.height) * 0.46;

    // Subtle radial crimson/obsidian depth di pusat radar
    canvas.drawCircle(
      center,
      maxR * 1.12,
      Paint()
        ..shader = RadialGradient(
          colors: [
            AppColors.ambientGlow.withValues(alpha: 0.14),
            Colors.transparent,
          ],
          stops: const [0.0, 1.0],
        ).createShader(Rect.fromCircle(center: center, radius: maxR * 1.12)),
    );

    // 3 cincin radar konsentris halus
    final ringPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.08)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0;

    for (final factor in const [1.0, 0.72, 0.44]) {
      canvas.drawCircle(center, maxR * factor, ringPaint);
    }

    // Garis crosshair halus
    final crossPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.06)
      ..strokeWidth = 1.0;
    canvas.drawLine(
      Offset(center.dx - maxR * 1.06, center.dy),
      Offset(center.dx + maxR * 1.06, center.dy),
      crossPaint,
    );
    canvas.drawLine(
      Offset(center.dx, center.dy - maxR * 1.06),
      Offset(center.dx, center.dy + maxR * 1.06),
      crossPaint,
    );

    // Tick derajat tipis (36 tick di cincin luar)
    final majorTick = Paint()
      ..color = Colors.white.withValues(alpha: 0.22)
      ..strokeWidth = 1.0;
    final minorTick = Paint()
      ..color = Colors.white.withValues(alpha: 0.10)
      ..strokeWidth = 0.8;

    for (var i = 0; i < 36; i++) {
      final a = (math.pi * 2 / 36) * i;
      final isMajor = i % 9 == 0;
      final inner = maxR * (isMajor ? 0.91 : 0.955);
      final p1 = Offset(
        center.dx + math.cos(a) * inner,
        center.dy + math.sin(a) * inner,
      );
      final p2 = Offset(
        center.dx + math.cos(a) * maxR,
        center.dy + math.sin(a) * maxR,
      );
      canvas.drawLine(p1, p2, isMajor ? majorTick : minorTick);
    }

    // Penanda arah depan (0° utara unit) kecil di atas cincin
    final nose = Offset(center.dx, center.dy - maxR - 5);
    final nosePath = Path()
      ..moveTo(nose.dx, nose.dy - 4)
      ..lineTo(nose.dx - 3.5, nose.dy + 2)
      ..lineTo(nose.dx + 3.5, nose.dy + 2)
      ..close();
    canvas.drawPath(nosePath, Paint()..color = AppColors.accentRed.withValues(alpha: 0.85));
  }

  @override
  bool shouldRepaint(covariant _ThrusterRadarBgPainter oldDelegate) => false;
}

class _ThrusterOverlayPainter extends CustomPainter {
  const _ThrusterOverlayPainter({
    required this.running,
    required this.spinPhase,
    required this.m1Active,
    required this.m2Active,
    required this.m3Active,
    required this.m4Active,
    required this.seederActive,
    required this.badgeW,
  });

  final bool running;
  final double spinPhase;
  final bool m1Active;
  final bool m2Active;
  final bool m3Active;
  final bool m4Active;
  final bool seederActive;
  final double badgeW;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;

    // Posisi proyeksi 4 motor dan seeder pada gambar `operator-drone.png` yang terpusat
    final imgW = math.min(w * 0.68, 224.0);
    final imgH = h * 0.62;
    final imgLeft = (w - imgW) / 2;
    final imgTop = (h - imgH) / 2 + 4;

    Offset imgPt(double fx, double fy) =>
        Offset(imgLeft + imgW * fx, imgTop + imgH * fy);

    // Posisi 4 motor sesuai foto operator-drone.png
    final m3Pos = imgPt(0.21, 0.28); // Front-Left (kiri atas)
    final m1Pos = imgPt(0.75, 0.28); // Front-Right (kanan atas)
    final m2Pos = imgPt(0.39, 0.45); // Rear-Left / foreground kiri
    final m4Pos = imgPt(0.51, 0.20); // Rear-Right / motor belakang
    final seederPos = imgPt(0.47, 0.59); // Dropper seeder tengah bawah

    // Leader lines dari 4 callout box ke 4 motor
    _drawLeader(
      canvas,
      from: Offset(10 + badgeW * 0.65, 50),
      elbow: Offset(m3Pos.dx - 14, 58),
      to: m3Pos,
      active: m3Active,
    );
    _drawLeader(
      canvas,
      from: Offset(w - 10 - badgeW * 0.65, 50),
      elbow: Offset(m1Pos.dx + 14, 58),
      to: m1Pos,
      active: m1Active,
    );
    _drawLeader(
      canvas,
      from: Offset(10 + badgeW * 0.72, h - 50),
      elbow: Offset(m2Pos.dx - 22, h - 72),
      to: m2Pos,
      active: m2Active,
    );
    _drawLeader(
      canvas,
      from: Offset(w - 10 - badgeW * 0.62, h - 50),
      elbow: Offset(m4Pos.dx + 34, h - 86),
      to: m4Pos,
      active: m4Active,
    );

    // Indikator rotasi motor aktif (CW / CCW)
    _drawMotorRing(canvas, center: m3Pos, active: m3Active, cw: true);
    _drawMotorRing(canvas, center: m1Pos, active: m1Active, cw: false);
    _drawMotorRing(canvas, center: m2Pos, active: m2Active, cw: false);
    _drawMotorRing(canvas, center: m4Pos, active: m4Active, cw: true);

    // Sorotan cincin merah di bagian bawah dropper saat SEEDER (CH9) dipilih
    if (seederActive) {
      final pulse = running ? (0.5 + 0.5 * math.sin(spinPhase * math.pi * 2)) : 0.35;
      final r = 18.0 + (running ? pulse * 5.0 : 0.0);
      canvas.drawCircle(
        seederPos,
        r,
        Paint()
          ..color = AppColors.accentRed.withValues(alpha: 0.14 + pulse * 0.12)
          ..style = PaintingStyle.fill,
      );
      canvas.drawCircle(
        seederPos,
        r,
        Paint()
          ..color = AppColors.accentRed
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.6,
      );
      canvas.drawCircle(
        seederPos,
        3.0,
        Paint()..color = AppColors.accentRed,
      );
      final tp = TextPainter(
        text: TextSpan(
          text: 'CH9 SEEDER',
          style: AppTextStyles.mono(
            color: AppColors.accentRed,
            size: 8.5,
            weight: FontWeight.w700,
            letterSpacing: 0.7,
            height: 1.0,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(seederPos.dx - tp.width / 2, seederPos.dy + r + 4));
    }
  }

  void _drawLeader(
    Canvas canvas, {
    required Offset from,
    required Offset elbow,
    required Offset to,
    required bool active,
  }) {
    final color = active && running
        ? AppColors.accentRed
        : (active
            ? Colors.white.withValues(alpha: 0.58)
            : Colors.white.withValues(alpha: 0.24));

    final path = Path()
      ..moveTo(from.dx, from.dy)
      ..lineTo(elbow.dx, elbow.dy)
      ..lineTo(to.dx, to.dy);

    canvas.drawPath(
      path,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = active && running ? 1.1 : 0.85,
    );
    canvas.drawCircle(
      to,
      active && running ? 3.0 : 2.2,
      Paint()..color = active && running ? AppColors.accentRed : color,
    );
  }

  void _drawMotorRing(
    Canvas canvas, {
    required Offset center,
    required bool active,
    required bool cw,
  }) {
    if (!active) return;

    const radius = 16.0;
    final dir = cw ? 1.0 : -1.0;
    final baseAngle = running ? (spinPhase * math.pi * 2 * dir) : 0.0;

    // Cincin target halus
    canvas.drawCircle(
      center,
      radius,
      Paint()
        ..color = AppColors.accentRed.withValues(alpha: running ? 0.30 : 0.22)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.0,
    );

    // 2 busur panah rotasi merah `#E52429`
    final arcPaint = Paint()
      ..color = AppColors.accentRed.withValues(alpha: running ? 0.95 : 0.65)
      ..style = PaintingStyle.stroke
      ..strokeWidth = running ? 2.0 : 1.4
      ..strokeCap = StrokeCap.round;

    const sweep = math.pi * 0.55;
    for (final offset in const [0.0, math.pi]) {
      final start = baseAngle + offset;
      canvas.drawArc(
        Rect.fromCircle(center: center, radius: radius),
        start,
        sweep * dir,
        false,
        arcPaint,
      );

      // Ujung panah rotasi
      final tipAngle = start + sweep * dir;
      final tip = Offset(
        center.dx + math.cos(tipAngle) * radius,
        center.dy + math.sin(tipAngle) * radius,
      );
      final tangent = tipAngle + (math.pi / 2) * dir;
      final wing1 = Offset(
        tip.dx + math.cos(tangent + 2.55) * 4.5,
        tip.dy + math.sin(tangent + 2.55) * 4.5,
      );
      final wing2 = Offset(
        tip.dx + math.cos(tangent - 2.55) * 4.5,
        tip.dy + math.sin(tangent - 2.55) * 4.5,
      );
      canvas.drawLine(tip, wing1, arcPaint);
      canvas.drawLine(tip, wing2, arcPaint);
    }
  }

  @override
  bool shouldRepaint(covariant _ThrusterOverlayPainter oldDelegate) =>
      oldDelegate.running != running ||
      oldDelegate.spinPhase != spinPhase ||
      oldDelegate.m1Active != m1Active ||
      oldDelegate.m2Active != m2Active ||
      oldDelegate.m3Active != m3Active ||
      oldDelegate.m4Active != m4Active ||
      oldDelegate.seederActive != seederActive ||
      oldDelegate.badgeW != badgeW;
}
