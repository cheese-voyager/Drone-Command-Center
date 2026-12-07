import 'package:flutter/material.dart';

import '../../core/constants/app_colors.dart';
import '../../core/theme/app_theme.dart';

/// Kartu glass utama (Astra Versa).
class HudPanel extends StatelessWidget {
  const HudPanel({
    super.key,
    required this.child,
    this.title,
    this.meta,
    this.padding = const EdgeInsets.all(14),
    this.brackets = false,
    this.radius = 16,
  });

  final Widget child;
  final String? title;
  final String? meta;
  final EdgeInsets padding;
  final bool brackets;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(radius),
      side: BorderSide(color: c.border),
    );
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(radius),
        boxShadow: [
          BoxShadow(
              color: c.shadow, blurRadius: 18, offset: const Offset(0, 6)),
        ],
      ),
      child: Material(
        color: c.panel,
        shape: shape,
        clipBehavior: Clip.antiAlias,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (title != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 0),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(title!,
                          style: DccText.ui(c.textSecondary,
                              size: 12, weight: FontWeight.w600)),
                    ),
                    if (meta != null)
                      Text(meta!,
                          style: DccText.mono(c.textMuted,
                              size: 9, weight: FontWeight.w400)),
                  ],
                ),
              ),
            Padding(
              padding: title == null
                  ? padding
                  : EdgeInsets.fromLTRB(
                      padding.left, 10, padding.right, padding.bottom),
              child: child,
            ),
          ],
        ),
      ),
    );
  }
}

enum PillTone { ok, warn, danger, info, accent, neutral }

class StatusPill extends StatelessWidget {
  const StatusPill(this.text, {super.key, this.tone = PillTone.neutral});

  final String text;
  final PillTone tone;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final color = switch (tone) {
      PillTone.ok => c.ok,
      PillTone.warn => c.warn,
      PillTone.danger => c.danger,
      PillTone.info => c.info,
      PillTone.accent => c.accent,
      PillTone.neutral => c.textSecondary,
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: withA(color, 0.12),
        border: Border.all(color: withA(color, 0.28)),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
              width: 6,
              height: 6,
              decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
          const SizedBox(width: 6),
          Text(text,
              style: DccText.ui(color, size: 10, weight: FontWeight.w600)),
        ],
      ),
    );
  }
}
