import 'package:flutter/material.dart';

/// Warna dengan alpha 0..1 (kompatibel di semua versi Flutter).
Color withA(Color c, double opacity) =>
    c.withAlpha((opacity.clamp(0.0, 1.0) * 255).round());

/// Token warna global Astra Versa — gaya taktis industrial Dotwave / Nothing OS.
class AppColors {
  const AppColors._();

  /// Latar belakang matte obsidian polos.
  static const Color canvas = Color(0xFF080808);

  /// Warna dasar ambient crimson glow (dipakai pada RadialGradient).
  static const Color ambientGlow = Color(0xFF6B0F1A);

  /// Permukaan kartu standar: #121212 opacity 0.85 (tanpa blur).
  static const Color cardSurface = Color(0xD9121212);

  /// Permukaan kartu solid untuk badge/pill/control di atas peta.
  static const Color cardSurfaceSolid = Color(0xFF121212);

  /// Border 1px standar kartu: putih opacity 0.08.
  static const Color cardBorder = Color(0x14FFFFFF);

  /// Border 1px sedikit lebih tegas untuk tombol/pill kontrol.
  static const Color controlBorder = Color(0x1EFFFFFF);

  /// Permukaan kartu focal (prioritas baterai): #1A0A0D opacity 0.90.
  static const Color focalCardSurface = Color(0xE61A0A0D);

  /// Border 1px khusus kartu focal baterai.
  static const Color focalCardBorder = Color(0xFF4A181D);

  /// Pemisah hairline 1px untuk section borderless.
  static const Color hairlineDivider = Color(0xFF1F1F1F);

  /// Track non-aktif untuk bar progres / sel baterai / PWM.
  static const Color trackInactive = Color(0xFF262626);

  /// Judul, angka utama, dan koordinat.
  static const Color textPrimary = Color(0xFFF5F5F5);

  /// Metadata outdoor-legible (mAh, voltase, cuaca, log drop).
  static const Color textSecondary = Color(0xFFA1A1AA);

  /// Label mikro (LAT/LON/SPD) dan teks sekunder redup.
  static const Color textMuted = Color(0xFF666666);

  /// Aksen merah taktis flat matte tanpa neon shadow.
  static const Color accentRed = Color(0xFFE52429);

  /// Hijau emerald khusus status aman/siap/OK.
  static const Color statusSafe = Color(0xFF22C55E);

  /// Amber dinamis untuk waspada atau baterai 20-40%.
  static const Color statusWarning = Color(0xFFF59E0B);

  /// Latar badge LIVE gelap kemerahan.
  static const Color liveBadgeSurface = Color(0xFF240B0D);

  /// Permukaan drawer samping.
  static const Color drawerSurface = Color(0xFF0C0C0C);
}

/// Token warna Astra Versa (2 mode: Night Dotwave dark / Morning light).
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

  // Dotwave / Nothing OS dark
  static const dark = DccColors(
    bg: AppColors.canvas,
    panel: AppColors.cardSurface,
    raised: AppColors.cardSurfaceSolid,
    inset: Color(0xFF0E0E0E),
    border: AppColors.cardBorder,
    borderStrong: AppColors.hairlineDivider,
    text: AppColors.textPrimary,
    textSecondary: AppColors.textSecondary,
    textMuted: AppColors.textMuted,
    accent: AppColors.accentRed,
    accentInk: AppColors.textPrimary,
    ok: AppColors.statusSafe,
    warn: AppColors.statusWarning,
    danger: AppColors.accentRed,
    info: AppColors.textSecondary,
    action: AppColors.accentRed,
    neutral: AppColors.textMuted,
    shadow: Color(0x00000000),
  );

  // Morning / light (dipertahankan untuk kompatibilitas halaman lama)
  static const light = DccColors(
    bg: Color(0xFFDCE2DC),
    panel: Color(0xC7FFFFFF),
    raised: Color(0xE0FFFFFF),
    inset: Color(0xBFF0F4F1),
    border: Color(0x141E292B),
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
  DccColors copyWith({
    Color? bg,
    Color? panel,
    Color? raised,
    Color? inset,
    Color? border,
    Color? borderStrong,
    Color? text,
    Color? textSecondary,
    Color? textMuted,
    Color? accent,
    Color? accentInk,
    Color? ok,
    Color? warn,
    Color? danger,
    Color? info,
    Color? action,
    Color? neutral,
    Color? shadow,
  }) {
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
    return Theme.of(this).brightness == Brightness.dark
        ? DccColors.dark
        : DccColors.light;
  }
}
