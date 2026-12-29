import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/services/telemetry_history.dart';

/// Section borderless `RIWAYAT DAYA HISTORIS` dengan 3 toggle layer
/// (`BATERAI %`, `TEGANGAN V`, `ARUS A`) dan grafik multi-lapis interaktif
/// dengan garis vertikal crosshair putus-putus putih + tooltip ringkas.
class PowerHistoryChartSection extends StatefulWidget {
  const PowerHistoryChartSection({
    super.key,
    required this.samples,
    required this.cellCount,
  });

  final List<TelemetrySample> samples;
  final int cellCount;

  @override
  State<PowerHistoryChartSection> createState() =>
      _PowerHistoryChartSectionState();
}

class _PowerHistoryChartSectionState extends State<PowerHistoryChartSection> {
  bool _showBattery = true;
  bool _showVoltage = true;
  bool _showCurrent = true;
  int? _selectedIndex;

  List<TelemetrySample> _downsampled(List<TelemetrySample> raw) {
    if (raw.length <= 36) return raw;
    final out = <TelemetrySample>[];
    final step = (raw.length - 1) / 35.0;
    for (var i = 0; i < 36; i++) {
      out.add(raw[(i * step).round().clamp(0, raw.length - 1)]);
    }
    return out;
  }

  void _selectAt(double localX, double width, int count) {
    if (count <= 0 || width <= 0) return;
    final frac = (localX / width).clamp(0.0, 1.0);
    final idx = count == 1 ? 0 : (frac * (count - 1)).round().clamp(0, count - 1);
    if (_selectedIndex != idx) {
      setState(() => _selectedIndex = idx);
    }
  }

  @override
  Widget build(BuildContext context) {
    final series = _downsampled(widget.samples);
    final activeIdx = series.isEmpty
        ? null
        : (_selectedIndex != null
            ? _selectedIndex!.clamp(0, series.length - 1)
            : (series.length * 0.76).floor().clamp(0, series.length - 1));

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Header + 3 chip toggle layer kompak
        Row(
          children: [
            Expanded(
              flex: 4,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Text(
                  'RIWAYAT DAYA HISTORIS',
                  maxLines: 1,
                  style: AppTextStyles.sectionHeader(),
                ),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              flex: 6,
              child: Align(
                alignment: Alignment.centerRight,
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerRight,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      _LayerChip(
                        label: 'BATERAI %',
                        accent: AppColors.accentRed,
                        active: _showBattery,
                        onTap: () => setState(() => _showBattery = !_showBattery),
                      ),
                      const SizedBox(width: 5),
                      _LayerChip(
                        label: 'TEGANGAN V',
                        accent: AppColors.textPrimary,
                        active: _showVoltage,
                        onTap: () => setState(() => _showVoltage = !_showVoltage),
                      ),
                      const SizedBox(width: 5),
                      _LayerChip(
                        label: 'ARUS A',
                        accent: AppColors.statusWarning,
                        active: _showCurrent,
                        onTap: () => setState(() => _showCurrent = !_showCurrent),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // Area Grafik Interaktif atau Placeholder Kosong
        if (series.isEmpty)
          Container(
            height: 156,
            decoration: BoxDecoration(
              color: const Color(0xFF0C0C0D),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppColors.hairlineDivider, width: 1),
            ),
            alignment: Alignment.center,
            child: Text(
              'BELUM ADA DATA HISTORIS',
              style: AppTextStyles.mono(
                color: AppColors.textMuted,
                size: 10.5,
                weight: FontWeight.w600,
                letterSpacing: 0.9,
              ),
            ),
          )
        else
          Container(
            height: 168,
            decoration: BoxDecoration(
              color: const Color(0xFF0B0B0C),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppColors.hairlineDivider, width: 1),
            ),
            padding: const EdgeInsets.fromLTRB(10, 10, 10, 8),
            child: LayoutBuilder(
              builder: (context, constraints) {
                return GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTapDown: (d) => _selectAt(
                    d.localPosition.dx,
                    constraints.maxWidth,
                    series.length,
                  ),
                  onHorizontalDragStart: (d) => _selectAt(
                    d.localPosition.dx,
                    constraints.maxWidth,
                    series.length,
                  ),
                  onHorizontalDragUpdate: (d) => _selectAt(
                    d.localPosition.dx,
                    constraints.maxWidth,
                    series.length,
                  ),
                  child: RepaintBoundary(
                    child: CustomPaint(
                      painter: MultiLayerPowerChartPainter(
                        samples: series,
                        cellCount: widget.cellCount,
                        showBattery: _showBattery,
                        showVoltage: _showVoltage,
                        showCurrent: _showCurrent,
                        selectedIndex: activeIdx,
                      ),
                      child: const SizedBox.expand(),
                    ),
                  ),
                );
              },
            ),
          ),
      ],
    );
  }
}

class _LayerChip extends StatelessWidget {
  const _LayerChip({
    required this.label,
    required this.accent,
    required this.active,
    required this.onTap,
  });

  final String label;
  final Color accent;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final bg = active
        ? (accent == AppColors.accentRed
            ? AppColors.focalCardSurface
            : const Color(0xFF161618))
        : const Color(0xFF0E0E0F);
    final border = active
        ? accent.withValues(alpha: accent == AppColors.textPrimary ? 0.65 : 0.90)
        : AppColors.hairlineDivider;
    final fg = active ? accent : AppColors.textMuted;

    return Material(
      color: bg,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(6),
        side: BorderSide(color: border, width: 1),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(6),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
          child: Text(
            label,
            maxLines: 1,
            style: AppTextStyles.mono(
              color: fg,
              size: 8.6,
              weight: active ? FontWeight.w700 : FontWeight.w500,
              letterSpacing: 0.4,
              height: 1.0,
            ),
          ),
        ),
      ),
    );
  }
}

class MultiLayerPowerChartPainter extends CustomPainter {
  const MultiLayerPowerChartPainter({
    required this.samples,
    required this.cellCount,
    required this.showBattery,
    required this.showVoltage,
    required this.showCurrent,
    required this.selectedIndex,
  });

  final List<TelemetrySample> samples;
  final int cellCount;
  final bool showBattery;
  final bool showVoltage;
  final bool showCurrent;
  final int? selectedIndex;

  @override
  void paint(Canvas canvas, Size size) {
    if (samples.isEmpty) return;

    const topPad = 24.0;
    const bottomPad = 20.0;
    const sidePad = 4.0;

    final chart = Rect.fromLTRB(
      sidePad,
      topPad,
      math.max(sidePad + 10, size.width - sidePad),
      math.max(topPad + 10, size.height - bottomPad),
    );

    // 1. Grid tipis `#1F1F1F` (horizontal & vertikal)
    final gridPaint = Paint()
      ..color = AppColors.hairlineDivider
      ..strokeWidth = 0.9;

    const hRows = 4;
    for (var i = 0; i <= hRows; i++) {
      final y = chart.top + chart.height * (i / hRows);
      canvas.drawLine(Offset(chart.left, y), Offset(chart.right, y), gridPaint);
    }
    const vCols = 4;
    for (var i = 0; i <= vCols; i++) {
      final x = chart.left + chart.width * (i / vCols);
      canvas.drawLine(
        Offset(x, chart.top),
        Offset(x, chart.bottom),
        Paint()
          ..color = AppColors.hairlineDivider.withValues(alpha: 0.65)
          ..strokeWidth = 0.8,
      );
    }

    // 2. Sumbu waktu di bawah (`HH:MM`)
    const labelCount = 5;
    for (var i = 0; i < labelCount; i++) {
      final frac = i / (labelCount - 1);
      final idx = samples.length == 1
          ? 0
          : (frac * (samples.length - 1)).round().clamp(0, samples.length - 1);
      final dt = samples[idx].time;
      final label =
          '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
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
      final x = chart.left + chart.width * frac;
      final dx = (x - tp.width / 2).clamp(0.0, size.width - tp.width);
      tp.paint(canvas, Offset(dx, chart.bottom + 7));
    }

    // Normalisasi rentang tiap metrik agar ketiga kurva terbaca proporsional
    final minV = cellCount * 3.1;
    final maxV = cellCount * 4.3;
    final vSpan = math.max(1.0, maxV - minV);

    double maxCurrent = 40.0;
    for (final s in samples) {
      if (s.current != null && s.current! > maxCurrent) {
        maxCurrent = s.current! * 1.15;
      }
    }

    Offset ptAt(int i, double normY) {
      final fracX = samples.length == 1 ? 0.5 : i / (samples.length - 1);
      final x = chart.left + chart.width * fracX;
      final y = chart.bottom - normY.clamp(0.02, 0.98) * chart.height;
      return Offset(x, y);
    }

    final batPts = <Offset>[];
    final voltPts = <Offset>[];
    final curPts = <Offset>[];

    for (var i = 0; i < samples.length; i++) {
      final s = samples[i];
      final batNorm = ((s.batteryPercent ?? 0) / 100.0).clamp(0.0, 1.0);
      final voltNorm = s.voltage != null
          ? ((s.voltage! - minV) / vSpan).clamp(0.0, 1.0)
          : 0.5;
      final curNorm = ((s.current ?? 0) / maxCurrent).clamp(0.0, 1.0);
      batPts.add(ptAt(i, batNorm));
      voltPts.add(ptAt(i, voltNorm * 0.78 + 0.08));
      curPts.add(ptAt(i, curNorm * 0.42 + 0.05));
    }

    Path smoothPath(List<Offset> pts) {
      final path = Path()..moveTo(pts.first.dx, pts.first.dy);
      if (pts.length == 1) {
        path.lineTo(pts.first.dx + 1, pts.first.dy);
        return path;
      }
      for (var i = 0; i < pts.length - 1; i++) {
        final p0 = pts[i];
        final p1 = pts[i + 1];
        final midX = (p0.dx + p1.dx) / 2;
        path.cubicTo(midX, p0.dy, midX, p1.dy, p1.dx, p1.dy);
      }
      return path;
    }

    // 3. Kurva BATERAI % (merah `#E52429` + gradien area merah tipis di bawah)
    if (showBattery && batPts.isNotEmpty) {
      final p = smoothPath(batPts);
      final area = Path.from(p)
        ..lineTo(batPts.last.dx, chart.bottom)
        ..lineTo(batPts.first.dx, chart.bottom)
        ..close();
      canvas.drawPath(
        area,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              AppColors.accentRed.withValues(alpha: 0.22),
              AppColors.accentRed.withValues(alpha: 0.04),
              Colors.transparent,
            ],
            stops: const [0.0, 0.72, 1.0],
          ).createShader(chart),
      );
      canvas.drawPath(
        p,
        Paint()
          ..color = AppColors.accentRed
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.0
          ..strokeCap = StrokeCap.round,
      );
    }

    // 4. Kurva TEGANGAN V (putih `#F5F5F5`)
    if (showVoltage && voltPts.isNotEmpty) {
      canvas.drawPath(
        smoothPath(voltPts),
        Paint()
          ..color = AppColors.textPrimary.withValues(alpha: 0.88)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.6
          ..strokeCap = StrokeCap.round,
      );
    }

    // 5. Kurva ARUS A (amber `#F59E0B`)
    if (showCurrent && curPts.isNotEmpty) {
      canvas.drawPath(
        smoothPath(curPts),
        Paint()
          ..color = AppColors.statusWarning
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.6
          ..strokeCap = StrokeCap.round,
      );
    }

    // 6. Crosshair vertikal putus-putus putih + titik sorotan + tooltip ringkas
    if (selectedIndex != null &&
        selectedIndex! >= 0 &&
        selectedIndex! < samples.length) {
      final idx = selectedIndex!;
      final s = samples[idx];
      final x = batPts[idx].dx;

      // Garis crosshair putus-putus
      const dash = 3.5;
      const gap = 3.0;
      double y = chart.top;
      final dashPaint = Paint()
        ..color = Colors.white.withValues(alpha: 0.65)
        ..strokeWidth = 1.0;
      while (y < chart.bottom) {
        canvas.drawLine(
          Offset(x, y),
          Offset(x, math.min(y + dash, chart.bottom)),
          dashPaint,
        );
        y += dash + gap;
      }

      void drawNode(Offset pt, Color color) {
        canvas.drawCircle(pt, 3.6, Paint()..color = const Color(0xFF0B0B0C));
        canvas.drawCircle(
          pt,
          3.6,
          Paint()
            ..color = color
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.8,
        );
      }

      if (showBattery) drawNode(batPts[idx], AppColors.accentRed);
      if (showVoltage) drawNode(voltPts[idx], AppColors.textPrimary);
      if (showCurrent) drawNode(curPts[idx], AppColors.statusWarning);

      // Tooltip chip ringkas di bagian atas grafik
      final hh = s.time.hour.toString().padLeft(2, '0');
      final mm = s.time.minute.toString().padLeft(2, '0');
      final batStr =
          s.batteryPercent != null ? '${s.batteryPercent!.round()}%' : '--%';
      final vStr =
          s.voltage != null ? '${s.voltage!.toStringAsFixed(1)}V' : '--V';
      final aStr =
          s.current != null ? '${s.current!.toStringAsFixed(1)}A' : '--A';
      final tipText = '$hh:$mm \u2022 $batStr \u2022 $vStr \u2022 $aStr';

      final tp = TextPainter(
        text: TextSpan(
          text: tipText,
          style: AppTextStyles.mono(
            color: AppColors.textPrimary,
            size: 8.8,
            weight: FontWeight.w600,
            letterSpacing: 0.3,
            height: 1.0,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();

      final boxW = tp.width + 14;
      final boxH = tp.height + 8;
      final boxX = (x - boxW - 8) >= 2
          ? (x - boxW - 8)
          : (x + 8).clamp(2.0, size.width - boxW - 2.0);
      const boxY = 2.0;

      final rrect = RRect.fromRectAndRadius(
        Rect.fromLTWH(boxX, boxY, boxW, boxH),
        const Radius.circular(6),
      );
      canvas.drawRRect(rrect, Paint()..color = const Color(0xFF141416));
      canvas.drawRRect(
        rrect,
        Paint()
          ..color = AppColors.controlBorder
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.0,
      );
      tp.paint(canvas, Offset(boxX + 7, boxY + 4));
    }
  }

  @override
  bool shouldRepaint(covariant MultiLayerPowerChartPainter oldDelegate) =>
      oldDelegate.samples != samples ||
      oldDelegate.cellCount != cellCount ||
      oldDelegate.showBattery != showBattery ||
      oldDelegate.showVoltage != showVoltage ||
      oldDelegate.showCurrent != showCurrent ||
      oldDelegate.selectedIndex != selectedIndex;
}
