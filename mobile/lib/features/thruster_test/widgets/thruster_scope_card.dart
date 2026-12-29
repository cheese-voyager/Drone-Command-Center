import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Catatan satu eksekusi pengujian aktuator untuk tab `HASIL UJI`.
class ThrusterTestRunRecord {
  const ThrusterTestRunRecord({
    required this.targetLabel,
    required this.thrustPercent,
    required this.durationS,
    required this.peakPwm,
    required this.statusLabel,
    required this.ok,
    required this.timeText,
  });

  final String targetLabel;
  final double thrustPercent;
  final double durationS;
  final int peakPwm;

  /// `OK` atau `ABORT`
  final String statusLabel;
  final bool ok;
  final String timeText;
}

/// Kartu Analitik Bertab (`LIVE SCOPE (PWM)` | `HASIL UJI`) dengan garis bawah
/// merah `#E52429` pada tab aktif.
class ThrusterScopeCard extends StatelessWidget {
  const ThrusterScopeCard({
    super.key,
    required this.activeTab,
    required this.onTabChanged,
    required this.m1Pwm,
    required this.m2Pwm,
    required this.m3Pwm,
    required this.m4Pwm,
    required this.durationS,
    required this.phase,
    required this.running,
    required this.results,
  });

  /// 0 = LIVE SCOPE (PWM), 1 = HASIL UJI
  final int activeTab;
  final ValueChanged<int> onTabChanged;
  final int m1Pwm;
  final int m2Pwm;
  final int m3Pwm;
  final int m4Pwm;
  final double durationS;
  final double phase;
  final bool running;
  final List<ThrusterTestRunRecord> results;

  static const Color m1Color = AppColors.accentRed;
  static const Color m2Color = Color(0xFF38BDF8);
  static const Color m3Color = AppColors.statusSafe;
  static const Color m4Color = AppColors.statusWarning;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 14),
      decoration: BoxDecoration(
        color: AppColors.cardSurface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Tab Bar dengan garis bawah merah `#E52429` pada tab aktif
          Container(
            decoration: const BoxDecoration(
              border: Border(
                bottom: BorderSide(color: AppColors.hairlineDivider, width: 1),
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  child: _UnderlineTabBtn(
                    label: 'LIVE SCOPE (PWM)',
                    active: activeTab == 0,
                    onTap: () => onTabChanged(0),
                  ),
                ),
                Expanded(
                  child: _UnderlineTabBtn(
                    label: results.isEmpty
                        ? 'HASIL UJI'
                        : 'HASIL UJI (${results.length})',
                    active: activeTab == 1,
                    onTap: () => onTabChanged(1),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          if (activeTab == 0)
            _LiveScopeView(
              m1Pwm: m1Pwm,
              m2Pwm: m2Pwm,
              m3Pwm: m3Pwm,
              m4Pwm: m4Pwm,
              durationS: durationS,
              phase: phase,
              running: running,
            )
          else
            _ResultsView(results: results),
        ],
      ),
    );
  }
}

class _UnderlineTabBtn extends StatelessWidget {
  const _UnderlineTabBtn({
    required this.label,
    required this.active,
    required this.onTap,
  });

  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 6),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          border: Border(
            bottom: BorderSide(
              color: active ? AppColors.accentRed : Colors.transparent,
              width: 2,
            ),
          ),
        ),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            label,
            maxLines: 1,
            style: AppTextStyles.mono(
              color: active ? AppColors.textPrimary : AppColors.textSecondary,
              size: 10.2,
              weight: active ? FontWeight.w700 : FontWeight.w500,
              letterSpacing: 0.8,
              height: 1.0,
            ),
          ),
        ),
      ),
    );
  }
}

class _LiveScopeView extends StatelessWidget {
  const _LiveScopeView({
    required this.m1Pwm,
    required this.m2Pwm,
    required this.m3Pwm,
    required this.m4Pwm,
    required this.durationS,
    required this.phase,
    required this.running,
  });

  final int m1Pwm;
  final int m2Pwm;
  final int m3Pwm;
  final int m4Pwm;
  final double durationS;
  final double phase;
  final bool running;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          height: 170,
          decoration: BoxDecoration(
            color: const Color(0xFF0A0A0B),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: AppColors.hairlineDivider, width: 1),
          ),
          padding: const EdgeInsets.fromLTRB(6, 10, 10, 8),
          child: RepaintBoundary(
            child: CustomPaint(
              painter: PwmOscilloscopePainter(
                m1Pwm: m1Pwm,
                m2Pwm: m2Pwm,
                m3Pwm: m3Pwm,
                m4Pwm: m4Pwm,
                durationS: durationS,
                phase: phase,
                running: running,
              ),
              child: const SizedBox.expand(),
            ),
          ),
        ),
        const SizedBox(height: 10),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: [
            _ScopeLegendItem(
              color: ThrusterScopeCard.m1Color,
              label: 'M1',
              pwm: m1Pwm,
            ),
            _ScopeLegendItem(
              color: ThrusterScopeCard.m2Color,
              label: 'M2',
              pwm: m2Pwm,
            ),
            _ScopeLegendItem(
              color: ThrusterScopeCard.m3Color,
              label: 'M3',
              pwm: m3Pwm,
            ),
            _ScopeLegendItem(
              color: ThrusterScopeCard.m4Color,
              label: 'M4',
              pwm: m4Pwm,
            ),
          ],
        ),
      ],
    );
  }
}

class _ScopeLegendItem extends StatelessWidget {
  const _ScopeLegendItem({
    required this.color,
    required this.label,
    required this.pwm,
  });

  final Color color;
  final String label;
  final int pwm;

  @override
  Widget build(BuildContext context) {
    final safePwm = pwm <= 0 ? 1000 : pwm;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 7,
          height: 7,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
        const SizedBox(width: 5),
        Text(
          '$label $safePwm',
          style: AppTextStyles.mono(
            color: AppColors.textSecondary,
            size: 9.2,
            weight: FontWeight.w600,
            letterSpacing: 0.3,
            height: 1.0,
          ),
        ),
      ],
    );
  }
}

class PwmOscilloscopePainter extends CustomPainter {
  const PwmOscilloscopePainter({
    required this.m1Pwm,
    required this.m2Pwm,
    required this.m3Pwm,
    required this.m4Pwm,
    required this.durationS,
    required this.phase,
    required this.running,
  });

  final int m1Pwm;
  final int m2Pwm;
  final int m3Pwm;
  final int m4Pwm;
  final double durationS;
  final double phase;
  final bool running;

  @override
  void paint(Canvas canvas, Size size) {
    const leftPad = 36.0;
    const rightPad = 6.0;
    const topPad = 6.0;
    const bottomPad = 20.0;

    final chart = Rect.fromLTRB(
      leftPad,
      topPad,
      math.max(leftPad + 10, size.width - rightPad),
      math.max(topPad + 10, size.height - bottomPad),
    );

    final gridPaint = Paint()
      ..color = AppColors.hairlineDivider
      ..strokeWidth = 1.0;

    // Sumbu Y: 1000 / 1500 / 2000 PWM
    const yLabels = [2000, 1500, 1000];
    for (var i = 0; i < yLabels.length; i++) {
      final frac = i / (yLabels.length - 1);
      final y = chart.top + chart.height * frac;
      canvas.drawLine(Offset(chart.left, y), Offset(chart.right, y), gridPaint);

      final tp = TextPainter(
        text: TextSpan(
          text: '${yLabels[i]}',
          style: AppTextStyles.mono(
            color: AppColors.textMuted,
            size: 8.5,
            weight: FontWeight.w500,
            height: 1.0,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(chart.left - tp.width - 6, y - tp.height / 2));
    }

    // Garis grid vertikal halus + Sumbu X: 0.0s .. durationS
    final safeDur = durationS > 0 ? durationS : 2.0;
    const xCount = 4;
    for (var i = 0; i <= xCount; i++) {
      final frac = i / xCount;
      final x = chart.left + chart.width * frac;
      if (i > 0 && i < xCount) {
        canvas.drawLine(
          Offset(x, chart.top),
          Offset(x, chart.bottom),
          Paint()
            ..color = AppColors.hairlineDivider.withValues(alpha: 0.65)
            ..strokeWidth = 0.8,
        );
      }
      if (i == 0 || i == 2 || i == 4) {
        final label = '${(safeDur * frac).toStringAsFixed(1)}s';
        final tp = TextPainter(
          text: TextSpan(
            text: label,
            style: AppTextStyles.mono(
              color: AppColors.textMuted,
              size: 8.5,
              weight: FontWeight.w500,
              height: 1.0,
            ),
          ),
          textDirection: TextDirection.ltr,
        )..layout();
        final dx = (x - tp.width / 2).clamp(chart.left, size.width - tp.width);
        tp.paint(canvas, Offset(dx, chart.bottom + 6));
      }
    }

    void drawWave({
      required Color color,
      required int pwm,
      required double offsetPhase,
      required double idleOffset,
    }) {
      final basePwm = (pwm <= 0 ? 1000 : pwm).clamp(1000, 2000).toDouble();
      final activeDelta = basePwm - 1000.0;
      final ripple = running && activeDelta > 15
          ? math.min(28.0, activeDelta * 0.08 + 8.0)
          : 5.0;

      final path = Path();
      const samples = 56;
      for (var i = 0; i <= samples; i++) {
        final t = i / samples;
        final x = chart.left + chart.width * t;
        final wave = math.sin(
              t * math.pi * 4 + offsetPhase + phase * math.pi * 4,
            ) *
            ripple;
        final harmonic = math.cos(
              t * math.pi * 9 - offsetPhase + phase * math.pi * 2,
            ) *
            (ripple * 0.35);
        final val = (basePwm + idleOffset + wave + harmonic).clamp(1000.0, 2000.0);
        final norm = (val - 1000.0) / 1000.0;
        final y = chart.bottom - norm * chart.height;
        if (i == 0) {
          path.moveTo(x, y);
        } else {
          path.lineTo(x, y);
        }
      }

      canvas.drawPath(
        path,
        Paint()
          ..color = color
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.8
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round,
      );
    }

    drawWave(
      color: ThrusterScopeCard.m1Color,
      pwm: m1Pwm,
      offsetPhase: 0.0,
      idleOffset: 24,
    );
    drawWave(
      color: ThrusterScopeCard.m2Color,
      pwm: m2Pwm,
      offsetPhase: 1.2,
      idleOffset: 16,
    );
    drawWave(
      color: ThrusterScopeCard.m3Color,
      pwm: m3Pwm,
      offsetPhase: 2.4,
      idleOffset: 8,
    );
    drawWave(
      color: ThrusterScopeCard.m4Color,
      pwm: m4Pwm,
      offsetPhase: 3.6,
      idleOffset: 0,
    );
  }

  @override
  bool shouldRepaint(covariant PwmOscilloscopePainter oldDelegate) =>
      oldDelegate.m1Pwm != m1Pwm ||
      oldDelegate.m2Pwm != m2Pwm ||
      oldDelegate.m3Pwm != m3Pwm ||
      oldDelegate.m4Pwm != m4Pwm ||
      oldDelegate.durationS != durationS ||
      oldDelegate.phase != phase ||
      oldDelegate.running != running;
}

class _ResultsView extends StatelessWidget {
  const _ResultsView({required this.results});

  final List<ThrusterTestRunRecord> results;

  @override
  Widget build(BuildContext context) {
    if (results.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 22),
        child: Center(
          child: Text(
            'BELUM ADA HASIL UJI \u2022 JALANKAN TES UNTUK MEREKAM LOG',
            textAlign: TextAlign.center,
            style: AppTextStyles.mono(
              color: AppColors.textMuted,
              size: 10,
              letterSpacing: 0.5,
            ),
          ),
        ),
      );
    }

    final latest = results.take(8).toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var i = 0; i < latest.length; i++) ...[
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 9),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        '${latest[i].targetLabel} \u2022 ${latest[i].thrustPercent.round()}% \u2022 ${latest[i].durationS.toStringAsFixed(1)}s',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTextStyles.ui(
                          color: AppColors.textPrimary,
                          size: 11.5,
                          weight: FontWeight.w600,
                          tabularFigures: true,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        '${latest[i].timeText} \u2022 PEAK ${latest[i].peakPwm} PWM',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTextStyles.mono(
                          color: AppColors.textSecondary,
                          size: 9.5,
                          weight: FontWeight.w500,
                          letterSpacing: 0.4,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: latest[i].ok
                        ? AppColors.statusSafe.withValues(alpha: 0.12)
                        : AppColors.focalCardSurface,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(
                      color: latest[i].ok
                          ? AppColors.statusSafe.withValues(alpha: 0.45)
                          : AppColors.accentRed,
                      width: 1,
                    ),
                  ),
                  child: Text(
                    latest[i].statusLabel,
                    style: AppTextStyles.mono(
                      color: latest[i].ok
                          ? AppColors.statusSafe
                          : AppColors.accentRed,
                      size: 9.5,
                      weight: FontWeight.w700,
                      letterSpacing: 0.6,
                      height: 1.0,
                    ),
                  ),
                ),
              ],
            ),
          ),
          if (i < latest.length - 1)
            const Divider(
              height: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
        ],
      ],
    );
  }
}
