import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart' hide Path;

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/models/drop_point.dart';
import '../../../data/services/telemetry_history.dart';

/// Validasi koordinat geografis (menolak null, NaN, dan (0,0) saat belum ada GPS fix).
bool isValidGeoCoord(double? lat, double? lon) {
  if (lat == null || lon == null) return false;
  if (lat.isNaN || lon.isNaN || lat.isInfinite || lon.isInfinite) return false;
  if (lat.abs() < 0.001 && lon.abs() < 0.001) return false;
  return lat.abs() <= 90 && lon.abs() <= 180;
}

/// Kartu peta operasi taktis monokrom gelap (`AREA OPERASI (ITENAS)`).
/// Menggunakan `CameraFit.bounds` (`padding: 40px`, zoom `17.2–17.5`) agar rute
/// waypoint mengisi area peta secara proporsional, dot waypoint ramping, panah
/// putih UAV tanpa kotak melayang, dan legenda konsisten (`▲ UAV`).
class OverviewMapCard extends StatefulWidget {
  const OverviewMapCard({
    super.key,
    required this.lat,
    required this.lon,
    required this.headingDeg,
    required this.samples,
    required this.drops,
    this.onExpand,
    this.height = 256,
  });

  static const LatLng itenasFallback = LatLng(-6.89723, 107.63587);
  static const double defaultZoom = 17.4;

  final double lat;
  final double lon;
  final double headingDeg;
  final List<TelemetrySample> samples;
  final List<DropRecord> drops;
  final VoidCallback? onExpand;
  final double height;

  @override
  State<OverviewMapCard> createState() => _OverviewMapCardState();
}

class _OverviewMapCardState extends State<OverviewMapCard> {
  final MapController _controller = MapController();
  bool _mapReady = false;
  bool _followUav = true;
  double _zoom = OverviewMapCard.defaultZoom;

  // Desaturate + invert + low-contrast matte dark monochrome tile filter
  static const _darkMonoMatrix = <double>[
    -0.2126 * 0.42, -0.7152 * 0.42, -0.0722 * 0.42, 0, 108,
    -0.2126 * 0.42, -0.7152 * 0.42, -0.0722 * 0.42, 0, 108,
    -0.2126 * 0.42, -0.7152 * 0.42, -0.0722 * 0.42, 0, 110,
    0, 0, 0, 1, 0,
  ];

  LatLng get _activePoint => isValidGeoCoord(widget.lat, widget.lon)
      ? LatLng(widget.lat, widget.lon)
      : OverviewMapCard.itenasFallback;

  List<LatLng> _relativeFallbackDrops(LatLng center) {
    return <LatLng>[
      LatLng(center.latitude + 0.00042, center.longitude - 0.00062),
      LatLng(center.latitude + 0.00062, center.longitude - 0.00018),
      LatLng(center.latitude + 0.00028, center.longitude + 0.00014),
      LatLng(center.latitude + 0.00048, center.longitude + 0.00058),
      LatLng(center.latitude - 0.00026, center.longitude - 0.00038),
    ];
  }

  double _pathSpanMeters(List<LatLng> points) {
    if (points.length < 2) return 0;
    const calc = Distance();
    var total = 0.0;
    for (var i = 1; i < points.length; i++) {
      total += calc(points[i - 1], points[i]);
    }
    return total;
  }

  ({List<LatLng> drops, List<LatLng> route}) _resolveOverlays(LatLng uavPoint) {
    final telemetryPath = widget.samples
        .where((s) => isValidGeoCoord(s.lat, s.lon))
        .map((s) => LatLng(s.lat!, s.lon!))
        .toList();

    final validDrops = widget.drops
        .where((d) => isValidGeoCoord(d.lat, d.lon))
        .take(6)
        .map((d) => LatLng(d.lat!, d.lon!))
        .toList();

    final displayDrops =
        validDrops.isNotEmpty ? validDrops : _relativeFallbackDrops(uavPoint);

    final hasMovingPath = _pathSpanMeters(telemetryPath) >= 5.0;
    final routePoints =
        hasMovingPath ? telemetryPath : <LatLng>[...displayDrops, uavPoint];
    return (drops: displayDrops, route: routePoints);
  }

  CameraFit? _cameraFitFor(List<LatLng> points) {
    if (points.length < 2) return null;
    var minLat = points.first.latitude;
    var maxLat = points.first.latitude;
    var minLon = points.first.longitude;
    var maxLon = points.first.longitude;
    for (final p in points) {
      if (p.latitude < minLat) minLat = p.latitude;
      if (p.latitude > maxLat) maxLat = p.latitude;
      if (p.longitude < minLon) minLon = p.longitude;
      if (p.longitude > maxLon) maxLon = p.longitude;
    }
    if ((maxLat - minLat).abs() < 1e-5 && (maxLon - minLon).abs() < 1e-5) {
      return null;
    }
    return CameraFit.bounds(
      bounds: LatLngBounds.fromPoints(points),
      padding: const EdgeInsets.all(40),
      maxZoom: 17.5,
      minZoom: 15.5,
    );
  }

  void _fitOrCenter() {
    if (!_mapReady) return;
    final uavPoint = _activePoint;
    final overlays = _resolveOverlays(uavPoint);
    final allPoints = <LatLng>[...overlays.route, ...overlays.drops, uavPoint];
    final fit = _cameraFitFor(allPoints);
    if (fit != null) {
      _controller.fitCamera(fit);
      _zoom = _controller.camera.zoom;
    } else {
      _zoom = OverviewMapCard.defaultZoom;
      _controller.move(uavPoint, _zoom);
    }
  }

  @override
  void didUpdateWidget(covariant OverviewMapCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!_mapReady || !_followUav) return;
    final moved = (oldWidget.lat - widget.lat).abs() > 1e-6 ||
        (oldWidget.lon - widget.lon).abs() > 1e-6;
    if (moved) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _mapReady && _followUav) {
          _controller.move(_activePoint, _zoom);
        }
      });
    }
  }

  void _changeZoom(double delta) {
    if (!_mapReady) return;
    final cam = _controller.camera;
    final next = (cam.zoom + delta).clamp(12.0, 19.0).toDouble();
    _zoom = next;
    _controller.move(cam.center, next);
  }

  void _recenter() {
    if (!_mapReady) return;
    _followUav = true;
    _fitOrCenter();
  }

  @override
  Widget build(BuildContext context) {
    final uavPoint = _activePoint;
    final overlays = _resolveOverlays(uavPoint);
    final displayDrops = overlays.drops;
    final routePoints = overlays.route;
    final initialFit =
        _cameraFitFor(<LatLng>[...routePoints, ...displayDrops, uavPoint]);

    return Container(
      height: widget.height,
      decoration: BoxDecoration(
        color: AppColors.cardSurface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Positioned.fill(
            child: FlutterMap(
              mapController: _controller,
              options: MapOptions(
                initialCenter: uavPoint,
                initialZoom: OverviewMapCard.defaultZoom,
                initialCameraFit: initialFit,
                minZoom: 12,
                maxZoom: 19,
                backgroundColor: const Color(0xFF0C0C0C),
                interactionOptions: const InteractionOptions(
                  flags: InteractiveFlag.drag |
                      InteractiveFlag.flingAnimation |
                      InteractiveFlag.pinchZoom |
                      InteractiveFlag.doubleTapZoom,
                ),
                onMapReady: () {
                  _mapReady = true;
                  WidgetsBinding.instance.addPostFrameCallback((_) {
                    if (mounted && _mapReady) {
                      _fitOrCenter();
                    }
                  });
                },
                onPositionChanged: (camera, hasGesture) {
                  _zoom = camera.zoom;
                  if (hasGesture) _followUav = false;
                },
              ),
              children: [
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'com.astraversa.command_center',
                  tileBuilder: (context, tileWidget, tile) => ColorFiltered(
                    colorFilter: const ColorFilter.matrix(_darkMonoMatrix),
                    child: tileWidget,
                  ),
                ),
                // Tactical radar zone rings around UAV
                CircleLayer(
                  circles: [
                    CircleMarker(
                      point: uavPoint,
                      radius: 68,
                      useRadiusInMeter: true,
                      color: Colors.white.withValues(alpha: 0.04),
                      borderColor: Colors.white.withValues(alpha: 0.14),
                      borderStrokeWidth: 1,
                    ),
                    CircleMarker(
                      point: uavPoint,
                      radius: 34,
                      useRadiusInMeter: true,
                      color: Colors.transparent,
                      borderColor: Colors.white.withValues(alpha: 0.10),
                      borderStrokeWidth: 1,
                    ),
                  ],
                ),
                // Dashed red route line
                if (routePoints.length > 1)
                  PolylineLayer(
                    polylines: [
                      Polyline(
                        points: routePoints,
                        strokeWidth: 2.0,
                        color: AppColors.accentRed,
                        pattern: StrokePattern.dashed(segments: const [5, 4]),
                      ),
                    ],
                  ),
                // Slim red waypoint dots + clean white UAV directional arrow
                MarkerLayer(
                  markers: [
                    for (var i = 0; i < displayDrops.length; i++)
                      Marker(
                        point: displayDrops[i],
                        width: 48,
                        height: 36,
                        child: _DropWaypointMarker(label: 'WP0${i + 2}'),
                      ),
                    Marker(
                      point: uavPoint,
                      width: 24,
                      height: 24,
                      alignment: Alignment.center,
                      child: _UavArrowMarker(headingDeg: widget.headingDeg),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Top-right expand button
          Positioned(
            right: 10,
            top: 10,
            child: _MapIconButton(
              icon: Icons.fullscreen_rounded,
              tooltip: 'Buka Peta',
              onTap: widget.onExpand,
            ),
          ),

          // Bottom-left compact legend (konsisten ▲ UAV)
          const Positioned(
            left: 10,
            bottom: 10,
            child: IgnorePointer(child: _MapMiniLegend()),
          ),

          // Bottom-right stacked zoom + recenter controls
          Positioned(
            right: 10,
            bottom: 10,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                _MapIconButton(
                  icon: Icons.add,
                  tooltip: 'Perbesar',
                  onTap: () => _changeZoom(1),
                ),
                const SizedBox(height: 5),
                _MapIconButton(
                  icon: Icons.remove,
                  tooltip: 'Perkecil',
                  onTap: () => _changeZoom(-1),
                ),
                const SizedBox(height: 5),
                _MapIconButton(
                  icon: Icons.my_location_rounded,
                  tooltip: 'Pusatkan ke UAV',
                  onTap: _recenter,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Marker waypoint ramping: dot merah 9px dengan halo tipis + label 9px gelap transparan.
class _DropWaypointMarker extends StatelessWidget {
  const _DropWaypointMarker({this.label});

  final String? label;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 10,
          height: 10,
          decoration: BoxDecoration(
            color: AppColors.accentRed.withValues(alpha: 0.22),
            shape: BoxShape.circle,
            border: Border.all(
              color: AppColors.accentRed.withValues(alpha: 0.85),
              width: 1.2,
            ),
          ),
          alignment: Alignment.center,
          child: Container(
            width: 4.5,
            height: 4.5,
            decoration: const BoxDecoration(
              color: AppColors.accentRed,
              shape: BoxShape.circle,
            ),
          ),
        ),
        if (label != null) ...[
          const SizedBox(height: 2),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 3.5, vertical: 1),
            decoration: BoxDecoration(
              color: AppColors.canvas.withValues(alpha: 0.72),
              borderRadius: BorderRadius.circular(3),
            ),
            child: Text(
              label!,
              style: AppTextStyles.mono(
                color: AppColors.textSecondary,
                size: 9,
                weight: FontWeight.w600,
                letterSpacing: 0.2,
                height: 1.0,
              ),
            ),
          ),
        ],
      ],
    );
  }
}

/// Ikon panah putih UAV bersih tanpa kotak melayang, berotasi sesuai heading.
class _UavArrowMarker extends StatelessWidget {
  const _UavArrowMarker({required this.headingDeg});

  final double headingDeg;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Transform.rotate(
        angle: headingDeg * math.pi / 180,
        child: const CustomPaint(
          size: Size(16, 16),
          painter: _TrianglePainter(color: AppColors.textPrimary),
        ),
      ),
    );
  }
}

class _TrianglePainter extends CustomPainter {
  const _TrianglePainter({required this.color});

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(size.width / 2, 0)
      ..lineTo(size.width, size.height)
      ..lineTo(size.width / 2, size.height * 0.76)
      ..lineTo(0, size.height)
      ..close();
    canvas.drawPath(
      path,
      Paint()
        ..color = AppColors.canvas.withValues(alpha: 0.85)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0
        ..strokeJoin = StrokeJoin.round,
    );
    canvas.drawPath(path, Paint()..color = color);
  }

  @override
  bool shouldRepaint(covariant _TrianglePainter oldDelegate) =>
      oldDelegate.color != color;
}

class _MapMiniLegend extends StatelessWidget {
  const _MapMiniLegend();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      decoration: BoxDecoration(
        color: AppColors.cardSurfaceSolid.withValues(alpha: 0.90),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: AppColors.controlBorder, width: 1),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                '---',
                style: AppTextStyles.mono(
                  color: AppColors.accentRed,
                  size: 8.5,
                  weight: FontWeight.w700,
                  letterSpacing: 0,
                  height: 1.1,
                ),
              ),
              const SizedBox(width: 6),
              Text(
                'JALUR',
                style: AppTextStyles.mono(
                  color: AppColors.textSecondary,
                  size: 8.5,
                  height: 1.1,
                ),
              ),
            ],
          ),
          const SizedBox(height: 3),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 6,
                height: 6,
                margin: const EdgeInsets.symmetric(horizontal: 4),
                decoration: const BoxDecoration(
                  color: AppColors.accentRed,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 6),
              Text(
                'DROP',
                style: AppTextStyles.mono(
                  color: AppColors.textSecondary,
                  size: 8.5,
                  height: 1.1,
                ),
              ),
            ],
          ),
          const SizedBox(height: 3),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 3),
                child: Text(
                  '\u25B2',
                  style: AppTextStyles.mono(
                    color: AppColors.textPrimary,
                    size: 7.5,
                    height: 1.1,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              Text(
                'UAV',
                style: AppTextStyles.mono(
                  color: AppColors.textSecondary,
                  size: 8.5,
                  height: 1.1,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _MapIconButton extends StatelessWidget {
  const _MapIconButton({
    required this.icon,
    required this.tooltip,
    this.onTap,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: Material(
        color: AppColors.cardSurfaceSolid.withValues(alpha: 0.92),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: AppColors.controlBorder, width: 1),
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(8),
          child: SizedBox(
            width: 30,
            height: 30,
            child: Icon(icon, size: 15, color: AppColors.textPrimary),
          ),
        ),
      ),
    );
  }
}
