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
  String? _src;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _syncSrc();
  }

  @override
  void didUpdateWidget(covariant MjpegViewer oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.url != widget.url || (widget.enabled && !oldWidget.enabled)) {
      _failed = false;
      _syncSrc();
    }
    if (!widget.enabled && oldWidget.enabled) {
      setState(() => _failed = false);
    }
  }

  void _syncSrc() {
    if (!widget.enabled || widget.dummy) {
      _src = null;
      return;
    }
    _src = widget.url.replace(
      queryParameters: {
        ...widget.url.queryParameters,
        '_': '${DateTime.now().millisecondsSinceEpoch}',
      },
    ).toString();
  }

  void _retry() {
    setState(() {
      _failed = false;
      _syncSrc();
    });
  }

  @override
  Widget build(BuildContext context) {
    if (widget.dummy) return const DummyVideoPreview();
    if (!widget.enabled) return _placeholder('Kamera Offline', showRetry: false);

    final src = _src;
    if (_failed || src == null) return _placeholder('Kamera Offline / Menunggu Stream', showRetry: true);

    return Stack(
      fit: StackFit.expand,
      children: [
        const ColoredBox(color: Color(0xFF0F172A)),
        Image.network(
          src,
          key: ValueKey(src),
          fit: BoxFit.cover,
          gaplessPlayback: false,
          loadingBuilder: (context, child, progress) {
            if (progress == null) return child;
            return Center(
              child: widget.compact
                  ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF94A3B8)))
                  : const Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        CircularProgressIndicator(color: Color(0xFF7DD3FC)),
                        SizedBox(height: 12),
                        Text('Menghubungkan stream...', style: TextStyle(color: Color(0xFF94A3B8), fontSize: 11)),
                      ],
                    ),
            );
          },
          errorBuilder: (context, error, _) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (!mounted || _failed) return;
              setState(() => _failed = true);
            });
            return _placeholder('Kamera Offline / Menunggu Stream', showRetry: true);
          },
        ),
      ],
    );
  }

  Widget _placeholder(String message, {required bool showRetry}) {
    return ColoredBox(
      color: const Color(0xFF0F172A),
      child: Center(
        child: Padding(
          padding: EdgeInsets.all(widget.compact ? 8 : 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.videocam_off_rounded, color: const Color(0xFF94A3B8), size: widget.compact ? 20 : 28),
              const SizedBox(height: 6),
              Text(
                message,
                style: TextStyle(color: const Color(0xFFCBD5E1), fontSize: widget.compact ? 8.5 : 11, fontWeight: FontWeight.w600),
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              if (showRetry && widget.enabled) ...[
                const SizedBox(height: 4),
                GestureDetector(
                  onTap: _retry,
                  child: Text('Coba lagi', style: TextStyle(color: const Color(0xFF7DD3FC), fontSize: widget.compact ? 8.5 : 11, fontWeight: FontWeight.w700)),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
