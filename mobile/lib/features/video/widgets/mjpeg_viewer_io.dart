import 'dart:async';
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'mjpeg_dummy.dart';

class MjpegViewer extends StatefulWidget {
  const MjpegViewer({super.key, required this.url, this.dummy = false, this.showBadge = true, this.compact = false, this.enabled = true});

  final Uri url;
  final bool dummy;
  final bool showBadge;
  final bool compact;
  final bool enabled;

  @override
  State<MjpegViewer> createState() => _MjpegViewerState();
}

class _MjpegViewerState extends State<MjpegViewer> {
  final ValueNotifier<ui.Image?> _frame = ValueNotifier<ui.Image?>(null);
  HttpClient? _client;
  bool _cancelled = false;
  bool _loading = true;
  String? _error;
  int _nonce = 0;

  @override
  void initState() {
    super.initState();
    if (!widget.dummy && widget.enabled) _connect();
  }

  @override
  void didUpdateWidget(covariant MjpegViewer oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.url != widget.url || (widget.enabled && !oldWidget.enabled)) {
      _reload();
    }
    if (!widget.enabled && oldWidget.enabled) {
      _stop();
      setState(() {
        _loading = false;
        _error = 'Kamera Offline';
      });
    }
  }

  @override
  void dispose() {
    _stop();
    _frame.value?.dispose();
    _frame.dispose();
    super.dispose();
  }

  void _stop() {
    _cancelled = true;
    _client?.close(force: true);
    _client = null;
  }

  void _reload() {
    _stop();
    _frame.value?.dispose();
    _frame.value = null;
    setState(() {
      _nonce++;
      _loading = widget.enabled;
      _error = null;
      _cancelled = false;
    });
    if (widget.enabled && !widget.dummy) _connect();
  }

  Future<void> _connect() async {
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 3);
    _client = client;
    try {
      final request = await client.getUrl(widget.url.replace(queryParameters: {...widget.url.queryParameters, '_': '${DateTime.now().millisecondsSinceEpoch}_$_nonce'}));
      request.headers.set('Accept', 'multipart/x-mixed-replace');
      final response = await request.close().timeout(const Duration(seconds: 4));
      if (response.statusCode != 200) {
        throw HttpException('HTTP ${response.statusCode}');
      }
      if (!mounted) return;
      setState(() => _loading = false);

      final buffer = <int>[];
      await for (final chunk in response) {
        if (_cancelled) break;
        buffer.addAll(chunk);
        while (true) {
          final start = _indexOf(buffer, 0, 0xFF, 0xD8);
          if (start < 0) {
            if (buffer.length > 400000) buffer.clear();
            break;
          }
          if (start > 0) buffer.removeRange(0, start);
          final end = _indexOf(buffer, 2, 0xFF, 0xD9);
          if (end < 0) break;
          final frameEnd = end + 2;
          final jpeg = Uint8List.fromList(buffer.sublist(0, frameEnd));
          buffer.removeRange(0, frameEnd);
          try {
            final codec = await ui.instantiateImageCodec(jpeg);
            final nextFrame = await codec.getNextFrame();
            if (_cancelled) {
              nextFrame.image.dispose();
              break;
            }
            final old = _frame.value;
            _frame.value = nextFrame.image;
            old?.dispose();
          } catch (_) {}
        }
      }
      if (!_cancelled && mounted && _frame.value == null) {
        setState(() {
          _loading = false;
          _error = 'Kamera Offline / Menunggu Stream';
        });
      }
    } catch (_) {
      if (_cancelled || !mounted) return;
      setState(() {
        _loading = false;
        _error = 'Kamera Offline / Menunggu Stream';
      });
    } finally {
      if (identical(_client, client)) _client = null;
      client.close(force: true);
    }
  }

  int _indexOf(List<int> bytes, int from, int a, int b) {
    for (var i = from; i < bytes.length - 1; i++) {
      if (bytes[i] == a && bytes[i + 1] == b) return i;
    }
    return -1;
  }

  @override
  Widget build(BuildContext context) {
    if (widget.dummy) return const DummyVideoPreview();
    return ValueListenableBuilder<ui.Image?>(
      valueListenable: _frame,
      builder: (context, image, _) {
        if (image != null) {
          return Stack(fit: StackFit.expand, children: [CustomPaint(painter: _ImagePainter(image))]);
        }
        return ColoredBox(
          color: const Color(0xFF0F172A),
          child: Center(
            child: Padding(
              padding: EdgeInsets.all(widget.compact ? 8 : 20),
              child: _loading
                  ? (widget.compact
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF94A3B8)))
                      : const Column(mainAxisSize: MainAxisSize.min, children: [
                          CircularProgressIndicator(color: Color(0xFF7DD3FC)),
                          SizedBox(height: 12),
                          Text('Menghubungkan stream...', style: TextStyle(color: Color(0xFF94A3B8), fontSize: 11)),
                        ]))
                  : Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.videocam_off_rounded, color: const Color(0xFF94A3B8), size: widget.compact ? 20 : 28),
                        const SizedBox(height: 6),
                        Text(
                          _error ?? 'Kamera Offline',
                          style: TextStyle(color: const Color(0xFFCBD5E1), fontSize: widget.compact ? 8.5 : 11, fontWeight: FontWeight.w600),
                          textAlign: TextAlign.center,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        if (widget.enabled) ...[
                          const SizedBox(height: 4),
                          GestureDetector(
                            onTap: _reload,
                            child: Text('Coba lagi', style: TextStyle(color: const Color(0xFF7DD3FC), fontSize: widget.compact ? 8.5 : 11, fontWeight: FontWeight.w700)),
                          ),
                        ],
                      ],
                    ),
            ),
          ),
        );
      },
    );
  }
}

class _ImagePainter extends CustomPainter {
  const _ImagePainter(this.image);
  final ui.Image image;

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.width / image.width;
    final height = image.height * scale;
    final top = height > size.height ? (size.height - height) / 2 : 0.0;
    canvas.drawImageRect(
      image,
      Rect.fromLTWH(0, 0, image.width.toDouble(), image.height.toDouble()),
      Rect.fromLTWH(0, top, size.width, height > size.height ? height : height),
      Paint(),
    );
  }

  @override
  bool shouldRepaint(covariant _ImagePainter oldDelegate) => oldDelegate.image != image;
}
