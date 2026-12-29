import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart' hide Path;

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Grafik aktivitas 7 hari (`S, S, R, K, J, S, M`) dengan batang vertikal tipis
/// solid `4px`: merah `#E52429` untuk hari puncak/aktif, `#2A2A2A` untuk hari lain.
class WeeklyActivityChart extends StatelessWidget {
  const WeeklyActivityChart({
    super.key,
    required this.counts,
    this.height = 58,
  });

  final List<int> counts;
  final double height;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: height,
      width: double.infinity,
      child: RepaintBoundary(
        child: CustomPaint(
          painter: WeeklyActivityBarPainter(counts: counts),
        ),
      ),
    );
  }
}

class WeeklyActivityBarPainter extends CustomPainter {
  const WeeklyActivityBarPainter({required this.counts});

  final List<int> counts;

  static const _labels = <String>['S', 'S', 'R', 'K', 'J', 'S', 'M'];

  @override
  void paint(Canvas canvas, Size size) {
    final values = List<int>.generate(
      7,
      (i) => i < counts.length ? counts[i] : 0,
    );
    final maxVal = values.fold<int>(1, math.max);
    final peakVal = values.reduce(math.max);

    const labelHeight = 14.0;
    const barAreaTop = 4.0;
    final barAreaBottom = size.height - labelHeight - 4.0;
    final barMaxH = math.max(8.0, barAreaBottom - barAreaTop);

    // Subtle baseline
    canvas.drawLine(
      Offset(0, barAreaBottom),
      Offset(size.width, barAreaBottom),
      Paint()
        ..color = AppColors.hairlineDivider
        ..strokeWidth = 1,
    );

    final colWidth = size.width / 7;
    const barWidth = 4.0;

    for (var i = 0; i < 7; i++) {
      final cx = colWidth * i + colWidth / 2;
      final frac = (values[i] / maxVal).clamp(0.12, 1.0);
      final barH = barMaxH * frac;
      final isHighlight = values[i] >= peakVal && peakVal > 0;

      // Inactive background track bar
      final trackRect = RRect.fromRectAndRadius(
        Rect.fromLTWH(cx - barWidth / 2, barAreaTop, barWidth, barMaxH),
        const Radius.circular(2),
      );
      canvas.drawRRect(
        trackRect,
        Paint()..color = const Color(0xFF1A1A1A),
      );

      // Active solid vertical bar (4px)
      final barRect = RRect.fromRectAndRadius(
        Rect.fromLTWH(
          cx - barWidth / 2,
          barAreaBottom - barH,
          barWidth,
          barH,
        ),
        const Radius.circular(2),
      );
      canvas.drawRRect(
        barRect,
        Paint()
          ..color = isHighlight ? AppColors.accentRed : const Color(0xFF2A2A2A),
      );

      // Day label
      final tp = TextPainter(
        text: TextSpan(
          text: _labels[i],
          style: AppTextStyles.mono(
            color: isHighlight ? AppColors.textPrimary : const Color(0xFF71717A),
            size: 9,
            weight: isHighlight ? FontWeight.w700 : FontWeight.w500,
            letterSpacing: 0,
            height: 1.0,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(cx - tp.width / 2, size.height - tp.height));
    }
  }

  @override
  bool shouldRepaint(covariant WeeklyActivityBarPainter oldDelegate) =>
      oldDelegate.counts != counts;
}

/// Thumbnail rute vektor pure `CustomPainter` (`64×64px` atau ukuran kustom):
/// menggambar lintasan putus-putus merah `#E52429` + titik drop dari koordinat misi.
class MiniRoutePreview extends StatelessWidget {
  const MiniRoutePreview({
    super.key,
    required this.routePoints,
    required this.dropPoints,
    this.size = 64,
    this.radius = 10,
  });

  final List<LatLng> routePoints;
  final List<LatLng> dropPoints;
  final double size;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: const Color(0xFF0B0B0B),
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      clipBehavior: Clip.antiAlias,
      child: RepaintBoundary(
        child: CustomPaint(
          painter: MiniRoutePreviewPainter(
            routePoints: routePoints,
            dropPoints: dropPoints,
          ),
        ),
      ),
    );
  }
}

class MiniRoutePreviewPainter extends CustomPainter {
  const MiniRoutePreviewPainter({
    required this.routePoints,
    required this.dropPoints,
  });

  final List<LatLng> routePoints;
  final List<LatLng> dropPoints;

  @override
  void paint(Canvas canvas, Size size) {
    // Faint tactical crosshair grid
    final gridPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.04)
      ..strokeWidth = 0.8;
    canvas.drawLine(
      Offset(size.width / 2, 0),
      Offset(size.width / 2, size.height),
      gridPaint,
    );
    canvas.drawLine(
      Offset(0, size.height / 2),
      Offset(size.width, size.height / 2),
      gridPaint,
    );

    final all = <LatLng>[...routePoints, ...dropPoints];
    if (all.isEmpty) return;

    var minLat = all.first.latitude;
    var maxLat = all.first.latitude;
    var minLon = all.first.longitude;
    var maxLon = all.first.longitude;
    for (final p in all) {
      if (p.latitude < minLat) minLat = p.latitude;
      if (p.latitude > maxLat) maxLat = p.latitude;
      if (p.longitude < minLon) minLon = p.longitude;
      if (p.longitude > maxLon) maxLon = p.longitude;
    }

    final pad = size.width * 0.16;
    final drawW = size.width - pad * 2;
    final drawH = size.height - pad * 2;
    final latSpan = math.max(1e-5, maxLat - minLat);
    final lonSpan = math.max(1e-5, maxLon - minLon);

    Offset toCanvas(LatLng p) {
      final nx = (p.longitude - minLon) / lonSpan;
      final ny = 1.0 - (p.latitude - minLat) / latSpan;
      return Offset(pad + nx * drawW, pad + ny * drawH);
    }

    // Dashed red route path
    if (routePoints.length >= 2) {
      final pathPaint = Paint()
        ..color = AppColors.accentRed
        ..strokeWidth = 1.5
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round;

      for (var i = 0; i < routePoints.length - 1; i++) {
        _drawDashedSegment(
          canvas,
          toCanvas(routePoints[i]),
          toCanvas(routePoints[i + 1]),
          pathPaint,
          dash: 3.5,
          gap: 2.5,
        );
      }

      // Start & end tiny white markers
      canvas.drawCircle(
        toCanvas(routePoints.first),
        2.0,
        Paint()..color = AppColors.textPrimary,
      );
      canvas.drawCircle(
        toCanvas(routePoints.last),
        2.2,
        Paint()..color = AppColors.textPrimary,
      );
    }

    // Drop dots
    for (final d in dropPoints) {
      final pt = toCanvas(d);
      canvas.drawCircle(
        pt,
        3.2,
        Paint()..color = AppColors.accentRed.withValues(alpha: 0.28),
      );
      canvas.drawCircle(
        pt,
        1.8,
        Paint()..color = AppColors.accentRed,
      );
    }
  }

  void _drawDashedSegment(
    Canvas canvas,
    Offset a,
    Offset b,
    Paint paint, {
    required double dash,
    required double gap,
  }) {
    final dx = b.dx - a.dx;
    final dy = b.dy - a.dy;
    final dist = math.sqrt(dx * dx + dy * dy);
    if (dist <= 0.1) return;
    final ux = dx / dist;
    final uy = dy / dist;
    var walked = 0.0;
    while (walked < dist) {
      final segEnd = math.min(walked + dash, dist);
      canvas.drawLine(
        Offset(a.dx + ux * walked, a.dy + uy * walked),
        Offset(a.dx + ux * segEnd, a.dy + uy * segEnd),
        paint,
      );
      walked += dash + gap;
    }
  }

  @override
  bool shouldRepaint(covariant MiniRoutePreviewPainter oldDelegate) =>
      oldDelegate.routePoints != routePoints ||
      oldDelegate.dropPoints != dropPoints;
}
