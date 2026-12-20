import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';

class DummyVideoPreview extends StatefulWidget {
  const DummyVideoPreview({super.key});

  @override
  State<DummyVideoPreview> createState() => _DummyVideoPreviewState();
}

class _DummyVideoPreviewState extends State<DummyVideoPreview> {
  Timer? _timer;
  int _tick = 0;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(milliseconds: 100), (_) {
      if (mounted) setState(() => _tick++);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final clock = DateTime.now();
    final stamp = '${_two(clock.hour)}:${_two(clock.minute)}:${_two(clock.second)}';
    return Stack(
      fit: StackFit.expand,
      children: [
        CustomPaint(painter: _DummyFeedPainter(tick: _tick, colors: c)),
        Positioned(
          left: 10,
          top: 10,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(color: withA(c.panel, 0.85), borderRadius: BorderRadius.circular(3)),
            child: Text('DUMMY MJPEG · LIVE', style: DccText.mono(c.ok, size: 9, weight: FontWeight.w700, ls: 8)),
          ),
        ),
        Positioned(
          right: 10,
          bottom: 10,
          child: Text(stamp, style: DccText.mono(c.textSecondary, size: 10, weight: FontWeight.w600)),
        ),
        Positioned(
          left: 10,
          bottom: 10,
          child: Text('ALT 12.4 m  ·  SPD 7.8 m/s', style: DccText.mono(c.textSecondary, size: 9)),
        ),
      ],
    );
  }

  String _two(int value) => value.toString().padLeft(2, '0');
}

class _DummyFeedPainter extends CustomPainter {
  const _DummyFeedPainter({required this.tick, required this.colors});

  final int tick;
  final DccColors colors;

  @override
  void paint(Canvas canvas, Size size) {
    final c = colors;
    canvas.drawRect(Offset.zero & size, Paint()..color = c.inset);

    final grid = Paint()
      ..color = withA(c.border, 0.5)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.6;
    for (var x = 0.0; x < size.width; x += 36) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), grid);
    }
    for (var y = 0.0; y < size.height; y += 36) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), grid);
    }

    final horizonY = size.height * 0.55 + (tick % 40 - 20) * 0.3;
    canvas.drawLine(
      Offset(0, horizonY),
      Offset(size.width, horizonY),
      Paint()
        ..color = withA(c.info, 0.7)
        ..strokeWidth = 1.2,
    );

    final target = Paint()
      ..color = withA(c.warn, 0.9)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;
    for (var i = 0; i < 3; i++) {
      final dx = size.width * (0.25 + i * 0.25);
      final dy = size.height * (0.62 + (i % 2) * 0.12);
      canvas.drawCircle(Offset(dx, dy), 9, target);
      canvas.drawLine(Offset(dx - 14, dy), Offset(dx + 14, dy), target);
      canvas.drawLine(Offset(dx, dy - 14), Offset(dx, dy + 14), target);
    }

    final cx = size.width * (0.5 + (tick % 120 - 60) / 600);
    final cy = size.height * (0.42 + (tick % 80 - 40) / 800);
    final cross = Paint()
      ..color = c.accent
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.8;
    canvas.drawCircle(Offset(cx, cy), 18, cross);
    canvas.drawLine(Offset(cx - 34, cy), Offset(cx - 8, cy), cross);
    canvas.drawLine(Offset(cx + 8, cy), Offset(cx + 34, cy), cross);
    canvas.drawLine(Offset(cx, cy - 34), Offset(cx, cy - 8), cross);
    canvas.drawLine(Offset(cx, cy + 8), Offset(cx, cy + 34), cross);

    final scanY = (tick * 4) % (size.height + 1);
    canvas.drawRect(
      Rect.fromLTWH(0, scanY, size.width, 2),
      Paint()..color = withA(c.accent, 0.18),
    );
  }

  @override
  bool shouldRepaint(covariant _DummyFeedPainter oldDelegate) => oldDelegate.tick != tick;
}
