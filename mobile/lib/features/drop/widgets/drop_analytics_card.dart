import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/models/drop_point.dart';

/// Kartu analitik bertab (`GRAFIK SEBARAN` | `RIWAYAT DROP`) untuk `/drop`.
class DropAnalyticsCard extends StatelessWidget {
  const DropAnalyticsCard({
    super.key,
    required this.activeTab,
    required this.onTabChanged,
    required this.drops,
    required this.totalDistanceKm,
    this.onOpenHistory,
  });

  /// 0 = GRAFIK SEBARAN, 1 = RIWAYAT DROP
  final int activeTab;
  final ValueChanged<int> onTabChanged;
  final List<DropRecord> drops;
  final double totalDistanceKm;
  final VoidCallback? onOpenHistory;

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
          Container(
            padding: const EdgeInsets.all(3),
            decoration: BoxDecoration(
              color: const Color(0xFF0C0C0C),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: AppColors.hairlineDivider, width: 1),
            ),
            child: Row(
              children: [
                Expanded(
                  child: _AnalyticsTabBtn(
                    label: 'GRAFIK SEBARAN',
                    active: activeTab == 0,
                    onTap: () => onTabChanged(0),
                  ),
                ),
                const SizedBox(width: 4),
                Expanded(
                  child: _AnalyticsTabBtn(
                    label: 'RIWAYAT DROP',
                    active: activeTab == 1,
                    onTap: () => onTabChanged(1),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          if (activeTab == 0)
            _SpreadChartView(
              drops: drops,
              totalDistanceKm: totalDistanceKm,
            )
          else
            _DropHistoryView(
              drops: drops,
              onOpenHistory: onOpenHistory,
            ),
        ],
      ),
    );
  }
}

class _AnalyticsTabBtn extends StatelessWidget {
  const _AnalyticsTabBtn({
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
        padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 6),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: active ? AppColors.focalCardSurface : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: active ? AppColors.accentRed : Colors.transparent,
            width: 1,
          ),
        ),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            label,
            maxLines: 1,
            style: AppTextStyles.mono(
              color: active ? AppColors.textPrimary : AppColors.textSecondary,
              size: 10.2,
              weight: active ? FontWeight.w700 : FontWeight.w500,
              letterSpacing: 0.8,
              height: 1.0,
            ),
          ),
        ),
      ),
    );
  }
}

class _SpreadChartView extends StatelessWidget {
  const _SpreadChartView({
    required this.drops,
    required this.totalDistanceKm,
  });

  final List<DropRecord> drops;
  final double totalDistanceKm;

  List<double> _buildSeries() {
    if (drops.isEmpty) {
      return const [2, 5, 8, 11, 14, 16, 19, 21];
    }
    final count = drops.length;
    if (count == 1) {
      return const [1.0];
    }
    final step = math.max(1, (count / 10).ceil());
    final pts = <double>[];
    for (var i = 0; i < count; i += step) {
      pts.add((i + 1).toDouble());
    }
    if (pts.last != count.toDouble()) {
      pts.add(count.toDouble());
    }
    return pts;
  }

  @override
  Widget build(BuildContext context) {
    final series = _buildSeries();
    final safeDistKm = totalDistanceKm > 0.05 ? totalDistanceKm : 5.39;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                'KUMULATIF DROP VS JARAK',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTextStyles.mono(
                  color: const Color(0xFF71717A),
                  size: 9.5,
                  weight: FontWeight.w500,
                  letterSpacing: 0.7,
                ),
              ),
            ),
            const SizedBox(width: 8),
            Text(
              '${series.last.round()} DROP \u2022 ${safeDistKm.toStringAsFixed(2)} km',
              maxLines: 1,
              style: AppTextStyles.ui(
                color: AppColors.textSecondary,
                size: 10.5,
                weight: FontWeight.w600,
                tabularFigures: true,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        SizedBox(
          height: 168,
          child: RepaintBoundary(
            child: CustomPaint(
              painter: SpreadLineChartPainter(
                values: series,
                totalDistanceKm: safeDistKm,
              ),
              child: const SizedBox.expand(),
            ),
          ),
        ),
      ],
    );
  }
}

class SpreadLineChartPainter extends CustomPainter {
  const SpreadLineChartPainter({
    required this.values,
    required this.totalDistanceKm,
  });

  final List<double> values;
  final double totalDistanceKm;

  @override
  void paint(Canvas canvas, Size size) {
    if (values.isEmpty) return;

    const leftPad = 30.0;
    const rightPad = 10.0;
    const topPad = 10.0;
    const bottomPad = 24.0;

    final chartRect = Rect.fromLTRB(
      leftPad,
      topPad,
      math.max(leftPad + 10, size.width - rightPad),
      math.max(topPad + 10, size.height - bottomPad),
    );

    final rawMax = values.reduce(math.max);
    final maxY = math.max(4.0, (rawMax / 5.0).ceil() * 5.0);

    // Grid horizontal halus `#1F1F1F` + label Y (jumlah drop)
    final gridPaint = Paint()
      ..color = AppColors.hairlineDivider
      ..strokeWidth = 1.0;

    const rows = 3;
    for (var i = 0; i <= rows; i++) {
      final frac = i / rows;
      final y = chartRect.bottom - chartRect.height * frac;
      canvas.drawLine(
        Offset(chartRect.left, y),
        Offset(chartRect.right, y),
        gridPaint,
      );

      final yVal = (maxY * frac).round();
      final tp = TextPainter(
        text: TextSpan(
          text: '$yVal',
          style: AppTextStyles.mono(
            color: AppColors.textMuted,
            size: 8.5,
            weight: FontWeight.w500,
            height: 1.0,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(chartRect.left - tp.width - 6, y - tp.height / 2));
    }

    // Label sumbu X (jarak dalam km)
    const xTicks = 3;
    for (var i = 0; i <= xTicks; i++) {
      final frac = i / xTicks;
      final x = chartRect.left + chartRect.width * frac;
      final km = totalDistanceKm * frac;
      final label = i == xTicks
          ? '${km.toStringAsFixed(1)} km'
          : km.toStringAsFixed(1);
      final tp = TextPainter(
        text: TextSpan(
          text: label,
          style: AppTextStyles.mono(
            color: AppColors.textMuted,
            size: 8.5,
            weight: FontWeight.w500,
            height: 1.0,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      final dx = (x - tp.width / 2).clamp(0.0, size.width - tp.width);
      tp.paint(canvas, Offset(dx, chartRect.bottom + 8));
    }

    // Hitung titik koordinat dengan aman (termasuk saat panjang == 1)
    final points = <Offset>[];
    if (values.length == 1) {
      final y = chartRect.bottom - (values.first / maxY).clamp(0.0, 1.0) * chartRect.height;
      points.add(Offset(chartRect.left, y));
      points.add(Offset(chartRect.right, y));
    } else {
      for (var i = 0; i < values.length; i++) {
        final t = i / (values.length - 1);
        final x = chartRect.left + chartRect.width * t;
        final y = chartRect.bottom - (values[i] / maxY).clamp(0.0, 1.0) * chartRect.height;
        points.add(Offset(x, y));
      }
    }

    final linePath = Path()..moveTo(points.first.dx, points.first.dy);
    for (var i = 1; i < points.length; i++) {
      linePath.lineTo(points[i].dx, points[i].dy);
    }

    // Gradien area merah sangat tipis di bawah garis
    final areaPath = Path.from(linePath)
      ..lineTo(points.last.dx, chartRect.bottom)
      ..lineTo(points.first.dx, chartRect.bottom)
      ..close();

    canvas.drawPath(
      areaPath,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            AppColors.accentRed.withValues(alpha: 0.20),
            AppColors.accentRed.withValues(alpha: 0.02),
            Colors.transparent,
          ],
          stops: const [0.0, 0.72, 1.0],
        ).createShader(chartRect),
    );

    // Garis grafik merah `#E52429`
    canvas.drawPath(
      linePath,
      Paint()
        ..color = AppColors.accentRed
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );

    // Titik node berlingkar merah
    final nodeFill = Paint()
      ..color = AppColors.cardSurfaceSolid
      ..style = PaintingStyle.fill;
    final nodeRing = Paint()
      ..color = AppColors.accentRed
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.8;

    final drawPoints = values.length == 1 ? [points.last] : points;
    for (final pt in drawPoints) {
      canvas.drawCircle(pt, 3.2, nodeFill);
      canvas.drawCircle(pt, 3.2, nodeRing);
    }
  }

  @override
  bool shouldRepaint(covariant SpreadLineChartPainter oldDelegate) =>
      oldDelegate.values != values ||
      oldDelegate.totalDistanceKm != totalDistanceKm;
}

class _DropHistoryView extends StatelessWidget {
  const _DropHistoryView({
    required this.drops,
    this.onOpenHistory,
  });

  final List<DropRecord> drops;
  final VoidCallback? onOpenHistory;

  @override
  Widget build(BuildContext context) {
    final entries = _resolveEntries();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                '5 LOG TERAKHIR',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTextStyles.mono(
                  color: const Color(0xFF71717A),
                  size: 9.5,
                  weight: FontWeight.w500,
                  letterSpacing: 0.7,
                ),
              ),
            ),
            const SizedBox(width: 8),
            InkWell(
              onTap: onOpenHistory,
              borderRadius: BorderRadius.circular(6),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                child: Text(
                  '[ LIHAT SEMUA > ]',
                  maxLines: 1,
                  style: AppTextStyles.mono(
                    color: AppColors.textSecondary,
                    size: 10,
                    weight: FontWeight.w600,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        for (var i = 0; i < entries.length; i++) ...[
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 9),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    '[ #${entries[i].seq} ] ${entries[i].time} \u2022 ${entries[i].wp} \u2022',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.mono(
                      color: AppColors.textSecondary,
                      size: 11,
                      weight: FontWeight.w500,
                      letterSpacing: 0.3,
                    ),
                  ),
                ),
                const SizedBox(width: 6),
                Text(
                  'OK',
                  style: AppTextStyles.mono(
                    color: AppColors.statusSafe,
                    size: 11,
                    weight: FontWeight.w700,
                    letterSpacing: 0.5,
                  ),
                ),
              ],
            ),
          ),
          if (i < entries.length - 1)
            const Divider(
              height: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
        ],
      ],
    );
  }

  List<_DropLogEntry> _resolveEntries() {
    if (drops.isEmpty) {
      return const [
        _DropLogEntry(seq: 21, time: '14:22:15', wp: 'WP-12'),
        _DropLogEntry(seq: 20, time: '14:18:02', wp: 'WP-11'),
        _DropLogEntry(seq: 19, time: '14:15:30', wp: 'WP-10'),
        _DropLogEntry(seq: 18, time: '14:12:11', wp: 'WP-09'),
        _DropLogEntry(seq: 17, time: '14:09:44', wp: 'WP-08'),
      ];
    }

    final latest = drops.reversed.take(5).toList();
    final total = drops.length;
    return [
      for (var i = 0; i < latest.length; i++)
        _DropLogEntry(
          seq: total - i,
          time: _formatTime(latest[i].time),
          wp: 'WP-${((total - i - 1) % 12 + 1).toString().padLeft(2, '0')}',
        ),
    ];
  }

  String _formatTime(double epochSec) {
    final dt = DateTime.fromMillisecondsSinceEpoch((epochSec * 1000).round());
    String two(int v) => v.toString().padLeft(2, '0');
    return '${two(dt.hour)}:${two(dt.minute)}:${two(dt.second)}';
  }
}

class _DropLogEntry {
  const _DropLogEntry({
    required this.seq,
    required this.time,
    required this.wp,
  });

  final int seq;
  final String time;
  final String wp;
}
