import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart' hide Path;

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/services/battery_metrics.dart';
import '../../../shared/widgets/dotwave_header.dart';
import '../../dashboard/providers/dashboard_provider.dart';
import '../../dashboard/widgets/overview_map_card.dart';
import '../models/mission_waypoint.dart';
import '../widgets/map_tactical_widgets.dart';

/// Halaman `PETA` (`/map`) — Murni fokus peta full-bleed bergaya Dotwave / Nothing OS
/// tanpa overlay kamera, dilengkapi Floating Telemetry Strip, Rail Kontrol Kanan,
/// Mode Edit Waypoint, dan Tactical Command Dock (MULAI/JEDA, DROP tahan 1.5s, STOP).
class MapPage extends StatefulWidget {
  const MapPage({
    super.key,
    required this.provider,
    this.onNavigate,
    this.onOpenSettings,
    this.onOpenMenu,
  });

  final DashboardProvider provider;
  final ValueChanged<String>? onNavigate;
  final VoidCallback? onOpenSettings;
  final VoidCallback? onOpenMenu;

  @override
  State<MapPage> createState() => _MapPageState();
}

class _MapPageState extends State<MapPage> {
  final MapController _mapController = MapController();
  late List<MissionWaypoint> _waypoints;

  bool _mapReady = false;
  bool _satelliteMode = false;
  bool _editMode = false;
  bool _missionRunning = false;
  bool _dropBusy = false;
  double _zoom = 17.6;
  DateTime? _lastRecenterTap;

  static const LatLng _itenasCenter = LatLng(-6.89738, 107.63580);
  // Geser posisi Home Base H sedikit ke barat-daya agar terpisah jelas dari label WP-01
  static const LatLng _homeBase = LatLng(-6.89786, 107.63504);

  static const _darkMonoMatrix = <double>[
    -0.2126 * 0.42, -0.7152 * 0.42, -0.0722 * 0.42, 0, 108,
    -0.2126 * 0.42, -0.7152 * 0.42, -0.0722 * 0.42, 0, 108,
    -0.2126 * 0.42, -0.7152 * 0.42, -0.0722 * 0.42, 0, 110,
    0, 0, 0, 1, 0,
  ];

  @override
  void initState() {
    super.initState();
    _waypoints = MissionWaypoint.defaultItenasRoute();
  }

  LatLng _activeUavPoint() {
    final s = widget.provider.status;
    if (isValidGeoCoord(s.lat, s.lon)) {
      return LatLng(s.lat!, s.lon!);
    }
    return _itenasCenter;
  }

  CameraFit? _routeCameraFit(LatLng uavPoint) {
    final points = <LatLng>[
      _homeBase,
      for (final wp in _waypoints) wp.point,
      uavPoint,
    ];
    if (points.length < 2) return null;
    return CameraFit.bounds(
      bounds: LatLngBounds.fromPoints(points),
      padding: const EdgeInsets.fromLTRB(48, 152, 62, 196),
      maxZoom: 18.0,
      minZoom: 16.0,
    );
  }

  void _fitRoute() {
    if (!_mapReady) return;
    final uav = _activeUavPoint();
    final fit = _routeCameraFit(uav);
    if (fit != null) {
      _mapController.fitCamera(fit);
      _zoom = _mapController.camera.zoom;
    } else {
      _zoom = 17.6;
      _mapController.move(uav, _zoom);
    }
  }

  void _changeZoom(double delta) {
    if (!_mapReady) return;
    final cam = _mapController.camera;
    final next = (cam.zoom + delta).clamp(12.0, 19.0).toDouble();
    _zoom = next;
    _mapController.move(cam.center, next);
  }

  /// 1x ketuk fokus ke UAV; 2x ketuk cepat (<= 400ms) fit seluruh rute.
  void _handleRecenter() {
    if (!_mapReady) return;
    final now = DateTime.now();
    final isDoubleTap = _lastRecenterTap != null &&
        now.difference(_lastRecenterTap!).inMilliseconds <= 400;
    _lastRecenterTap = now;
    if (isDoubleTap) {
      _fitRoute();
      _snack('Peta disesuaikan ke seluruh rute waypoint.');
    } else {
      final uav = _activeUavPoint();
      _zoom = 17.6;
      _mapController.move(uav, _zoom);
    }
  }

  void _handleMapTap(TapPosition _, LatLng latLng) {
    if (!_editMode) return;
    setState(() {
      final nextId = _waypoints.isEmpty ? 1 : _waypoints.last.id + 1;
      _waypoints = [
        ..._waypoints,
        MissionWaypoint(
          id: nextId,
          point: latLng,
          altM: 12.0,
          dropEnabled: true,
          status: _waypoints.isEmpty
              ? WaypointStatus.active
              : WaypointStatus.pending,
        ),
      ];
    });
    _snack('WP-${_waypoints.last.id.toString().padLeft(2, '0')} ditambahkan.');
  }

  void _addWaypointFromSheet() {
    final base = _waypoints.isNotEmpty ? _waypoints.last.point : _activeUavPoint();
    final offset = (_waypoints.length % 4 + 1) * 0.00018;
    setState(() {
      final nextId = _waypoints.isEmpty ? 1 : _waypoints.last.id + 1;
      _waypoints = [
        ..._waypoints,
        MissionWaypoint(
          id: nextId,
          point: LatLng(base.latitude + offset, base.longitude + offset * 0.7),
          altM: 12.0,
          dropEnabled: true,
          status: _waypoints.isEmpty
              ? WaypointStatus.active
              : WaypointStatus.pending,
        ),
      ];
    });
  }

  void _toggleDropAt(int index) {
    if (index < 0 || index >= _waypoints.length) return;
    setState(() {
      final list = List<MissionWaypoint>.from(_waypoints);
      list[index] = list[index].copyWith(dropEnabled: !list[index].dropEnabled);
      _waypoints = list;
    });
  }

  void _deleteWaypointAt(int index) {
    if (index < 0 || index >= _waypoints.length) return;
    setState(() {
      final list = List<MissionWaypoint>.from(_waypoints)..removeAt(index);
      _waypoints = List<MissionWaypoint>.generate(
        list.length,
        (i) => list[i].copyWith(id: i + 1),
      );
    });
  }

  void _clearWaypoints() {
    setState(() => _waypoints = const []);
    _snack('Seluruh waypoint dihapus dari daftar misi.');
  }

  void _uploadWaypoints() {
    _snack('Rute ${_waypoints.length} waypoint disinkronkan ke misi aktif.');
  }

  void _toggleMission() {
    setState(() => _missionRunning = !_missionRunning);
    _snack(
      _missionRunning
          ? 'Misi dimulai: mengikuti rute waypoint aktif.'
          : 'Misi dijeda: UAV menahan posisi.',
    );
  }

  Future<void> _executeDrop() async {
    if (_dropBusy) return;
    setState(() => _dropBusy = true);
    final rec = await widget.provider.drop();
    if (!mounted) return;
    setState(() => _dropBusy = false);
    _snack(
      rec != null
          ? 'Perintah DROP CH9 berhasil dikirim.'
          : (widget.provider.error ?? 'Gagal mengirim perintah DROP.'),
      warn: rec == null,
    );
  }

  Future<void> _executeStop() async {
    setState(() => _missionRunning = false);
    final outcome = await widget.provider.emergencyStop();
    if (!mounted) return;
    final ok = outcome.error == null && (outcome.result?.stopped ?? false);
    _snack(
      outcome.error ??
          (ok
              ? 'STOP darurat aktif: semua aktuator dihentikan.'
              : 'STOP darurat terkirim ke UAV.'),
      warn: outcome.error != null,
    );
  }

  void _openWaypointSheet() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => WaypointListSheet(
        waypoints: _waypoints,
        onToggleDrop: _toggleDropAt,
        onAddWaypoint: _addWaypointFromSheet,
        onDeleteWaypoint: _deleteWaypointAt,
        onClearWaypoints: _clearWaypoints,
        onUploadWaypoints: _uploadWaypoints,
      ),
    );
  }

  void _snack(String msg, {bool warn = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          backgroundColor:
              warn ? AppColors.focalCardSurface : AppColors.cardSurfaceSolid,
          content: Text(
            msg,
            style: AppTextStyles.mono(
              color: warn ? AppColors.accentRed : AppColors.textPrimary,
              size: 11,
            ),
          ),
          duration: const Duration(seconds: 2),
        ),
      );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.provider,
      builder: (context, _) {
        final p = widget.provider;
        final s = p.status;
        final uavPoint = _activeUavPoint();
        final connected = p.backendOnline || s.connected;

        final rawHeading = s.nav.headingDeg ?? s.yaw ?? 142.0;
        final headingDeg = ((rawHeading % 360) + 360) % 360;
        final altM = s.nav.altRelM ?? s.alt ?? 12.0;
        final spdMps = s.nav.groundspeedMps ?? s.speed ?? 8.0;
        final battery = ResolvedBatteryMetrics.fromStatus(s);
        final hasSeedTelemetry = s.seed.loaded > 0 || s.seed.dropped > 0;
        final seedRemaining = hasSeedTelemetry ? s.seed.remaining : 79;

        // Sinkronisasi 1-sumber antara marker merah aktif di peta dan target dock (→ WP-xx)
        final rawActiveIdx = _waypoints.indexWhere(
          (w) => w.status == WaypointStatus.active,
        );
        final int targetIdx;
        if (_waypoints.isEmpty) {
          targetIdx = 0;
        } else if (s.mission.currentWp != null &&
            s.mission.currentWp! >= 1 &&
            s.mission.currentWp! <= _waypoints.length) {
          targetIdx = s.mission.currentWp! - 1;
        } else {
          targetIdx = rawActiveIdx >= 0 ? rawActiveIdx : _waypoints.length - 1;
        }

        // Terapkan status sinkron ke seluruh waypoint yang dirender di peta
        final displayWaypoints = List<MissionWaypoint>.generate(
          _waypoints.length,
          (i) {
            final syncedStatus = i < targetIdx
                ? WaypointStatus.completed
                : (i == targetIdx
                    ? WaypointStatus.active
                    : WaypointStatus.pending);
            return _waypoints[i].copyWith(status: syncedStatus);
          },
        );

        final totalWp = displayWaypoints.isNotEmpty
            ? displayWaypoints.length
            : ((s.mission.totalWp != null && s.mission.totalWp! > 0)
                ? s.mission.totalWp!
                : 8);
        final currentWp = displayWaypoints.isNotEmpty ? targetIdx + 1 : 1;
        final targetWp =
            displayWaypoints.isNotEmpty ? displayWaypoints[targetIdx] : null;
        final targetWpCode = targetWp?.code ??
            'WP-${currentWp.toString().padLeft(2, '0')}';

        const distCalc = Distance();
        final nextDistM = s.mission.wpDistanceM?.round() ??
            (targetWp != null
                ? distCalc(uavPoint, targetWp.point).round()
                : 42);

        // Split route into completed/active (red dashed) and ahead (gray dashed)
        final completedPoints = <LatLng>[
          if (displayWaypoints.isNotEmpty) _homeBase,
          for (var i = 0; i <= targetIdx && i < displayWaypoints.length; i++)
            displayWaypoints[i].point,
        ];
        final remainingPoints = <LatLng>[
          if (targetIdx < displayWaypoints.length)
            displayWaypoints[targetIdx].point,
          for (var i = targetIdx + 1; i < displayWaypoints.length; i++)
            displayWaypoints[i].point,
        ];

        final bottomSafe = MediaQuery.of(context).padding.bottom;

        return ColoredBox(
          color: AppColors.canvas,
          child: Stack(
            fit: StackFit.expand,
            children: [
              // 1. Full-Bleed Map Canvas
              Positioned.fill(
                child: FlutterMap(
                  mapController: _mapController,
                  options: MapOptions(
                    initialCenter: uavPoint,
                    initialZoom: _zoom,
                    initialCameraFit: _routeCameraFit(uavPoint),
                    minZoom: 12,
                    maxZoom: 19,
                    backgroundColor: AppColors.canvas,
                    onTap: _handleMapTap,
                    onMapReady: () {
                      _mapReady = true;
                      WidgetsBinding.instance.addPostFrameCallback((_) {
                        if (mounted && _mapReady) {
                          _fitRoute();
                        }
                      });
                    },
                    onPositionChanged: (camera, _) {
                      _zoom = camera.zoom;
                    },
                  ),
                  children: [
                    if (_satelliteMode)
                      TileLayer(
                        key: const ValueKey('satellite-tiles'),
                        urlTemplate:
                            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
                        userAgentPackageName: 'com.astraversa.command_center',
                      )
                    else
                      TileLayer(
                        key: const ValueKey('dark-mono-tiles'),
                        urlTemplate:
                            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                        userAgentPackageName: 'com.astraversa.command_center',
                        tileBuilder: (context, tileWidget, tile) =>
                            ColorFiltered(
                          colorFilter:
                              const ColorFilter.matrix(_darkMonoMatrix),
                          child: tileWidget,
                        ),
                      ),

                    // Remaining route ahead (dashed light gray)
                    if (remainingPoints.length > 1)
                      PolylineLayer(
                        polylines: [
                          Polyline(
                            points: remainingPoints,
                            strokeWidth: 1.8,
                            color: const Color(0xFF71717A),
                            pattern: StrokePattern.dashed(
                              segments: const [5, 5],
                            ),
                          ),
                        ],
                      ),

                    // Active / completed route (dashed red #E52429)
                    if (completedPoints.length > 1)
                      PolylineLayer(
                        polylines: [
                          Polyline(
                            points: completedPoints,
                            strokeWidth: 2.2,
                            color: AppColors.accentRed,
                            pattern: StrokePattern.dashed(
                              segments: const [6, 4],
                            ),
                          ),
                        ],
                      ),

                    // Home Base, Waypoints, and UAV markers
                    MarkerLayer(
                      markers: [
                        // Home Base (H)
                        const Marker(
                          point: _homeBase,
                          width: 24,
                          height: 24,
                          child: _HomeBaseMarker(),
                        ),
                        // Waypoints (status sinkron dengan target dock)
                        for (final wp in displayWaypoints)
                          Marker(
                            point: wp.point,
                            width: 56,
                            height: 42,
                            child: _WaypointPin(waypoint: wp),
                          ),
                        // UAV directional white triangle (no floating popup box)
                        Marker(
                          point: uavPoint,
                          width: 24,
                          height: 24,
                          alignment: Alignment.center,
                          child: _MapUavArrow(headingDeg: headingDeg),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              // 2. Floating Top Chrome (Header + Telemetry Strip + Edit Banner)
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    DotwaveHeader(
                      title: 'PETA',
                      subtitle: 'DRN-01 \u2022 ITENAS',
                      ready: connected || !p.loading,
                      onMenu: widget.onOpenMenu,
                      floating: true,
                    ),
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 2, 16, 0),
                      child: MapTelemetryStrip(
                        altText: '${altM.toStringAsFixed(1)}m',
                        spdText: '${spdMps.toStringAsFixed(1)} m/s',
                        batText: '${battery.percent.round()}%',
                        seedText: '$seedRemaining',
                      ),
                    ),
                    if (_editMode)
                      Padding(
                        padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.focalCardSurface,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: AppColors.accentRed,
                              width: 1,
                            ),
                          ),
                          child: Row(
                            children: [
                              const Icon(
                                Icons.touch_app_outlined,
                                size: 14,
                                color: AppColors.accentRed,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'MODE EDIT AKTIF \u2022 Tap peta untuk tambah waypoint',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: AppTextStyles.mono(
                                    color: AppColors.textPrimary,
                                    size: 9.5,
                                    weight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
              ),

              // 3. Bottom Stack: Legend (left), Control Rail (right), Command Dock (bottom)
              Positioned(
                left: 16,
                right: 16,
                bottom: bottomSafe + 12,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const IgnorePointer(child: MapTacticalLegend()),
                        MapControlRail(
                          satelliteMode: _satelliteMode,
                          editMode: _editMode,
                          onToggleLayer: () =>
                              setState(() => _satelliteMode = !_satelliteMode),
                          onToggleEdit: () =>
                              setState(() => _editMode = !_editMode),
                          onZoomIn: () => _changeZoom(1),
                          onZoomOut: () => _changeZoom(-1),
                          onRecenter: _handleRecenter,
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    MapCommandDock(
                      routeLabel: 'ROUTE #04',
                      currentWp: currentWp,
                      totalWp: totalWp,
                      nextWpCode: targetWpCode,
                      distanceMeters: nextDistM,
                      missionRunning: _missionRunning,
                      dropBusy: _dropBusy,
                      onOpenWaypoints: _openWaypointSheet,
                      onToggleMission: _toggleMission,
                      onDropConfirmed: _executeDrop,
                      onStop: _executeStop,
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _HomeBaseMarker extends StatelessWidget {
  const _HomeBaseMarker();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 22,
      height: 22,
      decoration: BoxDecoration(
        color: AppColors.canvas.withValues(alpha: 0.90),
        shape: BoxShape.circle,
        border: Border.all(color: AppColors.textPrimary, width: 1.4),
      ),
      alignment: Alignment.center,
      child: Text(
        'H',
        style: AppTextStyles.mono(
          color: AppColors.textPrimary,
          size: 9.5,
          weight: FontWeight.w700,
          letterSpacing: 0,
          height: 1.0,
        ),
      ),
    );
  }
}

class _WaypointPin extends StatelessWidget {
  const _WaypointPin({required this.waypoint});

  final MissionWaypoint waypoint;

  @override
  Widget build(BuildContext context) {
    final Widget dot;
    switch (waypoint.status) {
      case WaypointStatus.completed:
        dot = Container(
          width: 9,
          height: 9,
          decoration: BoxDecoration(
            color: AppColors.statusSafe,
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.canvas, width: 1.2),
          ),
        );
      case WaypointStatus.active:
        dot = Container(
          width: 14,
          height: 14,
          decoration: BoxDecoration(
            color: AppColors.accentRed.withValues(alpha: 0.24),
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.accentRed, width: 1.3),
          ),
          alignment: Alignment.center,
          child: Container(
            width: 6,
            height: 6,
            decoration: const BoxDecoration(
              color: AppColors.accentRed,
              shape: BoxShape.circle,
            ),
          ),
        );
      case WaypointStatus.pending:
        dot = Container(
          width: 9,
          height: 9,
          decoration: BoxDecoration(
            color: AppColors.canvas.withValues(alpha: 0.85),
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.textSecondary, width: 1.4),
          ),
        );
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        dot,
        const SizedBox(height: 2),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1.2),
          decoration: BoxDecoration(
            color: AppColors.canvas.withValues(alpha: 0.84),
            borderRadius: BorderRadius.circular(3),
            border: Border.all(
              color: waypoint.status == WaypointStatus.active
                  ? AppColors.accentRed.withValues(alpha: 0.45)
                  : AppColors.cardBorder,
              width: 0.6,
            ),
          ),
          child: Text(
            waypoint.code,
            style: AppTextStyles.mono(
              color: waypoint.status == WaypointStatus.active
                  ? AppColors.textPrimary
                  : AppColors.textSecondary,
              size: 8.5,
              weight: FontWeight.w600,
              letterSpacing: 0.2,
              height: 1.0,
            ),
          ),
        ),
      ],
    );
  }
}

class _MapUavArrow extends StatelessWidget {
  const _MapUavArrow({required this.headingDeg});

  final double headingDeg;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Transform.rotate(
        angle: headingDeg * math.pi / 180,
        child: const CustomPaint(
          size: Size(17, 17),
          painter: _MapTrianglePainter(),
        ),
      ),
    );
  }
}

class _MapTrianglePainter extends CustomPainter {
  const _MapTrianglePainter();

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
        ..color = AppColors.canvas.withValues(alpha: 0.90)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0
        ..strokeJoin = StrokeJoin.round,
    );
    canvas.drawPath(path, Paint()..color = AppColors.textPrimary);
  }

  @override
  bool shouldRepaint(covariant _MapTrianglePainter oldDelegate) => false;
}
