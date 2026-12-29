import 'package:flutter/material.dart';

import '../../core/constants/app_colors.dart';
import '../../core/theme/app_theme.dart';

/// Header seragam Dotwave / Nothing OS untuk Overview, PETA, dan RIWAYAT PENERBANGAN.
/// Kiri: tombol hamburger `≡` + judul dot-matrix bersih + subtitle monospace.
/// Kanan: HANYA pill status hijau emerald `• Siap` (atau amber `• Offline`), tanpa ikon setting.
class DotwaveHeader extends StatelessWidget {
  const DotwaveHeader({
    super.key,
    required this.title,
    required this.subtitle,
    required this.ready,
    this.onMenu,
    this.floating = false,
    this.showBottomDivider = true,
    this.statusText,
    this.statusColor,
  });

  final String title;
  final String subtitle;
  final bool ready;
  final VoidCallback? onMenu;

  /// Mode floating untuk `/map`: latar gradien `#080808` → transparan + glow crimson
  /// halus di sudut kanan atas, tanpa `BackdropFilter` dan tanpa `BoxShadow`.
  final bool floating;
  final bool showBottomDivider;
  final String? statusText;
  final Color? statusColor;

  @override
  Widget build(BuildContext context) {
    final resolvedStatusColor =
        statusColor ?? (ready ? AppColors.statusSafe : AppColors.statusWarning);
    final resolvedStatusText = statusText ?? (ready ? 'Siap' : 'Offline');

    final row = Padding(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
      child: Row(
        children: [
          Tooltip(
            message: 'Menu',
            child: Material(
              color: AppColors.cardSurface,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(10),
                side: const BorderSide(color: AppColors.controlBorder, width: 1),
              ),
              child: InkWell(
                onTap: onMenu,
                borderRadius: BorderRadius.circular(10),
                child: const SizedBox(
                  width: 36,
                  height: 36,
                  child: Icon(
                    Icons.menu_rounded,
                    size: 18,
                    color: AppColors.textPrimary,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(
                    title,
                    maxLines: 1,
                    style: AppTextStyles.dotDisplay(
                      color: AppColors.textPrimary,
                      size: 19,
                      weight: 700,
                      letterSpacing: 1.3,
                      height: 1.0,
                    ),
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  subtitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.mono(
                    color: AppColors.textSecondary,
                    size: 9.2,
                    weight: FontWeight.w500,
                    letterSpacing: 0.7,
                    height: 1.0,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          Container(
            height: 32,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(
              color: AppColors.cardSurface,
              borderRadius: BorderRadius.circular(999),
              border: Border.all(color: AppColors.controlBorder, width: 1),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 6,
                  height: 6,
                  decoration: BoxDecoration(
                    color: resolvedStatusColor,
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 6),
                Text(
                  resolvedStatusText,
                  style: AppTextStyles.ui(
                    color: resolvedStatusColor,
                    size: 11.5,
                    weight: FontWeight.w600,
                    height: 1.0,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );

    if (floating) {
      return DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              AppColors.canvas.withValues(alpha: 0.96),
              AppColors.canvas.withValues(alpha: 0.72),
              Colors.transparent,
            ],
            stops: const [0.0, 0.68, 1.0],
          ),
        ),
        child: Stack(
          children: [
            const Positioned.fill(
              child: IgnorePointer(
                child: RepaintBoundary(
                  child: CustomPaint(painter: _FloatingHeaderGlowPainter()),
                ),
              ),
            ),
            SafeArea(bottom: false, child: row),
          ],
        ),
      );
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        row,
        if (showBottomDivider)
          const Divider(
            height: 1,
            thickness: 1,
            color: AppColors.hairlineDivider,
          ),
      ],
    );
  }
}

class _FloatingHeaderGlowPainter extends CustomPainter {
  const _FloatingHeaderGlowPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width * 0.90, size.height * 0.12);
    final radius = size.width * 0.65;
    final paint = Paint()
      ..shader = RadialGradient(
        colors: [
          AppColors.ambientGlow.withValues(alpha: 0.34),
          AppColors.ambientGlow.withValues(alpha: 0.10),
          Colors.transparent,
        ],
        stops: const [0.0, 0.5, 1.0],
      ).createShader(Rect.fromCircle(center: center, radius: radius));
    canvas.drawCircle(center, radius, paint);
  }

  @override
  bool shouldRepaint(covariant _FloatingHeaderGlowPainter oldDelegate) => false;
}
