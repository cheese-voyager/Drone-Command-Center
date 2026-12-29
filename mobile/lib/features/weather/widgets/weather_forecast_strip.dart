import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/models/weather.dart';

/// Item ringkas prakiraan satu slot waktu BMKG ITENAS.
class WeatherSlotSummary {
  const WeatherSlotSummary({
    required this.slot,
    required this.riskColor,
    required this.windKmh,
  });

  final WeatherSlot slot;
  final Color riskColor;
  final double windKmh;
}

/// Section `PRAKIRAAN SLOT WAKTU • BMKG ITENAS` dengan kartu vertikal interaktif.
class WeatherForecastStrip extends StatelessWidget {
  const WeatherForecastStrip({
    super.key,
    required this.items,
    required this.selectedIndex,
    required this.loading,
    required this.onSelect,
  });

  final List<WeatherSlotSummary> items;
  final int selectedIndex;
  final bool loading;
  final ValueChanged<int> onSelect;

  IconData _iconFor(String? desc, String clock) {
    final d = (desc ?? '').toLowerCase();
    if (d.contains('petir') || d.contains('badai')) {
      return Icons.thunderstorm_outlined;
    }
    if (d.contains('hujan') || d.contains('gerimis')) {
      return Icons.grain_rounded;
    }
    if (d.contains('cerah') && !d.contains('berawan')) {
      final hour = int.tryParse(clock.split(':').first) ?? 12;
      return (hour >= 18 || hour < 6)
          ? Icons.nights_stay_outlined
          : Icons.wb_sunny_outlined;
    }
    if (d.contains('berawan')) {
      final hour = int.tryParse(clock.split(':').first) ?? 12;
      return (hour >= 18 || hour < 6)
          ? Icons.nights_stay_outlined
          : Icons.cloud_outlined;
    }
    return Icons.cloud_outlined;
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'PRAKIRAAN SLOT WAKTU \u2022 BMKG ITENAS',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: AppTextStyles.sectionHeader(),
        ),
        const SizedBox(height: 12),
        if (items.isEmpty)
          Container(
            padding: const EdgeInsets.symmetric(vertical: 22, horizontal: 14),
            decoration: BoxDecoration(
              color: AppColors.cardSurface,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppColors.hairlineDivider, width: 1),
            ),
            alignment: Alignment.center,
            child: Text(
              loading
                  ? 'MEMUAT PRAKIRAAN BMKG...'
                  : 'PRAKIRAAN BELUM TERSEDIA',
              style: AppTextStyles.mono(
                color: AppColors.textMuted,
                size: 10.2,
                weight: FontWeight.w600,
                letterSpacing: 0.8,
              ),
            ),
          )
        else if (items.length <= 4)
          Row(
            children: [
              for (var i = 0; i < items.length; i++) ...[
                Expanded(
                  child: _SlotCard(
                    item: items[i],
                    active: i == selectedIndex,
                    icon: _iconFor(items[i].slot.description, items[i].slot.clock),
                    onTap: () => onSelect(i),
                  ),
                ),
                if (i < items.length - 1) const SizedBox(width: 8),
              ],
            ],
          )
        else
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                for (var i = 0; i < items.length; i++) ...[
                  SizedBox(
                    width: 86,
                    child: _SlotCard(
                      item: items[i],
                      active: i == selectedIndex,
                      icon: _iconFor(items[i].slot.description, items[i].slot.clock),
                      onTap: () => onSelect(i),
                    ),
                  ),
                  if (i < items.length - 1) const SizedBox(width: 8),
                ],
              ],
            ),
          ),
      ],
    );
  }
}

class _SlotCard extends StatelessWidget {
  const _SlotCard({
    required this.item,
    required this.active,
    required this.icon,
    required this.onTap,
  });

  final WeatherSlotSummary item;
  final bool active;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final tempText = item.slot.temperature != null
        ? '${item.slot.temperature!.round()}\u00B0'
        : '--\u00B0';
    final windText = '${item.windKmh.round()} km/h';

    return Material(
      color: active ? AppColors.focalCardSurface : AppColors.cardSurface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(
          color: active ? AppColors.accentRed : AppColors.hairlineDivider,
          width: 1,
        ),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                item.slot.clock,
                maxLines: 1,
                style: AppTextStyles.mono(
                  color: active ? AppColors.textPrimary : AppColors.textSecondary,
                  size: 10,
                  weight: active ? FontWeight.w700 : FontWeight.w500,
                  letterSpacing: 0.4,
                  height: 1.0,
                ),
              ),
              const SizedBox(height: 10),
              Icon(
                icon,
                size: 22,
                color: active
                    ? AppColors.textPrimary
                    : AppColors.textSecondary.withValues(alpha: 0.85),
              ),
              const SizedBox(height: 10),
              FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  tempText,
                  maxLines: 1,
                  style: AppTextStyles.ui(
                    color: AppColors.textPrimary,
                    size: 18,
                    weight: FontWeight.w700,
                    height: 1.05,
                    tabularFigures: true,
                  ),
                ),
              ),
              const SizedBox(height: 3),
              FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  windText,
                  maxLines: 1,
                  style: AppTextStyles.ui(
                    color: AppColors.textSecondary,
                    size: 9.8,
                    weight: FontWeight.w500,
                    height: 1.1,
                    tabularFigures: true,
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Container(
                width: 7,
                height: 7,
                decoration: BoxDecoration(
                  color: item.riskColor,
                  shape: BoxShape.circle,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
