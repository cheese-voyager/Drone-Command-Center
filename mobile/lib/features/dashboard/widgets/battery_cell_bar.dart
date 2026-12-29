import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';

/// Bar segmen sel LiPo (mendukung 6S maupun 4S): balok tipis sejajar berjarak rapi
/// mewakili Cell 1..N dengan fill merah `#E52429` di atas track `#262626`.
class BatteryCellBar extends StatelessWidget {
  const BatteryCellBar({
    super.key,
    required this.percent,
    this.cellCount = 6,
    this.cellVoltagesV = const [],
    this.activeColor = AppColors.accentRed,
    this.height = 6,
    this.gap = 4,
  });

  final double percent;
  final int cellCount;
  final List<double> cellVoltagesV;
  final Color activeColor;
  final double height;
  final double gap;

  double _fillForCell(int index, int count) {
    final validCells = cellVoltagesV.where((v) => v > 2.5 && v < 4.5).toList();
    if (validCells.length >= count) {
      // Skala realistis LiPo per sel: 3.30V (0%) .. 4.20V (100%)
      return ((validCells[index] - 3.3) / 0.9).clamp(0.0, 1.0);
    }
    // Distribusikan persentase total (0..100%) merata ke setiap segmen sel
    final clamped = percent.clamp(0.0, 100.0);
    final segSpan = 100.0 / count;
    final segStart = index * segSpan;
    return ((clamped - segStart) / segSpan).clamp(0.0, 1.0);
  }

  @override
  Widget build(BuildContext context) {
    final count = cellCount.clamp(1, 8);
    return Row(
      children: [
        for (var i = 0; i < count; i++) ...[
          Expanded(
            child: SolidThinBar(
              fraction: _fillForCell(i, count),
              height: height,
              activeColor: activeColor,
              trackColor: AppColors.trackInactive,
              radius: 2,
            ),
          ),
          if (i < count - 1) SizedBox(width: gap),
        ],
      ],
    );
  }
}

/// Garis progres solid tipis tanpa pola over-dotted.
class SolidThinBar extends StatelessWidget {
  const SolidThinBar({
    super.key,
    required this.fraction,
    this.height = 4,
    this.activeColor = AppColors.accentRed,
    this.trackColor = AppColors.trackInactive,
    this.radius = 2,
  });

  final double fraction;
  final double height;
  final Color activeColor;
  final Color trackColor;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final clamped = fraction.clamp(0.0, 1.0).toDouble();
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: SizedBox(
        height: height,
        width: double.infinity,
        child: Stack(
          fit: StackFit.expand,
          children: [
            ColoredBox(color: trackColor),
            if (clamped > 0)
              FractionallySizedBox(
                alignment: Alignment.centerLeft,
                widthFactor: clamped,
                child: ColoredBox(color: activeColor),
              ),
          ],
        ),
      ),
    );
  }
}
