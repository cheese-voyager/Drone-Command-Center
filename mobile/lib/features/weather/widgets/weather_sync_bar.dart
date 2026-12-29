import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Fixed Bottom Status & Sync Bar untuk halaman CUACA & METEO (`/weather`).
/// Kiri: titik status + `BMKG ITENAS • DIPERBARUI HH:MM WIB` (atau OFFLINE).
/// Kanan: tombol hairline kompak `↻ SYNC` dengan animasi rotasi saat memuat ulang.
class WeatherSyncBar extends StatefulWidget {
  const WeatherSyncBar({
    super.key,
    required this.online,
    required this.loading,
    required this.updatedLabel,
    required this.onSync,
  });

  final bool online;
  final bool loading;
  final String updatedLabel;
  final VoidCallback onSync;

  @override
  State<WeatherSyncBar> createState() => _WeatherSyncBarState();
}

class _WeatherSyncBarState extends State<WeatherSyncBar>
    with SingleTickerProviderStateMixin {
  late final AnimationController _spin;

  @override
  void initState() {
    super.initState();
    _spin = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );
    if (widget.loading) _spin.repeat();
  }

  @override
  void didUpdateWidget(covariant WeatherSyncBar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.loading && !_spin.isAnimating) {
      _spin.repeat();
    } else if (!widget.loading && _spin.isAnimating) {
      _spin.stop();
      _spin.reset();
    }
  }

  @override
  void dispose() {
    _spin.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final dotColor = widget.online ? AppColors.statusSafe : AppColors.statusWarning;

    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 4, 12, 12),
        child: Container(
          padding: const EdgeInsets.fromLTRB(14, 10, 10, 10),
          decoration: BoxDecoration(
            color: AppColors.cardSurfaceSolid,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.cardBorder, width: 1),
          ),
          child: Row(
            children: [
              Container(
                width: 6,
                height: 6,
                decoration: BoxDecoration(
                  color: dotColor,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  widget.updatedLabel,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.mono(
                    color: AppColors.textSecondary,
                    size: 9.5,
                    weight: FontWeight.w500,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Material(
                color: const Color(0xFF18181A),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                  side: const BorderSide(
                    color: AppColors.controlBorder,
                    width: 1,
                  ),
                ),
                child: InkWell(
                  onTap: widget.loading ? null : widget.onSync,
                  borderRadius: BorderRadius.circular(8),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 6,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        RotationTransition(
                          turns: _spin,
                          child: const Icon(
                            Icons.refresh_rounded,
                            size: 13,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(width: 5),
                        Text(
                          'SYNC',
                          style: AppTextStyles.mono(
                            color: AppColors.textPrimary,
                            size: 9.5,
                            weight: FontWeight.w700,
                            letterSpacing: 0.6,
                            height: 1.0,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
