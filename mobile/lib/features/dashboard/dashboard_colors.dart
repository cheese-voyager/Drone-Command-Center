import 'package:flutter/material.dart';

class DashboardColors {
  const DashboardColors._();

  static const Color bg = Color(0xFF071610);
  static const Color mint = Color(0xFF2DD4BF);
  static const Color mintSoft = Color(0xFF7EE7D6);
  static const Color text = Color(0xFFF3FBF8);
  static const Color textMuted = Color(0xFF9AB7AA);
  static const Color textSubtle = Color(0xFF7FA596);
  static const Color card = Color(0xFF10231B);
  static const Color cardBorder = Color(0xFF2A5A4B);
  static const Color danger = Color(0xFFEF6A5A);
  static const Color warn = Color(0xFFF59E0B);
  static const Color ok = Color(0xFF34D399);
}

class DashboardLightColors {
  const DashboardLightColors._();

  static const Color bg = Color(0xFFF6FAFE);
  static const Color card = Color(0xFFFFFFFF);
  static const Color cardAlt = Color(0xFFF8FBFF);
  static const Color border = Color(0x1A0EA5E9);
  static const Color borderStrong = Color(0x336366F1);
  static const Color text = Color(0xFF0F172A);
  static const Color textMuted = Color(0xFF64748B);
  static const Color textSubtle = Color(0xFF94A3B8);

  static const Color sky = Color(0xFF0EA5E9);
  static const Color indigo = Color(0xFF6366F1);
  static const Color ok = Color(0xFF10B981);
  static const Color warn = Color(0xFFF97316);
  static const Color danger = Color(0xFFEF4444);

  static const LinearGradient accent = LinearGradient(
    colors: [sky, indigo],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
}
