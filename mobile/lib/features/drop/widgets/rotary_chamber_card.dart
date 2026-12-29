import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Kartu visualisasi teknis `MEKANISME ROTARY CHAMBER • CUTAWAY` (100% pure Flutter).
/// Menampilkan hopper atas gunmetal berbibir rata, twin U-chute simetris, rotary drum
/// dengan pelindung atas & outlet bawah, bilah 2-blade hourglass rotary vane yang
/// berotasi 180° saat DROP beserta partikel benih jatuh, callout leader lines minimalis,
/// dan toggle `TRANSPARAN` | `TERTUTUP`.
class RotaryChamberCard extends StatelessWidget {
  const RotaryChamberCard({
    super.key,
    required this.transparent,
    required this.onToggleTransparent,
    required this.rotationAngle,
    required this.dropAnimProgress,
    required this.fillFraction,
  });

  final bool transparent;
  final ValueChanged<bool> onToggleTransparent;
  final double rotationAngle;
  final double dropAnimProgress;
  final double fillFraction;

  @override
  Widget build(BuildContext context) {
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
                  'MEKANISME ROTARY CHAMBER \u2022 CUTAWAY',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.mono(
                    color: AppColors.textPrimary,
                    size: 10.5,
                    weight: FontWeight.w600,
                    letterSpacing: 1.0,
                    height: 1.1,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Container(
            height: 224,
            decoration: BoxDecoration(
              color: const Color(0xFF0B0B0C),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppColors.hairlineDivider, width: 1),
            ),
            clipBehavior: Clip.antiAlias,
            child: RepaintBoundary(
              child: CustomPaint(
                painter: RotaryChamberPainter(
                  transparent: transparent,
                  rotationAngle: rotationAngle,
                  dropAnimProgress: dropAnimProgress,
                  fillFraction: fillFraction,
                ),
                child: const SizedBox.expand(),
              ),
            ),
          ),
          const SizedBox(height: 12),
          _ChamberModeToggle(
            transparent: transparent,
            onChanged: onToggleTransparent,
          ),
        ],
      ),
    );
  }
}

class _ChamberModeToggle extends StatelessWidget {
  const _ChamberModeToggle({
    required this.transparent,
    required this.onChanged,
  });

  final bool transparent;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: const Color(0xFF0C0C0C),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.hairlineDivider, width: 1),
      ),
      child: Row(
        children: [
          Expanded(
            child: _ToggleItem(
              label: 'TRANSPARAN',
              active: transparent,
              onTap: () => onChanged(true),
            ),
          ),
          const SizedBox(width: 4),
          Expanded(
            child: _ToggleItem(
              label: 'TERTUTUP',
              active: !transparent,
              onTap: () => onChanged(false),
            ),
          ),
        ],
      ),
    );
  }
}

class _ToggleItem extends StatelessWidget {
  const _ToggleItem({
    required this.label,
    required this.active,
    required this.onTap,
  });

  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        padding: const EdgeInsets.symmetric(vertical: 8),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: active ? AppColors.focalCardSurface : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: active ? AppColors.accentRed : Colors.transparent,
            width: 1,
          ),
        ),
        child: Text(
          label,
          maxLines: 1,
          style: AppTextStyles.mono(
            color: active ? AppColors.textPrimary : AppColors.textSecondary,
            size: 10.5,
            weight: active ? FontWeight.w700 : FontWeight.w500,
            letterSpacing: 0.9,
            height: 1.0,
          ),
        ),
      ),
    );
  }
}

class RotaryChamberPainter extends CustomPainter {
  const RotaryChamberPainter({
    required this.transparent,
    required this.rotationAngle,
    required this.dropAnimProgress,
    required this.fillFraction,
  });

  final bool transparent;
  final double rotationAngle;
  final double dropAnimProgress;
  final double fillFraction;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final cx = w * 0.49;

    // 0. Latar micro-dot blueprint halus
    _paintBlueprintDots(canvas, size);

    final contour = Paint()
      ..color = AppColors.textSecondary
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.05;

    final dimContour = Paint()
      ..color = AppColors.textSecondary.withValues(alpha: 0.45)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.85;

    // Dimensi mekanisme proporsional
    final drumR = math.min(w * 0.145, h * 0.195);
    final drumCenter = Offset(cx, h * 0.625);

    final hopperTopY = h * 0.145;
    final hopperBotY = h * 0.345;
    final hopperHalfW = math.min(w * 0.215, drumR * 1.85);
    final flangeHalfW = hopperHalfW + 10.0;
    const flangeH = 7.5;

    // 1. Twin U-Chute (digambar di belakang hopper lip & drum shroud agar rapi)
    _paintTwinUChutes(
      canvas,
      cx: cx,
      hopperBotY: hopperBotY,
      hopperHalfW: hopperHalfW,
      drumCenter: drumCenter,
      drumR: drumR,
      contour: contour,
    );

    // 2. Hopper Atas (persegi panjang lebar berbibir rata gunmetal)
    _paintHopper(
      canvas,
      cx: cx,
      topY: hopperTopY,
      botY: hopperBotY,
      halfW: hopperHalfW,
      flangeHalfW: flangeHalfW,
      flangeH: flangeH,
      contour: contour,
      dimContour: dimContour,
    );

    // 3. Outlet bawah drum
    _paintOutlet(
      canvas,
      drumCenter: drumCenter,
      drumR: drumR,
      bottomY: h * 0.92,
      contour: contour,
    );

    // 4. Pelindung lengkung atas drum (top shroud hood)
    _paintTopShroud(
      canvas,
      drumCenter: drumCenter,
      drumR: drumR,
      contour: contour,
    );

    // 5. Rotary Drum & 2-Blade Hourglass Rotary Vane
    _paintRotaryDrumAndVane(
      canvas,
      drumCenter: drumCenter,
      drumR: drumR,
      contour: contour,
    );

    // 6. Partikel benih jatuh keluar melalui OUTLET saat animasi DROP aktif
    if (dropAnimProgress > 0.01 && dropAnimProgress < 0.99) {
      _paintFallingSeeds(
        canvas,
        drumCenter: drumCenter,
        drumR: drumR,
        canvasHeight: h,
      );
    }

    // 7. Callout leader lines minimalis (tanpa tumpang tindih)
    _paintCallouts(
      canvas,
      size: size,
      cx: cx,
      hopperTopY: hopperTopY,
      hopperHalfW: hopperHalfW,
      flangeHalfW: flangeHalfW,
      drumCenter: drumCenter,
      drumR: drumR,
    );
  }

  void _paintBlueprintDots(Canvas canvas, Size size) {
    final dotPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.045)
      ..style = PaintingStyle.fill;
    const step = 14.0;
    for (double y = 10; y < size.height; y += step) {
      for (double x = 10; x < size.width; x += step) {
        canvas.drawCircle(Offset(x, y), 0.65, dotPaint);
      }
    }
  }

  void _paintHopper(
    Canvas canvas, {
    required double cx,
    required double topY,
    required double botY,
    required double halfW,
    required double flangeHalfW,
    required double flangeH,
    required Paint contour,
    required Paint dimContour,
  }) {
    final tankRect = Rect.fromLTRB(cx - halfW, topY + flangeH, cx + halfW, botY);
    final tankPath = Path()
      ..moveTo(tankRect.left, tankRect.top)
      ..lineTo(tankRect.right, tankRect.top)
      ..lineTo(tankRect.right, tankRect.bottom - 6)
      ..lineTo(tankRect.right - 8, tankRect.bottom)
      ..lineTo(tankRect.left + 8, tankRect.bottom)
      ..lineTo(tankRect.left, tankRect.bottom - 6)
      ..close();

    final gunmetal = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.centerLeft,
        end: Alignment.centerRight,
        colors: [
          Color(0xFF27272A),
          Color(0xFF3F3F46),
          Color(0xFF2E2E33),
          Color(0xFF232327),
        ],
        stops: [0.0, 0.32, 0.72, 1.0],
      ).createShader(tankRect);

    canvas.drawPath(tankPath, gunmetal);

    // Cutaway jendela benih di dalam hopper saat mode TRANSPARAN
    if (transparent) {
      final windowRect = Rect.fromLTRB(
        tankRect.left + 8,
        tankRect.top + 5,
        tankRect.right - 8,
        tankRect.bottom - 5,
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(windowRect, const Radius.circular(4)),
        Paint()..color = const Color(0xFF101013),
      );

      final clampedFill = fillFraction.clamp(0.0, 1.0);
      if (clampedFill > 0.02) {
        canvas.save();
        canvas.clipRRect(
          RRect.fromRectAndRadius(windowRect, const Radius.circular(4)),
        );
        final fillHeight = windowRect.height * (0.20 + 0.75 * clampedFill);
        final seedTop = windowRect.bottom - fillHeight;
        final pilePaint = Paint()..color = const Color(0xFF6B553E).withValues(alpha: 0.45);
        canvas.drawRect(
          Rect.fromLTRB(windowRect.left, seedTop, windowRect.right, windowRect.bottom),
          pilePaint,
        );
        // Butiran benih tersusun rapi
        const cols = 9;
        final rows = (clampedFill * 4).ceil().clamp(1, 4);
        final cellW = windowRect.width / cols;
        final cellH = (windowRect.bottom - seedTop) / rows;
        for (var r = 0; r < rows; r++) {
          for (var c = 0; c < cols; c++) {
            final shift = (r.isOdd ? cellW * 0.35 : 0.0);
            final sx = windowRect.left + cellW * (c + 0.45) + shift;
            final sy = windowRect.bottom - cellH * (r + 0.5);
            if (sx > windowRect.right - 3) continue;
            final tone = (r + c).isEven
                ? const Color(0xFFC4A484)
                : const Color(0xFF9C7D5E);
            canvas.drawOval(
              Rect.fromCenter(center: Offset(sx, sy), width: 5.5, height: 3.4),
              Paint()..color = tone,
            );
          }
        }
        canvas.restore();
      }
      canvas.drawRRect(
        RRect.fromRectAndRadius(windowRect, const Radius.circular(4)),
        dimContour,
      );
    } else {
      // Garis rusuk teknis panel tertutup
      for (final dx in [-halfW * 0.45, 0.0, halfW * 0.45]) {
        canvas.drawLine(
          Offset(cx + dx, tankRect.top + 4),
          Offset(cx + dx, tankRect.bottom - 4),
          dimContour,
        );
      }
    }

    canvas.drawPath(tankPath, contour);

    // Bibir rata (flat flange lip) bagian atas hopper
    final flangeRect = RRect.fromRectAndRadius(
      Rect.fromLTRB(cx - flangeHalfW, topY, cx + flangeHalfW, topY + flangeH),
      const Radius.circular(2.5),
    );
    final flangePaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [Color(0xFF47474F), Color(0xFF2B2B30)],
      ).createShader(flangeRect.outerRect);
    canvas.drawRRect(flangeRect, flangePaint);
    canvas.drawRRect(flangeRect, contour);
  }

  void _paintTwinUChutes(
    Canvas canvas, {
    required double cx,
    required double hopperBotY,
    required double hopperHalfW,
    required Offset drumCenter,
    required double drumR,
    required Paint contour,
  }) {
    const pipeW = 11.5;

    for (final sign in const [-1.0, 1.0]) {
      final startX = cx + sign * (hopperHalfW * 0.72);
      final startY = hopperBotY - 1;
      final outerKneeX = cx + sign * (hopperHalfW * 0.86);
      final bottomBendY = drumCenter.dy + drumR * 0.34;
      final entryX = drumCenter.dx + sign * (drumR * 0.88);
      final entryY = drumCenter.dy + drumR * 0.05;

      final chutePath = Path()
        ..moveTo(startX, startY)
        ..cubicTo(
          outerKneeX,
          startY + (bottomBendY - startY) * 0.52,
          outerKneeX + sign * 8,
          bottomBendY,
          entryX,
          entryY,
        );

      // Outline luar pipa
      canvas.drawPath(
        chutePath,
        Paint()
          ..color = AppColors.textSecondary
          ..style = PaintingStyle.stroke
          ..strokeWidth = pipeW + 2.2
          ..strokeCap = StrokeCap.butt,
      );
      // Badan logam pipa gunmetal
      canvas.drawPath(
        chutePath,
        Paint()
          ..color = const Color(0xFF34343B)
          ..style = PaintingStyle.stroke
          ..strokeWidth = pipeW
          ..strokeCap = StrokeCap.butt,
      );
      // Saluran dalam pipa gelap (terlihat jelas saat mode transparan)
      canvas.drawPath(
        chutePath,
        Paint()
          ..color = transparent
              ? const Color(0xFF101014)
              : const Color(0xFF25252A)
          ..style = PaintingStyle.stroke
          ..strokeWidth = transparent ? pipeW - 4.2 : 1.4
          ..strokeCap = StrokeCap.butt,
      );

      // Butiran benih mengalir di lekukan chute saat mode TRANSPARAN
      if (transparent && fillFraction > 0.04) {
        final seedSpots = [
          Offset(
            startX + sign * 3.5,
            startY + (bottomBendY - startY) * 0.34,
          ),
          Offset(
            outerKneeX + sign * 1.5,
            startY + (bottomBendY - startY) * 0.66,
          ),
        ];
        for (final pt in seedSpots) {
          canvas.drawCircle(pt, 2.2, Paint()..color = const Color(0xFFC4A484));
        }
      }

      // Collar sambungan di bawah hopper
      final collarRect = Rect.fromCenter(
        center: Offset(startX, startY + 2),
        width: pipeW + 4,
        height: 4.5,
      );
      canvas.drawRect(collarRect, Paint()..color = const Color(0xFF3F3F46));
      canvas.drawRect(collarRect, contour);
    }
  }

  void _paintTopShroud(
    Canvas canvas, {
    required Offset drumCenter,
    required double drumR,
    required Paint contour,
  }) {
    final shroudOuterR = drumR + 8.5;
    final shroudInnerR = drumR + 2.0;
    const startA = -math.pi * 0.84;
    const endA = -math.pi * 0.16;

    final shroudPath = Path()
      ..arcTo(
        Rect.fromCircle(center: drumCenter, radius: shroudOuterR),
        startA,
        endA - startA,
        true,
      )
      ..arcTo(
        Rect.fromCircle(center: drumCenter, radius: shroudInnerR),
        endA,
        startA - endA,
        false,
      )
      ..close();

    canvas.drawPath(
      shroudPath,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFF3F3F46), Color(0xFF27272A)],
        ).createShader(Rect.fromCircle(center: drumCenter, radius: shroudOuterR)),
    );
    canvas.drawPath(shroudPath, contour);
  }

  void _paintOutlet(
    Canvas canvas, {
    required Offset drumCenter,
    required double drumR,
    required double bottomY,
    required Paint contour,
  }) {
    final topY = drumCenter.dy + drumR - 4;
    final topHalfW = drumR * 0.34;
    final botHalfW = drumR * 0.44;

    final outletPath = Path()
      ..moveTo(drumCenter.dx - topHalfW, topY)
      ..lineTo(drumCenter.dx + topHalfW, topY)
      ..lineTo(drumCenter.dx + botHalfW, bottomY)
      ..lineTo(drumCenter.dx - botHalfW, bottomY)
      ..close();

    canvas.drawPath(
      outletPath,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.centerLeft,
          end: Alignment.centerRight,
          colors: [Color(0xFF27272A), Color(0xFF141418), Color(0xFF27272A)],
        ).createShader(outletPath.getBounds()),
    );
    canvas.drawPath(outletPath, contour);

    // Garis mulut saluran keluar bawah
    canvas.drawLine(
      Offset(drumCenter.dx - botHalfW - 3, bottomY),
      Offset(drumCenter.dx + botHalfW + 3, bottomY),
      contour,
    );
  }

  void _paintRotaryDrumAndVane(
    Canvas canvas, {
    required Offset drumCenter,
    required double drumR,
    required Paint contour,
  }) {
    final drumRect = Rect.fromCircle(center: drumCenter, radius: drumR);

    // Housing drum silinder
    canvas.drawCircle(drumCenter, drumR, Paint()..color = const Color(0xFF27272A));
    canvas.drawCircle(
      drumCenter,
      drumR - 4.0,
      Paint()..color = const Color(0xFF0E0E11),
    );

    if (transparent) {
      // Ruang dalam terlihat jelas
      final innerR = drumR - 5.2;

      // Indikator benih di kantong ruang atas/samping
      if (fillFraction > 0.03) {
        final pocketPaint = Paint()..color = const Color(0xFFB8976F);
        final seedAngle = rotationAngle + math.pi * 0.5;
        for (final offsetAngle in const [-0.18, 0.0, 0.18]) {
          final a = seedAngle + offsetAngle;
          final r = innerR * 0.62;
          canvas.drawCircle(
            Offset(
              drumCenter.dx + math.cos(a) * r,
              drumCenter.dy + math.sin(a) * r,
            ),
            2.3,
            pocketPaint,
          );
        }
      }

      // Bilah 2-Blade Hourglass Rotary Vane (berotasi sesuai rotationAngle)
      canvas.save();
      canvas.translate(drumCenter.dx, drumCenter.dy);
      canvas.rotate(rotationAngle);

      final tipR = innerR * 0.94;
      final tipHalfW = innerR * 0.40;
      final waistHalfW = innerR * 0.14;

      final vanePath = Path()
        // Sisi bilah atas
        ..moveTo(-waistHalfW, 0)
        ..cubicTo(
          -waistHalfW * 0.85,
          -tipR * 0.42,
          -tipHalfW,
          -tipR * 0.66,
          -tipHalfW * 0.92,
          -tipR * 0.88,
        )
        ..quadraticBezierTo(0, -tipR * 1.03, tipHalfW * 0.92, -tipR * 0.88)
        ..cubicTo(
          tipHalfW,
          -tipR * 0.66,
          waistHalfW * 0.85,
          -tipR * 0.42,
          waistHalfW,
          0,
        )
        // Sisi bilah bawah (simetris jam pasir)
        ..cubicTo(
          waistHalfW * 0.85,
          tipR * 0.42,
          tipHalfW,
          tipR * 0.66,
          tipHalfW * 0.92,
          tipR * 0.88,
        )
        ..quadraticBezierTo(0, tipR * 1.03, -tipHalfW * 0.92, tipR * 0.88)
        ..cubicTo(
          -tipHalfW,
          tipR * 0.66,
          -waistHalfW * 0.85,
          tipR * 0.42,
          -waistHalfW,
          0,
        )
        ..close();

      final bronzePaint = Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color(0xFFC8A986),
            Color(0xFF9C7E5E),
            Color(0xFF755D45),
            Color(0xFFB59472),
          ],
          stops: [0.0, 0.38, 0.72, 1.0],
        ).createShader(Rect.fromCircle(center: Offset.zero, radius: tipR));

      canvas.drawPath(vanePath, bronzePaint);
      canvas.drawPath(
        vanePath,
        Paint()
          ..color = const Color(0xFFE0C9AD).withValues(alpha: 0.78)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 0.95,
      );

      // Garis tengah bilah teknis
      canvas.drawLine(
        Offset(0, -tipR * 0.82),
        Offset(0, tipR * 0.82),
        Paint()
          ..color = const Color(0xFF3E3024).withValues(alpha: 0.65)
          ..strokeWidth = 0.8,
      );

      canvas.restore();

      // Lapisan kaca semi-transparan tipis + kilau garis teknis diagonal
      canvas.save();
      canvas.clipPath(Path()..addOval(Rect.fromCircle(center: drumCenter, radius: innerR)));
      canvas.drawCircle(
        drumCenter,
        innerR,
        Paint()..color = const Color(0xFF0A0A0D).withValues(alpha: 0.14),
      );
      canvas.drawLine(
        Offset(drumCenter.dx - innerR * 0.68, drumCenter.dy - innerR * 0.20),
        Offset(drumCenter.dx - innerR * 0.16, drumCenter.dy - innerR * 0.72),
        Paint()
          ..color = Colors.white.withValues(alpha: 0.12)
          ..strokeWidth = 1.6,
      );
      canvas.restore();
    } else {
      // Mode TERTUTUP: penutup logam gunmetal solid menutup drum depan
      final coverR = drumR - 2.0;
      canvas.drawCircle(
        drumCenter,
        coverR,
        Paint()
          ..shader = const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              Color(0xFF3B3B42),
              Color(0xFF2A2A30),
              Color(0xFF1F1F24),
            ],
          ).createShader(drumRect),
      );
      // Cincin jahitan penutup teknis
      canvas.drawCircle(
        drumCenter,
        coverR - 5.5,
        Paint()
          ..color = AppColors.textSecondary.withValues(alpha: 0.35)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 0.8,
      );
      // 4 baut pengunci penutup depan
      final boltR = coverR - 9.0;
      for (final a in const [
        math.pi * 0.25,
        math.pi * 0.75,
        math.pi * 1.25,
        math.pi * 1.75,
      ]) {
        final pos = Offset(
          drumCenter.dx + math.cos(a) * boltR,
          drumCenter.dy + math.sin(a) * boltR,
        );
        canvas.drawCircle(pos, 2.2, Paint()..color = const Color(0xFF141417));
        canvas.drawCircle(
          pos,
          2.2,
          Paint()
            ..color = AppColors.textSecondary.withValues(alpha: 0.55)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 0.7,
        );
      }
      // Garis penunjuk sudut poros di atas penutup (ikut berputar saat DROP)
      canvas.save();
      canvas.translate(drumCenter.dx, drumCenter.dy);
      canvas.rotate(rotationAngle);
      canvas.drawLine(
        Offset(0, -(drumR * 0.34)),
        Offset(0, drumR * 0.34),
        Paint()
          ..color = AppColors.textSecondary.withValues(alpha: 0.55)
          ..strokeWidth = 1.2,
      );
      canvas.restore();
    }

    // Ring kontur luar drum
    canvas.drawCircle(drumCenter, drumR, contour);

    // Poros servo tengah gelap dengan titik merah `#E52429`
    final hubR = drumR * 0.21;
    canvas.drawCircle(drumCenter, hubR, Paint()..color = const Color(0xFF16161A));
    canvas.drawCircle(
      drumCenter,
      hubR,
      Paint()
        ..color = AppColors.textSecondary.withValues(alpha: 0.75)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.0,
    );
    canvas.drawCircle(
      drumCenter,
      hubR * 0.42,
      Paint()..color = AppColors.accentRed,
    );

    // Busur panah indikator rotasi tipis di kiri bawah drum
    final rotArcR = drumR + 10.5;
    const rotStart = math.pi * 0.66;
    const rotSweep = math.pi * 0.24;
    canvas.drawArc(
      Rect.fromCircle(center: drumCenter, radius: rotArcR),
      rotStart,
      rotSweep,
      false,
      Paint()
        ..color = AppColors.accentRed.withValues(alpha: 0.80)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.1,
    );
    // Ujung panah kecil
    const tipAngle = rotStart + rotSweep;
    final tip = Offset(
      drumCenter.dx + math.cos(tipAngle) * rotArcR,
      drumCenter.dy + math.sin(tipAngle) * rotArcR,
    );
    canvas.drawCircle(tip, 1.8, Paint()..color = AppColors.accentRed);
  }

  void _paintFallingSeeds(
    Canvas canvas, {
    required Offset drumCenter,
    required double drumR,
    required double canvasHeight,
  }) {
    final startY = drumCenter.dy + drumR * 0.65;
    final travel = (canvasHeight - startY).clamp(24.0, 90.0);

    const offsetsX = [-5.0, 1.5, -2.0, 4.5];
    const delays = [0.0, 0.14, 0.28, 0.42];

    for (var i = 0; i < offsetsX.length; i++) {
      final localT = ((dropAnimProgress - delays[i]) / 0.58).clamp(0.0, 1.0);
      if (localT <= 0.0 || localT >= 1.0) continue;
      final eased = localT * localT; // gravitasi sederhana
      final alpha = (1.0 - localT).clamp(0.0, 1.0);
      final pos = Offset(
        drumCenter.dx + offsetsX[i],
        startY + travel * eased,
      );
      canvas.drawOval(
        Rect.fromCenter(center: pos, width: 4.6, height: 3.2),
        Paint()..color = const Color(0xFFD6B58E).withValues(alpha: alpha),
      );
    }
  }

  void _paintCallouts(
    Canvas canvas, {
    required Size size,
    required double cx,
    required double hopperTopY,
    required double hopperHalfW,
    required double flangeHalfW,
    required Offset drumCenter,
    required double drumR,
  }) {
    final w = size.width;
    final h = size.height;

    final leaderPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.60)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.8;

    final dotPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.85)
      ..style = PaintingStyle.fill;

    void callout({
      required String label,
      required Offset anchor,
      required Offset elbow,
      required Offset end,
      required bool alignRight,
      Color textColor = AppColors.textSecondary,
    }) {
      final path = Path()
        ..moveTo(anchor.dx, anchor.dy)
        ..lineTo(elbow.dx, elbow.dy)
        ..lineTo(end.dx, end.dy);
      canvas.drawPath(path, leaderPaint);
      canvas.drawCircle(anchor, 1.8, dotPaint);

      final tp = TextPainter(
        text: TextSpan(
          text: label,
          style: AppTextStyles.mono(
            color: textColor,
            size: 8.5,
            weight: FontWeight.w600,
            letterSpacing: 0.65,
            height: 1.0,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();

      final dx = alignRight ? end.dx - tp.width : end.dx;
      final dy = end.dy - tp.height - 3;
      tp.paint(canvas, Offset(dx.clamp(6.0, w - tp.width - 6.0), dy));
    }

    // 1. HOPPER (kanan atas)
    callout(
      label: 'HOPPER',
      anchor: Offset(cx + flangeHalfW - 4, hopperTopY + 5),
      elbow: Offset(cx + flangeHalfW + 12, hopperTopY + 5),
      end: Offset(w - 10, hopperTopY + 5),
      alignRight: true,
    );

    // 2. U-CHUTE (kiri tengah)
    final chuteAnchor = Offset(cx - hopperHalfW * 0.84, h * 0.45);
    callout(
      label: 'U-CHUTE',
      anchor: chuteAnchor,
      elbow: Offset(chuteAnchor.dx - 12, h * 0.42),
      end: Offset(10, h * 0.42),
      alignRight: false,
    );

    // 3. ROTARY VANE (kanan tengah)
    final vaneAnchor = Offset(drumCenter.dx + drumR * 0.72, drumCenter.dy - drumR * 0.15);
    callout(
      label: 'ROTARY VANE',
      anchor: vaneAnchor,
      elbow: Offset(drumCenter.dx + drumR + 18, drumCenter.dy - drumR * 0.30),
      end: Offset(w - 10, drumCenter.dy - drumR * 0.30),
      alignRight: true,
    );

    // 4. ↻ ROTASI (kiri bawah dekat drum)
    final rotAnchor = Offset(drumCenter.dx - drumR - 8, drumCenter.dy + drumR * 0.62);
    callout(
      label: '\u21BB ROTASI',
      anchor: rotAnchor,
      elbow: Offset(rotAnchor.dx - 10, h * 0.80),
      end: Offset(10, h * 0.80),
      alignRight: false,
      textColor: AppColors.textPrimary,
    );

    // 5. OUTLET (kanan bawah)
    final outletAnchor = Offset(drumCenter.dx + drumR * 0.42, h * 0.88);
    callout(
      label: 'OUTLET',
      anchor: outletAnchor,
      elbow: Offset(drumCenter.dx + drumR * 0.88, h * 0.88),
      end: Offset(w - 10, h * 0.88),
      alignRight: true,
    );
  }

  @override
  bool shouldRepaint(covariant RotaryChamberPainter oldDelegate) =>
      oldDelegate.transparent != transparent ||
      oldDelegate.rotationAngle != rotationAngle ||
      oldDelegate.dropAnimProgress != dropAnimProgress ||
      oldDelegate.fillFraction != fillFraction;
}
