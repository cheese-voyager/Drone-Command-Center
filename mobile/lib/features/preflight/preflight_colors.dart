import 'package:flutter/material.dart';

class PreflightColors {
  const PreflightColors._();

  static const Color bg = Color(0xFFF6FAFE);
  static const Color bgOverlay = Color(0xFFF6FAFE);
  static const Color mint = Color(0xFF0EA5E9);
  static const Color mintSoft = Color(0xFF6366F1);
  static const Color emerald = Color(0xFF10B981);
  static const Color text = Color(0xFF0F172A);
  static const Color textMuted = Color(0xFF64748B);
  static const Color textSubtle = Color(0xFF94A3B8);
  static const Color card = Color(0xFFFFFFFF);
  static const Color cardBorder = Color(0x336366F1);
  static const Color amber = Color(0xFFF97316);
  static const Color amberSoft = Color(0xFFFBBF24);
  static const Color danger = Color(0xFFEF4444);

  static const LinearGradient accent = LinearGradient(
    colors: [mint, mintSoft],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
}
