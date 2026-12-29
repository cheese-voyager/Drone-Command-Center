import 'package:flutter/material.dart';

import '../constants/app_colors.dart';

/// Tipografi taktis global Dotwave / Nothing OS.
class AppTextStyles {
  const AppTextStyles._();

  static const List<String> _sansFallback = <String>[
    'Inter',
    'Segoe UI',
    'Roboto',
    'sans-serif',
  ];

  static const List<String> _monoFallback = <String>[
    'Roboto Mono',
    'monospace',
  ];

  /// Font dot-matrix bulat terpisah (Doto ROND=100) — KHUSUS judul header
  /// (`OVERVIEW`) dan angka hero (`142° SE`, `8.3m`, `88%`, `79 / 100`, `26°C`).
  static TextStyle dotDisplay({
    Color color = AppColors.textPrimary,
    double size = 24,
    double weight = 700,
    double letterSpacing = 0.8,
    double height = 1.05,
  }) =>
      TextStyle(
        fontFamily: 'Doto',
        fontFamilyFallback: const ['JetBrainsMono', 'monospace'],
        fontSize: size,
        fontWeight: weight >= 800 ? FontWeight.w800 : FontWeight.w700,
        fontVariations: <FontVariation>[
          const FontVariation('ROND', 100),
          FontVariation('wght', weight),
        ],
        color: color,
        letterSpacing: letterSpacing,
        height: height,
        fontFeatures: const [FontFeature.tabularFigures()],
      );

  /// Monospace untuk label telemetri, koordinat, daftar riwayat drop, sub-label.
  static TextStyle mono({
    Color color = AppColors.textPrimary,
    double size = 11,
    FontWeight weight = FontWeight.w500,
    double letterSpacing = 0.4,
    double height = 1.3,
  }) =>
      TextStyle(
        fontFamily: 'JetBrainsMono',
        fontFamilyFallback: _monoFallback,
        fontSize: size,
        fontWeight: weight,
        color: color,
        letterSpacing: letterSpacing,
        height: height,
        fontFeatures: const [FontFeature.tabularFigures()],
      );

  /// Sans-serif netral untuk label UI pendukung (mendukung tabular figures).
  static TextStyle ui({
    Color color = AppColors.textPrimary,
    double size = 13,
    FontWeight weight = FontWeight.w500,
    double letterSpacing = 0,
    double height = 1.35,
    bool tabularFigures = false,
  }) =>
      TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontFamilyFallback: _sansFallback,
        fontSize: size,
        fontWeight: weight,
        color: color,
        letterSpacing: letterSpacing,
        height: height,
        fontFeatures: tabularFigures ? const [FontFeature.tabularFigures()] : null,
      );

  /// Header section borderless tanpa nomor (`ATTITUDE IMU & OUTPUT MOTOR`, dll.).
  static TextStyle sectionHeader({Color color = AppColors.textPrimary}) => mono(
        color: color,
        size: 11.5,
        weight: FontWeight.w600,
        letterSpacing: 1.3,
        height: 1.2,
      );
}

class DccText {
  const DccText._();

  static const List<String> _uiFallback = <String>[
    'Inter',
    'Segoe UI',
    'Roboto',
    'sans-serif',
  ];

  static TextStyle ui(
    Color color, {
    double size = 14,
    FontWeight weight = FontWeight.w500,
    double height = 1.35,
    double letterSpacing = 0,
  }) =>
      TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontFamilyFallback: _uiFallback,
        fontSize: size,
        fontWeight: weight,
        color: color,
        height: height,
        letterSpacing: letterSpacing,
      );

  static TextStyle label(Color color, {double size = 11, FontWeight weight = FontWeight.w700}) =>
      TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontFamilyFallback: _uiFallback,
        fontSize: size,
        fontWeight: weight,
        color: color,
        letterSpacing: 0.88,
        height: 1.2,
      );

  static TextStyle mono(
    Color color, {
    double size = 12,
    FontWeight weight = FontWeight.w500,
    double ls = 0,
    double height = 1.25,
  }) =>
      TextStyle(
        fontFamily: 'JetBrainsMono',
        fontSize: size,
        fontWeight: weight,
        color: color,
        letterSpacing: size * ls / 100,
        height: height,
        fontFeatures: const [FontFeature.tabularFigures()],
      );

  // Backward-compatible alias for older call sites.
  static TextStyle head(Color color, {double size = 13, FontWeight weight = FontWeight.w600, double ls = 8}) =>
      TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontFamilyFallback: _uiFallback,
        fontSize: size,
        fontWeight: weight,
        color: color,
        letterSpacing: size * ls / 100,
        height: 1.2,
      );
}

class AppTheme {
  const AppTheme._();

  static ThemeData dark() => _build(DccColors.dark, Brightness.dark);
  static ThemeData light() => _build(DccColors.light, Brightness.light);

  static ThemeData _build(DccColors c, Brightness brightness) {
    final base = ThemeData(brightness: brightness, useMaterial3: true);
    final textTheme = base.textTheme.copyWith(
      titleLarge: DccText.ui(c.text, size: 20, weight: FontWeight.w700),
      titleMedium: DccText.ui(c.text, size: 16, weight: FontWeight.w700),
      titleSmall: DccText.ui(c.text, size: 14, weight: FontWeight.w600),
      bodyLarge: DccText.ui(c.text, size: 14, weight: FontWeight.w400),
      bodyMedium: DccText.ui(c.text, size: 13, weight: FontWeight.w400),
      bodySmall: DccText.ui(c.textSecondary, size: 12, weight: FontWeight.w400),
      labelLarge: DccText.ui(c.text, size: 13, weight: FontWeight.w600),
      labelMedium: DccText.label(c.textSecondary, size: 11),
      labelSmall: DccText.label(c.textMuted, size: 10),
    );

    final rounded16 = RoundedRectangleBorder(borderRadius: BorderRadius.circular(16));
    final rounded12 = RoundedRectangleBorder(borderRadius: BorderRadius.circular(12));

    return base.copyWith(
      scaffoldBackgroundColor: c.bg,
      canvasColor: c.bg,
      colorScheme: ColorScheme(
        brightness: brightness,
        primary: c.accent,
        onPrimary: c.accentInk,
        secondary: c.info,
        onSecondary: Colors.white,
        error: c.danger,
        onError: Colors.white,
        surface: c.panel,
        onSurface: c.text,
        surfaceContainerHighest: c.raised,
        outline: c.border,
        outlineVariant: c.borderStrong,
      ),
      textTheme: textTheme,
      dividerColor: c.borderStrong,
      extensions: <ThemeExtension<dynamic>>[c],
      appBarTheme: AppBarTheme(
        backgroundColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        foregroundColor: c.text,
      ),
      cardTheme: CardThemeData(
        color: c.panel,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: rounded16,
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: c.raised,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: BorderSide(color: c.border),
        ),
        titleTextStyle: DccText.ui(c.text, size: 16, weight: FontWeight.w700),
        contentTextStyle: DccText.ui(c.textSecondary, size: 13, weight: FontWeight.w400, height: 1.45),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: c.raised,
        surfaceTintColor: Colors.transparent,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: c.inset,
        hintStyle: DccText.ui(c.textMuted, size: 13),
        labelStyle: DccText.label(c.textMuted),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: c.border)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: c.border)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: c.accent, width: 1.4)),
        errorBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: c.danger)),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(0, 48),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          textStyle: DccText.ui(c.accentInk, size: 13, weight: FontWeight.w700),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(0, 44),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          side: BorderSide(color: c.borderStrong),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          foregroundColor: c.text,
          textStyle: DccText.ui(c.text, size: 12, weight: FontWeight.w600),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: c.textSecondary,
          textStyle: DccText.ui(c.textSecondary, size: 12, weight: FontWeight.w600),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: c.raised,
        contentTextStyle: DccText.ui(c.text, size: 12),
        behavior: SnackBarBehavior.floating,
        shape: rounded12,
      ),
      chipTheme: base.chipTheme.copyWith(
        side: BorderSide(color: c.border),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
        labelStyle: DccText.ui(c.text, size: 11, weight: FontWeight.w600),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      ),
      listTileTheme: ListTileThemeData(
        iconColor: c.textSecondary,
        textColor: c.text,
        shape: rounded12,
      ),
    );
  }
}
