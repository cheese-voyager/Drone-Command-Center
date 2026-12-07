import 'dart:ui';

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
  });

  final bool dark;
  final bool online;
  final bool dummy;
  final VoidCallback onToggleTheme;
  final VoidCallback onStop;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final statusColor = dummy ? c.info : (online ? c.ok : c.warn);
    final statusText = dummy ? 'DUMMY' : (online ? 'ONLINE' : 'OFFLINE');
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(20),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: c.panel,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: c.border),
              boxShadow: [BoxShadow(color: c.shadow, blurRadius: 20, offset: const Offset(0, 8))],
            ),
            child: Row(
              children: [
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
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text('Astra Versa', style: DccText.ui(c.text, size: 15, weight: FontWeight.w700)),
                      const SizedBox(height: 2),
                      Row(
                        children: [
                          Container(width: 6, height: 6, decoration: BoxDecoration(color: statusColor, shape: BoxShape.circle)),
                          const SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              'Ground Station · $statusText',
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
                    minimumSize: const Size(40, 40),
                  ),
                  icon: Icon(dark ? Icons.light_mode_rounded : Icons.dark_mode_rounded, size: 19, color: c.text),
                ),
                const SizedBox(width: 8),
                SizedBox(
                  height: 40,
                  child: FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: c.danger,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      minimumSize: const Size(0, 40),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    onPressed: onStop,
                    icon: const Icon(Icons.warning_amber_rounded, size: 16),
                    label: Text('STOP', style: DccText.ui(Colors.white, size: 12, weight: FontWeight.w700, letterSpacing: 0.4)),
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
