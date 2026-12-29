import 'package:flutter/material.dart';

import '../../core/constants/app_colors.dart';
import '../../core/theme/app_theme.dart';

class AppTopBar extends StatelessWidget {
  const AppTopBar({
    super.key,
    required this.dark,
    required this.online,
    required this.dummy,
    required this.onToggleTheme,
    required this.onStop,
    this.onOpenMenu,
  });

  final bool dark;
  final bool online;
  final bool dummy;
  final VoidCallback onToggleTheme;
  final VoidCallback onStop;
  final VoidCallback? onOpenMenu;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final statusColor = dummy ? c.info : (online ? c.ok : c.warn);
    final statusText = dummy ? 'DUMMY' : (online ? 'ONLINE' : 'OFFLINE');
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: c.panel,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: c.border),
        ),
        child: Row(
          children: [
            if (onOpenMenu != null) ...[
              IconButton(
                tooltip: 'Menu',
                onPressed: onOpenMenu,
                style: IconButton.styleFrom(
                  backgroundColor: c.inset,
                  side: BorderSide(color: c.border),
                  minimumSize: const Size(38, 38),
                ),
                icon: Icon(Icons.menu_rounded, size: 18, color: c.text),
              ),
              const SizedBox(width: 10),
            ] else ...[
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: withA(c.accent, 0.12),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: withA(c.accent, 0.28)),
                ),
                child: Icon(Icons.sensors_rounded, color: c.accent, size: 20),
              ),
              const SizedBox(width: 10),
            ],
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'ASTRA VERSA',
                    style: AppTextStyles.dotDisplay(
                      color: c.text,
                      size: 14,
                      weight: 700,
                      letterSpacing: 0.9,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      Container(
                        width: 6,
                        height: 6,
                        decoration: BoxDecoration(
                          color: statusColor,
                          shape: BoxShape.circle,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Flexible(
                        child: Text(
                          'Command Center \u2022 $statusText',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: DccText.mono(c.textSecondary, size: 9),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            IconButton(
              tooltip: dark ? 'Beralih ke tema terang' : 'Beralih ke tema gelap',
              onPressed: onToggleTheme,
              style: IconButton.styleFrom(
                backgroundColor: c.inset,
                side: BorderSide(color: c.border),
                minimumSize: const Size(38, 38),
              ),
              icon: Icon(
                dark ? Icons.light_mode_rounded : Icons.dark_mode_rounded,
                size: 18,
                color: c.text,
              ),
            ),
            const SizedBox(width: 8),
            SizedBox(
              height: 38,
              child: FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: c.danger,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  minimumSize: const Size(0, 38),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                onPressed: onStop,
                icon: const Icon(Icons.warning_amber_rounded, size: 15),
                label: Text(
                  'STOP',
                  style: DccText.ui(
                    Colors.white,
                    size: 11.5,
                    weight: FontWeight.w700,
                    letterSpacing: 0.4,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
