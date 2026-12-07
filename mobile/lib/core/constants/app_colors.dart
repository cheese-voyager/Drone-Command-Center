import 'package:flutter/material.dart';

/// Warna dengan alpha 0..1 (kompatibel di semua versi Flutter).
Color withA(Color c, double opacity) => c.withAlpha((opacity.clamp(0.0, 1.0) * 255).round());

/// Token warna Astra Versa (2 mode: Morning light / Night dark).
@immutable
class DccColors extends ThemeExtension<DccColors> {
  const DccColors({
    required this.bg,
    required this.panel,
    required this.raised,
    required this.inset,
    required this.border,
    required this.borderStrong,
    required this.text,
    required this.textSecondary,
    required this.textMuted,
    required this.accent,
    required this.accentInk,
    required this.ok,
    required this.warn,
    required this.danger,
    required this.info,
    required this.action,
    required this.neutral,
    required this.shadow,
  });

  final Color bg;
  final Color panel;
  final Color raised;
  final Color inset;
  final Color border;
  final Color borderStrong;
  final Color text;
  final Color textSecondary;
  final Color textMuted;
  final Color accent;
  final Color accentInk;
  final Color ok;
  final Color warn;
  final Color danger;
  final Color info;
  final Color action;
  final Color neutral;
  final Color shadow;

  // Night / dark
  static const dark = DccColors(
    bg: Color(0xFF141B22),
    panel: Color(0xD1182028), // rgba(24,32,40,0.82)
    raised: Color(0xEB1E2832), // rgba(30,40,50,0.92)
    inset: Color(0xFF111920),
    border: Color(0x14FFFFFF), // rgba(255,255,255,0.08)
    borderStrong: Color(0x2EFFFFFF),
    text: Color(0xFFF1F5F9),
    textSecondary: Color(0xFF94A3B8),
    textMuted: Color(0xFF7F8FA1),
    accent: Color(0xFF2E8B57),
    accentInk: Color(0xFFF4FBF7),
    ok: Color(0xFF2E8B57),
    warn: Color(0xFFF59E0B),
    danger: Color(0xFFEF4444),
    info: Color(0xFF3D8FA3),
    action: Color(0xFFE86A33),
    neutral: Color(0xFF389894),
    shadow: Color(0x52000000),
  );

  // Morning / light
  static const light = DccColors(
    bg: Color(0xFFDCE2DC),
    panel: Color(0xC7FFFFFF), // rgba(255,255,255,0.78)
    raised: Color(0xE0FFFFFF), // rgba(255,255,255,0.88)
    inset: Color(0xBFF0F4F1),
    border: Color(0x141E292B), // rgba(30,41,43,0.08)
    borderStrong: Color(0x2A1E292B),
    text: Color(0xFF1E292B),
    textSecondary: Color(0xFF526063),
    textMuted: Color(0xFF6A7678),
    accent: Color(0xFF2E8B57),
    accentInk: Color(0xFFF4FBF7),
    ok: Color(0xFF2E8B57),
    warn: Color(0xFFF59E0B),
    danger: Color(0xFFEF4444),
    info: Color(0xFF2F7F90),
    action: Color(0xFFE86A33),
    neutral: Color(0xFF389894),
    shadow: Color(0x0F0F171A),
  );

  @override
  DccColors copyWith({Color? bg, Color? panel, Color? raised, Color? inset, Color? border, Color? borderStrong, Color? text, Color? textSecondary, Color? textMuted, Color? accent, Color? accentInk, Color? ok, Color? warn, Color? danger, Color? info, Color? action, Color? neutral, Color? shadow}) {
    return DccColors(
      bg: bg ?? this.bg,
      panel: panel ?? this.panel,
      raised: raised ?? this.raised,
      inset: inset ?? this.inset,
      border: border ?? this.border,
      borderStrong: borderStrong ?? this.borderStrong,
      text: text ?? this.text,
      textSecondary: textSecondary ?? this.textSecondary,
      textMuted: textMuted ?? this.textMuted,
      accent: accent ?? this.accent,
      accentInk: accentInk ?? this.accentInk,
      ok: ok ?? this.ok,
      warn: warn ?? this.warn,
      danger: danger ?? this.danger,
      info: info ?? this.info,
      action: action ?? this.action,
      neutral: neutral ?? this.neutral,
      shadow: shadow ?? this.shadow,
    );
  }

  @override
  DccColors lerp(ThemeExtension<DccColors>? other, double t) {
    if (other is! DccColors) return this;
    Color l(Color a, Color b) => Color.lerp(a, b, t)!;
    return DccColors(
      bg: l(bg, other.bg),
      panel: l(panel, other.panel),
      raised: l(raised, other.raised),
      inset: l(inset, other.inset),
      border: l(border, other.border),
      borderStrong: l(borderStrong, other.borderStrong),
      text: l(text, other.text),
      textSecondary: l(textSecondary, other.textSecondary),
      textMuted: l(textMuted, other.textMuted),
      accent: l(accent, other.accent),
      accentInk: l(accentInk, other.accentInk),
      ok: l(ok, other.ok),
      warn: l(warn, other.warn),
      danger: l(danger, other.danger),
      info: l(info, other.info),
      action: l(action, other.action),
      neutral: l(neutral, other.neutral),
      shadow: l(shadow, other.shadow),
    );
  }
}

extension DccContext on BuildContext {
  DccColors get dcc {
    final ext = Theme.of(this).extension<DccColors>();
    if (ext != null) return ext;
    return Theme.of(this).brightness == Brightness.dark ? DccColors.dark : DccColors.light;
  }
}
