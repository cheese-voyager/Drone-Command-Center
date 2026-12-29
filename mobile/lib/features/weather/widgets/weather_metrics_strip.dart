import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Strip Metrik Meteorologi (4 kolom borderless dipisah divider 1px `#1F1F1F`):
/// 1. `KELEMBAPAN` (atau `TEKANAN` jika tersedia)
/// 2. `HUJAN`
/// 3. `VISIBILITAS`
/// 4. `TURBULENSI`
class WeatherMetricsStrip extends StatelessWidget {
  const WeatherMetricsStrip({
    super.key,
    required this.hasData,
    this.pressureHpa,
    required this.humidityPct,
    required this.rainMmH,
    required this.rainProbPct,
    required this.visibilityKm,
    required this.cloudCoverPct,
    required this.shearMs,
  });

  final bool hasData;
  final double? pressureHpa;
  final double? humidityPct;
  final double? rainMmH;
  final int? rainProbPct;
  final double? visibilityKm;
  final double? cloudCoverPct;
  final double? shearMs;

  String _pressureSub(double p) {
    if (p < 1005) return 'RENDAH';
    if (p > 1020) return 'TINGGI';
    return 'NORMAL';
  }

  String _humiditySub(double? rh) {
    if (!hasData || rh == null) return '--';
    if (rh >= 80) return 'LEMBAP';
    if (rh <= 40) return 'KERING';
    return 'NORMAL';
  }

  @override
  Widget build(BuildContext context) {
    final usePressure = hasData && pressureHpa != null;
    final col1Label = usePressure ? 'TEKANAN' : 'KELEMBAPAN';
    final col1Val = usePressure
        ? '${pressureHpa!.round()} hPa'
        : (hasData && humidityPct != null ? '${humidityPct!.round()}%' : '--%');
    final col1Sub = usePressure
        ? _pressureSub(pressureHpa!)
        : _humiditySub(humidityPct);

    final rainVal = hasData && rainMmH != null
        ? '${rainMmH!.toStringAsFixed(1)} mm/h'
        : '-- mm/h';
    final rainSub = hasData && rainProbPct != null
        ? 'PROB $rainProbPct%'
        : 'PROB --%';

    final visVal = hasData && visibilityKm != null
        ? '${visibilityKm!.toStringAsFixed(1)} km'
        : '-- km';
    final visSub = hasData && cloudCoverPct != null
        ? 'AWAN ${cloudCoverPct!.round()}%'
        : 'AWAN --%';

    final String turbLabel;
    final Color turbColor;
    if (!hasData || shearMs == null) {
      turbLabel = '--';
      turbColor = AppColors.textMuted;
    } else if (shearMs! < 2.0) {
      turbLabel = 'RENDAH';
      turbColor = AppColors.statusSafe;
    } else if (shearMs! < 4.0) {
      turbLabel = 'SEDANG';
      turbColor = AppColors.statusWarning;
    } else {
      turbLabel = 'TINGGI';
      turbColor = AppColors.accentRed;
    }
    final turbSub = hasData && shearMs != null
        ? '${shearMs!.toStringAsFixed(1)} m/s'
        : '-- m/s';

    return Container(
      decoration: const BoxDecoration(
        border: Border(
          top: BorderSide(color: AppColors.hairlineDivider, width: 1),
          bottom: BorderSide(color: AppColors.hairlineDivider, width: 1),
        ),
      ),
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: IntrinsicHeight(
        child: Row(
          children: [
            Expanded(
              child: _MeteoCol(
                label: col1Label,
                value: col1Val,
                sub: col1Sub,
              ),
            ),
            const VerticalDivider(
              width: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
            Expanded(
              child: _MeteoCol(
                label: 'HUJAN',
                value: rainVal,
                sub: rainSub,
              ),
            ),
            const VerticalDivider(
              width: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
            Expanded(
              child: _MeteoCol(
                label: 'VISIBILITAS',
                value: visVal,
                sub: visSub,
              ),
            ),
            const VerticalDivider(
              width: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
            Expanded(
              child: _MeteoCol(
                label: 'TURBULENSI',
                value: turbLabel,
                sub: turbSub,
                valueColor: turbColor,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MeteoCol extends StatelessWidget {
  const _MeteoCol({
    required this.label,
    required this.value,
    required this.sub,
    this.valueColor = AppColors.textPrimary,
  });

  final String label;
  final String value;
  final String sub;
  final Color valueColor;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 5),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              maxLines: 1,
              style: AppTextStyles.mono(
                color: const Color(0xFF71717A),
                size: 8.4,
                weight: FontWeight.w500,
                letterSpacing: 0.6,
                height: 1.0,
              ),
            ),
          ),
          const SizedBox(height: 6),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              maxLines: 1,
              style: AppTextStyles.ui(
                color: valueColor,
                size: 12.5,
                weight: FontWeight.w600,
                height: 1.1,
                tabularFigures: true,
              ),
            ),
          ),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              sub,
              maxLines: 1,
              style: AppTextStyles.mono(
                color: const Color(0xFF71717A),
                size: 8.5,
                weight: FontWeight.w500,
                letterSpacing: 0.3,
                height: 1.0,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
