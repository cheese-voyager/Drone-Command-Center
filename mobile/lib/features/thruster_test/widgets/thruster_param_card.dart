import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Kartu `PARAMETER & TARGET PENGUJIAN` untuk halaman TES THRUSTER (`/thruster`).
class ThrusterParamCard extends StatelessWidget {
  const ThrusterParamCard({
    super.key,
    required this.target,
    required this.thrust,
    required this.durationS,
    required this.onTarget,
    required this.onThrust,
    required this.onDuration,
  });

  final String target;
  final double thrust;
  final double durationS;
  final ValueChanged<String> onTarget;
  final ValueChanged<double> onThrust;
  final ValueChanged<double> onDuration;

  static const _targets = <(String, String)>[
    ('all_motors', 'SEMUA MOTOR'),
    ('motor_1', 'M1'),
    ('motor_2', 'M2'),
    ('motor_3', 'M3'),
    ('motor_4', 'M4'),
    ('seeder', 'SEEDER (CH9)'),
  ];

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
                  'PARAMETER & TARGET PENGUJIAN',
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
            ],
          ),
          const SizedBox(height: 12),

          // Target Selector
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final item in _targets)
                _TargetPill(
                  label: item.$2,
                  active: target == item.$1,
                  onTap: () => onTarget(item.$1),
                ),
            ],
          ),
          const SizedBox(height: 16),

          // Daya Dorong / Thrust
          Row(
            children: [
              Text(
                'DAYA DORONG / THRUST:',
                style: AppTextStyles.mono(
                  color: const Color(0xFF71717A),
                  size: 10,
                  weight: FontWeight.w600,
                  letterSpacing: 0.6,
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '${thrust.round()}%',
                style: AppTextStyles.ui(
                  color: AppColors.textPrimary,
                  size: 14,
                  weight: FontWeight.w700,
                  tabularFigures: true,
                ),
              ),
            ],
          ),
          const SizedBox(height: 2),
          SliderTheme(
            data: SliderTheme.of(context).copyWith(
              activeTrackColor: AppColors.accentRed,
              inactiveTrackColor: AppColors.trackInactive,
              thumbColor: AppColors.textPrimary,
              overlayColor: AppColors.accentRed.withValues(alpha: 0.16),
              trackHeight: 4,
              thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 7),
              overlayShape: const RoundSliderOverlayShape(overlayRadius: 15),
              tickMarkShape: SliderTickMarkShape.noTickMark,
            ),
            child: Slider(
              value: thrust.clamp(0, 100),
              min: 0,
              max: 100,
              divisions: 20,
              onChanged: onThrust,
            ),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              for (final preset in const [10.0, 20.0, 30.0, 50.0]) ...[
                _PresetChip(
                  label: '${preset.round()}%',
                  active: thrust.round() == preset.round(),
                  onTap: () => onThrust(preset),
                ),
                if (preset != 50.0) const SizedBox(width: 6),
              ],
            ],
          ),
          const SizedBox(height: 14),
          const Divider(
            height: 1,
            thickness: 1,
            color: AppColors.hairlineDivider,
          ),
          const SizedBox(height: 14),

          // Durasi Pengujian
          Row(
            children: [
              Text(
                'DURASI PENGUJIAN:',
                style: AppTextStyles.mono(
                  color: const Color(0xFF71717A),
                  size: 10,
                  weight: FontWeight.w600,
                  letterSpacing: 0.6,
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '${durationS.toStringAsFixed(1)}s',
                style: AppTextStyles.ui(
                  color: AppColors.textPrimary,
                  size: 14,
                  weight: FontWeight.w700,
                  tabularFigures: true,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              // Stepper kiri: -  2.0s  +
              _StepSquareBtn(
                icon: Icons.remove,
                tooltip: 'Kurangi durasi',
                onTap: () => onDuration((durationS - 0.5).clamp(0.5, 30.0)),
              ),
              SizedBox(
                width: 48,
                child: Text(
                  '${durationS.toStringAsFixed(1)}s',
                  textAlign: TextAlign.center,
                  style: AppTextStyles.ui(
                    color: AppColors.textPrimary,
                    size: 12.5,
                    weight: FontWeight.w700,
                    tabularFigures: true,
                  ),
                ),
              ),
              _StepSquareBtn(
                icon: Icons.add,
                tooltip: 'Tambah durasi',
                onTap: () => onDuration((durationS + 0.5).clamp(0.5, 30.0)),
              ),
              const SizedBox(width: 10),
              // 4 preset kanan: 1s, 2s, 5s, 10s
              Expanded(
                child: Align(
                  alignment: Alignment.centerRight,
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        for (final sec in const [1.0, 2.0, 5.0, 10.0]) ...[
                          _PresetChip(
                            label: '${sec.round()}s',
                            active: (durationS - sec).abs() < 0.05,
                            onTap: () => onDuration(sec),
                          ),
                          if (sec != 10.0) const SizedBox(width: 6),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _TargetPill extends StatelessWidget {
  const _TargetPill({
    required this.label,
    required this.active,
    required this.onTap,
  });

  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: active ? AppColors.focalCardSurface : const Color(0xFF0E0E0F),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(9),
        side: BorderSide(
          color: active ? AppColors.accentRed : AppColors.controlBorder,
          width: 1,
        ),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(9),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
          child: Text(
            label,
            style: AppTextStyles.mono(
              color: active ? AppColors.textPrimary : AppColors.textSecondary,
              size: 10,
              weight: active ? FontWeight.w700 : FontWeight.w500,
              letterSpacing: 0.6,
              height: 1.0,
            ),
          ),
        ),
      ),
    );
  }
}

class _PresetChip extends StatelessWidget {
  const _PresetChip({
    required this.label,
    required this.active,
    required this.onTap,
  });

  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: active ? AppColors.focalCardSurface : const Color(0xFF0E0E0F),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(7),
        side: BorderSide(
          color: active ? AppColors.accentRed : AppColors.controlBorder,
          width: 1,
        ),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(7),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
          child: Text(
            label,
            style: AppTextStyles.mono(
              color: active ? AppColors.textPrimary : AppColors.textSecondary,
              size: 9.8,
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

class _StepSquareBtn extends StatelessWidget {
  const _StepSquareBtn({
    required this.icon,
    required this.tooltip,
    required this.onTap,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: Material(
        color: const Color(0xFF0E0E0F),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: AppColors.controlBorder, width: 1),
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(8),
          child: SizedBox(
            width: 30,
            height: 30,
            child: Icon(icon, size: 15, color: AppColors.textPrimary),
          ),
        ),
      ),
    );
  }
}
