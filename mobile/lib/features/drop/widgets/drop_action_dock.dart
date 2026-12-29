import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Fixed Bottom Action Dock (Zona Jempol) untuk halaman PENABURAN BENIH (`/drop`).
/// - Kiri (`Expanded(flex: 7)`): tombol focal `#1A0A0D` border `#4A181D` dengan
///   label tunggal rapi `▼ TAHAN 1.5s UNTUK DROP` dan animasi pengisian merah
///   `#E52429` dari kiri ke kanan selama 1.5 detik.
/// - Kanan (`Expanded(flex: 3)`): tombol flat matte merah `#E52429` `■ STOP`
///   tanpa outer glow.
class DropActionDock extends StatefulWidget {
  const DropActionDock({
    super.key,
    required this.dropBusy,
    required this.onDropConfirmed,
    required this.onStop,
  });

  final bool dropBusy;
  final VoidCallback onDropConfirmed;
  final VoidCallback onStop;

  @override
  State<DropActionDock> createState() => _DropActionDockState();
}

class _DropActionDockState extends State<DropActionDock>
    with SingleTickerProviderStateMixin {
  late final AnimationController _holdController;
  bool _triggered = false;

  @override
  void initState() {
    super.initState();
    _holdController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..addStatusListener((status) {
        if (status == AnimationStatus.completed && !_triggered) {
          _triggered = true;
          widget.onDropConfirmed();
          _holdController.reset();
        }
      });
  }

  @override
  void dispose() {
    _holdController.dispose();
    super.dispose();
  }

  void _startHold() {
    if (widget.dropBusy) return;
    _triggered = false;
    _holdController.forward(from: 0);
  }

  void _cancelHold() {
    if (_holdController.isAnimating) {
      _holdController.reset();
    }
  }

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
                // Kiri (flex: 7) — Long-press 1.5s Drop CH9
                Expanded(
                  flex: 7,
                  child: Listener(
                    behavior: HitTestBehavior.opaque,
                    onPointerDown: (_) => _startHold(),
                    onPointerUp: (_) => _cancelHold(),
                    onPointerCancel: (_) => _cancelHold(),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Container(
                        decoration: BoxDecoration(
                          color: AppColors.focalCardSurface,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: AppColors.focalCardBorder,
                            width: 1,
                          ),
                        ),
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            AnimatedBuilder(
                              animation: _holdController,
                              builder: (context, _) {
                                if (_holdController.value <= 0) {
                                  return const SizedBox.shrink();
                                }
                                return FractionallySizedBox(
                                  alignment: Alignment.centerLeft,
                                  widthFactor: _holdController.value.clamp(0.0, 1.0),
                                  child: ColoredBox(
                                    color: AppColors.accentRed.withValues(alpha: 0.62),
                                  ),
                                );
                              },
                            ),
                            Center(
                              child: Padding(
                                padding: const EdgeInsets.symmetric(horizontal: 12),
                                child: FittedBox(
                                  fit: BoxFit.scaleDown,
                                  child: Text(
                                    widget.dropBusy
                                        ? 'MENGIRIM DROP...'
                                        : '\u25BC TAHAN 1.5s UNTUK DROP',
                                    maxLines: 1,
                                    style: AppTextStyles.ui(
                                      color: AppColors.textPrimary,
                                      size: 12.5,
                                      weight: FontWeight.w700,
                                      letterSpacing: 0.6,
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
                // Kanan (flex: 3) — Flat matte red STOP tanpa outer glow
                Expanded(
                  flex: 3,
                  child: Material(
                    color: AppColors.accentRed,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: InkWell(
                      onTap: widget.onStop,
                      borderRadius: BorderRadius.circular(12),
                      child: Center(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 8),
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Text(
                              '\u25A0 STOP',
                              maxLines: 1,
                              style: AppTextStyles.ui(
                                color: Colors.white,
                                size: 12.5,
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
