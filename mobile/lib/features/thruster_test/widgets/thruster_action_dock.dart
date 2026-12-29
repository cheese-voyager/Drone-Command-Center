import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Fixed Bottom Action Dock (Zona Jempol) untuk halaman TES THRUSTER (`/thruster`).
/// Tanpa teks footer kecil di bawah tombol.
/// - Kiri (`Expanded(flex: 6)`): tombol focal `#1A0A0D` border `#4A181D`,
///   `▶ JALANKAN TES THRUSTER` (berubah progress & label saat tes berlangsung).
/// - Kanan (`Expanded(flex: 4)`): tombol flat matte merah `#E52429` `■ STOP ALL`
///   tanpa outer drop shadow.
class ThrusterActionDock extends StatelessWidget {
  const ThrusterActionDock({
    super.key,
    required this.running,
    required this.progress,
    required this.onRun,
    required this.onStopAll,
  });

  final bool running;

  /// Progres animasi 0..1 saat tes sedang berlangsung.
  final double progress;
  final VoidCallback onRun;
  final VoidCallback onStopAll;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Color(0xFF0D0D0D),
        border: Border(
          top: BorderSide(color: AppColors.hairlineDivider, width: 1),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
          child: SizedBox(
            height: 50,
            child: Row(
              children: [
                // Kiri (flex: 6) — Jalankan Tes Thruster
                Expanded(
                  flex: 6,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Material(
                      color: AppColors.focalCardSurface,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                        side: BorderSide(
                          color: running
                              ? AppColors.accentRed
                              : AppColors.focalCardBorder,
                          width: 1,
                        ),
                      ),
                      child: InkWell(
                        onTap: running ? null : onRun,
                        borderRadius: BorderRadius.circular(12),
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            if (running && progress > 0)
                              FractionallySizedBox(
                                alignment: Alignment.centerLeft,
                                widthFactor: progress.clamp(0.0, 1.0),
                                child: ColoredBox(
                                  color: AppColors.accentRed.withValues(alpha: 0.45),
                                ),
                              ),
                            Center(
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                ),
                                child: FittedBox(
                                  fit: BoxFit.scaleDown,
                                  child: Text(
                                    running
                                        ? 'MENGUJI... ${(progress * 100).round()}%'
                                        : '\u25B6 JALANKAN TES THRUSTER',
                                    maxLines: 1,
                                    style: AppTextStyles.ui(
                                      color: AppColors.textPrimary,
                                      size: 12,
                                      weight: FontWeight.w700,
                                      letterSpacing: 0.5,
                                      tabularFigures: true,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                // Kanan (flex: 4) — Flat matte red STOP ALL tanpa neon shadow
                Expanded(
                  flex: 4,
                  child: Material(
                    color: AppColors.accentRed,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: InkWell(
                      onTap: onStopAll,
                      borderRadius: BorderRadius.circular(12),
                      child: Center(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 8),
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Text(
                              '\u25A0 STOP ALL',
                              maxLines: 1,
                              style: AppTextStyles.ui(
                                color: Colors.white,
                                size: 12,
                                weight: FontWeight.w700,
                                letterSpacing: 0.6,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
