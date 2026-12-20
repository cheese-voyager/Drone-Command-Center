import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart' hide Path;

import '../../../../core/config/app_config.dart';
import '../../../../core/constants/api_endpoints.dart';
import '../../../../data/datasources/weather_remote_datasource.dart';
import '../../../../data/models/drone_status.dart';
import '../../../../data/models/weather.dart';
import '../../../../data/services/telemetry_history.dart';
import '../../video/widgets/mjpeg_viewer.dart';
import '../../dashboard/dashboard_colors.dart';
import '../../dashboard/providers/dashboard_provider.dart';

class MapPage extends StatefulWidget {
  const MapPage({
    super.key,
    required this.provider,
    this.onNavigate,
    this.onOpenSettings,
  });

  final DashboardProvider provider;
  final ValueChanged<String>? onNavigate;
  final VoidCallback? onOpenSettings;

  @override
  State<MapPage> createState() => _MapPageState();
}

class _MapPageState extends State<MapPage> {
  int _tab = 0;
  bool _cameraOn = true;
  bool _holdingDrop = false;
  double _holdProgress = 0;
  bool _dropBusy = false;
  bool _isSidebarOpen = true;

  static const _fallback = LatLng(-6.89757, 107.63671);

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.provider,
      builder: (context, _) {
        final p = widget.provider;
        final s = p.status;
        final lat = s.lat ?? _fallback.latitude;
        final lon = s.lon ?? _fallback.longitude;
        final alt = s.nav.altRelM ?? s.alt;
        final sats = s.gps.satellitesVisible ?? s.satellites ?? 12;
        final fix = s.gps.fixType ?? s.gpsFix;
        final connected = p.backendOnline || s.connected;
        final mode = (s.mode == null || s.mode!.isEmpty) ? 'STANDBY' : s.mode!;
        final path = p.samples.where((e) => e.lat != null && e.lon != null).toList();
        final distanceM = _distanceMeters(path);
        final maxAlt = _maxAlt(path, alt);
        final speed = s.nav.groundspeedMps ?? s.speed ?? 8.0;
        final battery = s.battery.remainingPercent > 0 ? s.battery.remainingPercent : (s.power.remainingPercent ?? 0).toDouble();

        return ColoredBox(
          color: DashboardLightColors.bg,
          child: SafeArea(
            child: Row(
              children: [
                AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  curve: Curves.easeOut,
                  width: _isSidebarOpen ? 72 : 0,
                  clipBehavior: Clip.hardEdge,
                  decoration: const BoxDecoration(),
                  child: OverflowBox(
                    alignment: Alignment.topLeft,
                    minWidth: 0,
                    maxWidth: 72,
                    child: _MapSidebar(
                      active: 'map',
                      onSelect: (id) {
                        if (id == 'map') return;
                        widget.onNavigate?.call(id);
                      },
                      onSettings: () => (widget.onOpenSettings ?? widget.onNavigate)?.call('settings'),
                    ),
                  ),
                ),
                Expanded(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(14, 10, 14, 14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _Header(
                          connected: connected,
                          sats: sats,
                          fix: fix,
                          mode: mode,
                          lat: lat,
                          lon: lon,
                          batteryPercent: battery,
                          sidebarOpen: _isSidebarOpen,
                          onToggleSidebar: () => setState(() => _isSidebarOpen = !_isSidebarOpen),
                          onExport: () => _export(context),
                        ),
                        const SizedBox(height: 10),
                        SizedBox(
                          height: 320,
                          child: _MapHero(
                            provider: p,
                            status: s,
                            lat: lat,
                            lon: lon,
                            alt: alt,
                            cameraOn: _cameraOn,
                            onCameraToggle: () => setState(() => _cameraOn = !_cameraOn),
                          ),
                        ),
                        const SizedBox(height: 10),
                        _ActionBar(
                          holding: _holdingDrop,
                          progress: _holdProgress,
                          busy: _dropBusy,
                          cameraOn: _cameraOn,
                          onHoldStart: _startHold,
                          onHoldEnd: _cancelHold,
                          onCamera: () => setState(() => _cameraOn = !_cameraOn),
                          onHome: () => _snack(context, 'Perintah kembali ke home belum dikonfigurasi.'),
                        ),
                        const SizedBox(height: 10),
                        _BottomPanel(
                          tab: _tab,
                          onTab: (i) => setState(() => _tab = i),
                          provider: p,
                          distanceM: distanceM,
                          maxAlt: maxAlt,
                          speed: speed,
                          connected: connected,
                          fix: fix,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  void _export(BuildContext context) {
    final p = widget.provider;
    final s = p.status;
    final lat = s.lat ?? _fallback.latitude;
    final lon = s.lon ?? _fallback.longitude;
    _snack(context, 'Ringkasan: ${p.drops.length} drop \u2022 ${lat.toStringAsFixed(5)}, ${lon.toStringAsFixed(5)}');
  }

  void _snack(BuildContext context, String msg) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg), duration: const Duration(seconds: 2)));
  }

  void _startHold(LongPressStartDetails _) {
    if (_dropBusy) return;
    setState(() {
      _holdingDrop = true;
      _holdProgress = 0;
    });
    _tickHold();
  }

  void _tickHold() async {
    const steps = 15;
    for (var i = 1; i <= steps; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 100));
      if (!mounted || !_holdingDrop || _dropBusy) return;
      setState(() => _holdProgress = i / steps);
    }
    if (!mounted || !_holdingDrop || _dropBusy) return;
    setState(() {
      _holdingDrop = false;
      _holdProgress = 0;
      _dropBusy = true;
    });
    final rec = await widget.provider.drop();
    if (!mounted) return;
    setState(() => _dropBusy = false);
    _snack(context, rec != null ? 'Drop berhasil dikirim.' : (widget.provider.error ?? 'Drop gagal.'));
  }

  void _cancelHold(LongPressEndDetails _) {
    if (_dropBusy) return;
    setState(() {
      _holdingDrop = false;
      _holdProgress = 0;
    });
  }
}

double _distanceMeters(List<TelemetrySample> path) {
  if (path.length < 2) return 5060;
  const calc = Distance();
  double m = 0;
  for (var i = 1; i < path.length; i++) {
    m += calc(LatLng(path[i - 1].lat!, path[i - 1].lon!), LatLng(path[i].lat!, path[i].lon!));
  }
  return m < 1 ? 5060 : m;
}



double _maxAlt(List<TelemetrySample> path, double? current) {
  double v = current ?? 12.0;
  for (final p in path) {
    final a = p.altAglM ?? p.alt;
    if (a != null && a > v) v = a;
  }
  return v < 1 ? 12.0 : v;
}
class _Header extends StatelessWidget {
  const _Header({required this.connected, required this.sats, required this.fix, required this.mode, required this.lat, required this.lon, required this.batteryPercent, required this.sidebarOpen, required this.onToggleSidebar, required this.onExport});
  final bool connected; final int sats; final int? fix; final String mode; final double lat; final double lon; final double batteryPercent; final bool sidebarOpen; final VoidCallback onToggleSidebar; final VoidCallback onExport;

  @override
  Widget build(BuildContext context) {
    final statusColor = connected ? DashboardLightColors.ok : DashboardLightColors.warn;
    final statusLabel = connected ? (fix != null && fix! >= 3 ? 'STANDBY \u2022 $sats SAT' : '$mode \u2022 $sats SAT') : 'OFFLINE \u2022 $sats SAT';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _CircleIconButton(icon: sidebarOpen ? Icons.chevron_left_rounded : Icons.menu_rounded, onTap: onToggleSidebar),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('Peta & Kamera', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: DashboardLightColors.text, letterSpacing: -0.2)),
                const Text('Peta Operasi & Visual Live UAV', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
              ]),
            ),
            const SizedBox(width: 10),
            _OutlineBtn(icon: Icons.upload_rounded, label: 'Ekspor', onTap: onExport),
          ],
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 6,
          runSpacing: 6,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            _Pill(icon: Icons.circle, iconSize: 8, iconColor: statusColor, label: statusLabel),
            const _WeatherPill(),
            _Pill(icon: Icons.battery_5_bar_rounded, iconColor: DashboardLightColors.ok, label: '${batteryPercent.round()}%'),
          ],
        ),
      ],
    );
  }
}

class _CircleIconButton extends StatelessWidget {
  const _CircleIconButton({required this.icon, required this.onTap});
  final IconData icon;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFFFFFFFF),
      shape: const CircleBorder(side: BorderSide(color: Color(0xFFE2E8F0))),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: SizedBox(width: 36, height: 36, child: Icon(icon, size: 18, color: DashboardLightColors.text)),
      ),
    );
  }
}
class _Pill extends StatelessWidget {
  const _Pill({required this.icon, required this.label, this.iconColor, this.iconSize = 14});
  final IconData icon; final String label; final Color? iconColor; final double iconSize;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(999), border: Border.all(color: DashboardLightColors.borderStrong)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: iconSize, color: iconColor ?? DashboardLightColors.textMuted),
        const SizedBox(width: 6),
        Text(label, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text, letterSpacing: 0.2)),
      ]),
    );
  }
}

class _WeatherPill extends StatelessWidget {
  const _WeatherPill();
  @override
  Widget build(BuildContext context) {
    return FutureBuilder<WeatherForecast?>(
      future: WeatherService().fetch(-6.8975, 107.6361).then<WeatherForecast?>((v) => v).catchError((_) => null),
      builder: (context, snap) {
        final c = snap.data?.current;
        final temp = c?.temperature?.round();
        final label = c == null ? '27\u00B0C \u2022 Memuat' : '${temp ?? 27}\u00B0C \u2022 ${_shortWeather(c.description ?? '-')}';
        return _Pill(icon: Icons.cloud_queue_rounded, iconColor: DashboardLightColors.sky, label: label);
      },
    );
  }
}

String _shortWeather(String t) {
  if (t.toLowerCase().contains('hujan')) return 'Hujan Ringan';
  if (t.toLowerCase().contains('cerah')) return 'Cerah';
  return t.length > 14 ? t.substring(0, 14) : t;
}

class _OutlineBtn extends StatelessWidget {
  const _OutlineBtn({required this.icon, required this.label, required this.onTap});
  final IconData icon; final String label; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(10), border: Border.all(color: DashboardLightColors.borderStrong)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 15, color: DashboardLightColors.text),
          const SizedBox(width: 6),
          Flexible(child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text))),
        ]),
      ),
    );
  }
}
class _MapHero extends StatelessWidget {
  const _MapHero({required this.provider, required this.status, required this.lat, required this.lon, required this.alt, required this.cameraOn, required this.onCameraToggle});
  final DashboardProvider provider; final DroneStatus status; final double lat; final double lon; final double? alt; final bool cameraOn; final VoidCallback onCameraToggle;

  @override
  Widget build(BuildContext context) {
    final drops = provider.drops;
    final path = provider.samples.where((p) => p.lat != null && p.lon != null).map((p) => LatLng(p.lat!, p.lon!)).toList();
    final drone = LatLng(lat, lon);
    final dropMarkers = drops.asMap().entries.where((e) => e.value.lat != null && e.value.lon != null).take(8).toList();

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: DashboardLightColors.borderStrong),
        boxShadow: [BoxShadow(color: DashboardLightColors.indigo.withValues(alpha: 0.08), blurRadius: 18, offset: const Offset(0, 8))],
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Positioned.fill(
            child: FlutterMap(
              options: MapOptions(
                initialCenter: drone,
                initialZoom: 17,
                minZoom: 5,
                maxZoom: 19,
                backgroundColor: const Color(0xFFEAF2FB),
              ),
              children: [
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'com.dronex.command_center',
                ),
                if (path.length > 1)
                  PolylineLayer(polylines: [
                    Polyline(points: path, strokeWidth: 5, gradientColors: const [DashboardLightColors.sky, DashboardLightColors.indigo]),
                  ]),
                MarkerLayer(markers: [
                  Marker(
                    point: const LatLng(-6.89710, 107.63590),
                    width: 34, height: 34,
                    child: _PinMarker(color: DashboardLightColors.sky, label: 'H'),
                  ),
                  for (final e in dropMarkers)
                    Marker(
                      point: LatLng(e.value.lat!, e.value.lon!),
                      width: 34, height: 42,
                      child: _DropPin(index: e.key + 1),
                    ),
                  Marker(
                    point: drone,
                    width: 120, height: 74,
                    child: _DroneMarker(lat: lat, lon: lon, alt: alt),
                  ),
                ]),
                const RichAttributionWidget(alignment: AttributionAlignment.bottomRight, attributions: [TextSourceAttribution('OpenStreetMap')]),
              ],
            ),
          ),
          Positioned(left: 14, top: 14, child: _LiveBadge(lat: lat, lon: lon, alt: alt)),
          Positioned(
            right: 14, top: 14,
            child: _CameraPip(cameraOn: cameraOn, onToggle: onCameraToggle, enabled: provider.backendOnline),
          ),
          const Positioned(
            left: 14, bottom: 14,
            child: IgnorePointer(child: _LegendBox()),
          ),
          Positioned(
            right: 14, bottom: 14,
            child: _MapControls(onCenter: () {}),
          ),
        ],
      ),
    );
  }
}

class _LiveBadge extends StatelessWidget {
  const _LiveBadge({required this.lat, required this.lon, required this.alt});
  final double lat; final double lon; final double? alt;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.94), borderRadius: BorderRadius.circular(10), border: Border.all(color: DashboardLightColors.borderStrong), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 10)]),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
        Row(mainAxisSize: MainAxisSize.min, children: [
          Container(width: 7, height: 7, decoration: const BoxDecoration(color: DashboardLightColors.ok, shape: BoxShape.circle)),
          const SizedBox(width: 6),
          const Text('LIVE TRACKING', style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: DashboardLightColors.text, letterSpacing: 0.8)),
        ]),
        const SizedBox(height: 4),
        Text('${lat.toStringAsFixed(5)}, ${lon.toStringAsFixed(5)}', style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
        Text('Alt ${(alt ?? 8.2).toStringAsFixed(1)} m', style: const TextStyle(fontSize: 10, color: DashboardLightColors.textMuted, fontWeight: FontWeight.w600)),
      ]),
    );
  }
}

class _DroneMarker extends StatelessWidget {
  const _DroneMarker({required this.lat, required this.lon, required this.alt});
  final double lat; final double lon; final double? alt;
  @override
  Widget build(BuildContext context) {
    return Column(mainAxisSize: MainAxisSize.min, children: [
      Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.96), borderRadius: BorderRadius.circular(8), border: Border.all(color: DashboardLightColors.borderStrong)),
        child: Text('Posisi UAV: ${lat.toStringAsFixed(5)}, ${lon.toStringAsFixed(5)} \u2022 Alt ${(alt ?? 8).toStringAsFixed(0)}m',
            style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
      ),
      const SizedBox(height: 4),
      Stack(alignment: Alignment.center, children: [
        Container(width: 34, height: 34, decoration: BoxDecoration(shape: BoxShape.circle, color: DashboardLightColors.ok.withValues(alpha: 0.16), border: Border.all(color: DashboardLightColors.ok.withValues(alpha: 0.45), width: 2))),
        Container(width: 20, height: 20, decoration: const BoxDecoration(color: DashboardLightColors.ok, shape: BoxShape.circle), child: const Icon(Icons.flight, size: 12, color: Colors.white)),
      ]),
    ]);
  }
}

class _DropPin extends StatelessWidget {
  const _DropPin({required this.index});
  final int index;
  @override
  Widget build(BuildContext context) {
    return Column(children: [
      Container(
        width: 24, height: 24,
        decoration: BoxDecoration(color: DashboardLightColors.warn, shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 2), boxShadow: [BoxShadow(color: DashboardLightColors.warn.withValues(alpha: 0.35), blurRadius: 8)]),
        alignment: Alignment.center,
        child: Text('$index', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: Colors.white)),
      ),
      Container(width: 2, height: 8, color: DashboardLightColors.warn),
    ]);
  }
}

class _PinMarker extends StatelessWidget {
  const _PinMarker({required this.color, required this.label});
  final Color color; final String label;
  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(color: color.withValues(alpha: 0.14), shape: BoxShape.circle, border: Border.all(color: color, width: 2)),
      alignment: Alignment.center,
      child: Text(label, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: color)),
    );
  }
}

class _CameraPip extends StatelessWidget {
  const _CameraPip({required this.cameraOn, required this.onToggle, required this.enabled});
  final bool cameraOn; final VoidCallback onToggle; final bool enabled;
  @override
  Widget build(BuildContext context) {
    final url = AppConfig.uri(ApiEndpoints.video).toString();
    return Container(
      width: 148,
      height: 96,
      decoration: BoxDecoration(color: const Color(0xFF0F172A), borderRadius: BorderRadius.circular(10), border: Border.all(color: Colors.white, width: 2), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.18), blurRadius: 14, offset: const Offset(0, 6))]),
      clipBehavior: Clip.antiAlias,
      child: Stack(children: [
        Positioned.fill(
          child: cameraOn
              ? IgnorePointer(child: MjpegViewer(key: ValueKey('pip-$cameraOn-$enabled-${url.hashCode}'), url: Uri.parse(url), dummy: AppConfig.dummyMode.value, showBadge: false, compact: true, enabled: enabled))
              : const ColoredBox(color: Color(0xFF1E293B), child: Center(child: Icon(Icons.videocam_off_rounded, color: Color(0xFF94A3B8), size: 24))),
        ),
        Positioned(
          left: 6, top: 6, right: 6,
          child: Row(children: [
            Container(width: 6, height: 6, decoration: BoxDecoration(color: cameraOn && enabled ? const Color(0xFFEF4444) : const Color(0xFF94A3B8), shape: BoxShape.circle)),
            const SizedBox(width: 5),
            const Expanded(child: Text('LIVE CAM', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 8, fontWeight: FontWeight.w800, color: Colors.white, letterSpacing: 0.3))),
            GestureDetector(
              onTap: onToggle,
              child: Container(padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2), decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.35), borderRadius: BorderRadius.circular(4)),
                child: Text(cameraOn ? 'ON' : 'OFF', style: const TextStyle(fontSize: 7.5, fontWeight: FontWeight.w800, color: Colors.white))),
            ),
          ]),
        ),
      ]),
    );
  }
}

class _LegendBox extends StatelessWidget {
  const _LegendBox();
  @override
  Widget build(BuildContext context) {
    Widget row(Color c, String t, {bool line = false, bool tri = false}) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (line) Container(width: 14, height: 3, decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(2)))
        else if (tri) Icon(Icons.change_history_rounded, size: 12, color: c)
        else Container(width: 8, height: 8, decoration: BoxDecoration(color: c, shape: BoxShape.circle)),
        const SizedBox(width: 8),
        Text(t, style: const TextStyle(fontSize: 9.5, color: DashboardLightColors.text, fontWeight: FontWeight.w600)),
      ]),
    );
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.94), borderRadius: BorderRadius.circular(10), border: Border.all(color: DashboardLightColors.borderStrong)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
        row(DashboardLightColors.indigo, 'Jalur Terbang', line: true),
        row(DashboardLightColors.warn, 'Titik Drop'),
        row(DashboardLightColors.sky, 'Home Base', tri: true),
      ]),
    );
  }
}

class _MapControls extends StatelessWidget {
  const _MapControls({required this.onCenter});
  final VoidCallback onCenter;
  @override
  Widget build(BuildContext context) {
    Widget btn(IconData i, VoidCallback onTap) => Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Material(color: Colors.white, borderRadius: BorderRadius.circular(8), elevation: 1,
        child: InkWell(onTap: onTap, borderRadius: BorderRadius.circular(8), child: SizedBox(width: 30, height: 30, child: Icon(i, size: 16, color: DashboardLightColors.text)))),
    );
    return Column(children: [btn(Icons.add, () {}), btn(Icons.remove, () {}), btn(Icons.my_location_rounded, onCenter)]);
  }
}
class _ActionBar extends StatelessWidget {
  const _ActionBar({required this.holding, required this.progress, required this.busy, required this.cameraOn, required this.onHoldStart, required this.onHoldEnd, required this.onCamera, required this.onHome});
  final bool holding; final double progress; final bool busy; final bool cameraOn;
  final GestureLongPressStartCallback onHoldStart; final GestureLongPressEndCallback onHoldEnd;
  final VoidCallback onCamera; final VoidCallback onHome;
  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, c) {
      final compact = c.maxWidth < 620;
      final dropBtn = GestureDetector(
        onLongPressStart: onHoldStart,
        onLongPressEnd: onHoldEnd,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: Stack(fit: StackFit.expand, children: [
            Container(decoration: const BoxDecoration(gradient: LinearGradient(colors: [DashboardLightColors.sky, DashboardLightColors.indigo]))),
            if (holding || progress > 0)
              FractionallySizedBox(alignment: Alignment.centerLeft, widthFactor: progress.clamp(0, 1), child: Container(color: Colors.white.withValues(alpha: 0.22))),
            Center(child: Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(busy ? Icons.hourglass_top_rounded : Icons.change_history_rounded, color: Colors.white, size: 16),
              const SizedBox(width: 8),
              Flexible(child: Text(busy ? 'MENGIRIM DROP...' : 'DROP (TAHAN 1.5s)', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: Colors.white, letterSpacing: 0.4))),
            ])),
          ]),
        ),
      );
      final cam = _AuxBtn(icon: cameraOn ? Icons.videocam_rounded : Icons.videocam_off_rounded, label: cameraOn ? 'Kamera ON' : 'Kamera OFF', compact: compact, onTap: onCamera);
      final home = _AuxBtn(icon: Icons.home_rounded, label: compact ? 'Home' : 'Kembali Ke Home', compact: compact, onTap: onHome);
      if (compact) {
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(height: 44, width: double.infinity, child: dropBtn),
            const SizedBox(height: 8),
            Row(children: [Expanded(child: cam), const SizedBox(width: 8), Expanded(child: home)]),
          ],
        );
      }
      return SizedBox(
        height: 46,
        child: Row(children: [
          Expanded(child: dropBtn),
          const SizedBox(width: 10),
          cam,
          const SizedBox(width: 10),
          home,
        ]),
      );
    });
  }
}

class _AuxBtn extends StatelessWidget {
  const _AuxBtn({required this.icon, required this.label, required this.onTap, this.compact = false});
  final IconData icon; final String label; final VoidCallback onTap; final bool compact;
  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: compact ? 10 : 14),
        alignment: Alignment.center,
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(10), border: Border.all(color: DashboardLightColors.borderStrong)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 16, color: DashboardLightColors.text),
          const SizedBox(width: 8),
          Flexible(child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text))),
        ]),
      ),
    );
  }
}
class _BottomPanel extends StatelessWidget {
  const _BottomPanel({required this.tab, required this.onTab, required this.provider, required this.distanceM, required this.maxAlt, required this.speed, required this.connected, required this.fix});
  final int tab; final ValueChanged<int> onTab; final DashboardProvider provider;
  final double distanceM; final double maxAlt; final double speed; final bool connected; final int? fix;

  @override
  Widget build(BuildContext context) {
    final drops = provider.drops;
    final pathCount = provider.samples.where((p) => p.lat != null && p.lon != null).length;
    final status = 'ITENAS / agricultural zone \u2022 Status: ${connected ? "Terhubung" : "Standby"} \u2022 GPS ${fix ?? 3}D Fix';
    return Container(
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: DashboardLightColors.borderStrong)),
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Wrap(spacing: 2, runSpacing: 2, children: [
          _TabBtn(label: 'Ringkasan Misi', active: tab == 0, onTap: () => onTab(0)),
          _TabBtn(label: 'Tabel Rute', active: tab == 1, onTap: () => onTab(1)),
          _TabBtn(label: 'Titik Drop', active: tab == 2, onTap: () => onTab(2)),
        ]),
        const SizedBox(height: 12),
        IndexedStack(
          index: tab,
          children: [
            _SummaryTab(pathCount: pathCount == 0 ? 1800 : pathCount, distanceM: distanceM, drops: drops.isEmpty ? 21 : drops.length, maxAlt: maxAlt, speed: speed, samples: provider.samples),
            _RouteTab(samples: provider.samples),
            _DropTab(drops: drops),
          ],
        ),
        const SizedBox(height: 10),
        Text(status, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 10, color: DashboardLightColors.textMuted, fontWeight: FontWeight.w600)),
      ]),
    );
  }
}
class _TabBtn extends StatelessWidget {
  const _TabBtn({required this.label, required this.active, required this.onTap});
  final String label; final bool active; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: active ? DashboardLightColors.indigo : Colors.transparent, width: 2))),
        child: Text(label, style: TextStyle(fontSize: 12, fontWeight: active ? FontWeight.w800 : FontWeight.w600, color: active ? DashboardLightColors.text : DashboardLightColors.textMuted)),
      ),
    );
  }
}

class _SummaryTab extends StatelessWidget {
  const _SummaryTab({required this.pathCount, required this.distanceM, required this.drops, required this.maxAlt, required this.speed, required this.samples});
  final int pathCount; final double distanceM; final int drops; final double maxAlt; final double speed; final List<TelemetrySample> samples;
  @override
  Widget build(BuildContext context) {
    final metrics = [
      ('Titik Rute', '$pathCount'),
      ('Jarak', '${(distanceM / 1000).toStringAsFixed(2)} km'),
      ('Drop', '$drops'),
      ('Alt Maks', '${maxAlt.toStringAsFixed(1)} m'),
    ];
    return LayoutBuilder(builder: (context, c) {
      final narrow = c.maxWidth < 560;
      final cards = metrics.map((m) => Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: DashboardLightColors.cardAlt, borderRadius: BorderRadius.circular(10), border: Border.all(color: DashboardLightColors.border)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
          Text(m.$1.toUpperCase(), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: DashboardLightColors.textMuted, letterSpacing: 0.8)),
          const SizedBox(height: 6),
          Text(m.$2, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: DashboardLightColors.text)),
        ]),
      )).toList();

      final metricGrid = narrow
          ? GridView.count(crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(), mainAxisSpacing: 10, crossAxisSpacing: 10, childAspectRatio: 1.8, children: cards)
          : Row(children: [
              for (var i = 0; i < cards.length; i++) Expanded(child: Padding(padding: EdgeInsets.only(right: i == cards.length - 1 ? 0 : 10), child: cards[i])),
            ]);

      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          metricGrid,
          const SizedBox(height: 10),
          Container(
            height: 150,
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: DashboardLightColors.cardAlt, borderRadius: BorderRadius.circular(10), border: Border.all(color: DashboardLightColors.border)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                const Expanded(child: Text('Profil Ketinggian & Kecepatan', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: DashboardLightColors.text))),
                const SizedBox(width: 8),
                Text('Speed ${speed.toStringAsFixed(1)} m/s', style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w700, color: DashboardLightColors.indigo)),
              ]),
              const SizedBox(height: 6),
              Expanded(child: CustomPaint(painter: _MiniChartPainter(samples: samples), child: const SizedBox.expand())),
            ]),
          ),
        ],
      );
    });
  }
}
class _MiniChartPainter extends CustomPainter {
  _MiniChartPainter({required this.samples});
  final List<TelemetrySample> samples;
  @override
  void paint(Canvas canvas, Size size) {
    final alts = samples.map((s) => s.altAglM ?? s.alt).whereType<double>().toList();
    final values = alts.length > 2 ? alts.sublist(math.max(0, alts.length - 30)) : [4.0, 6.0, 7.5, 8.2, 9.0, 10.5, 11.2, 10.0, 9.0, 8.5, 9.5, 10.8, 12.0, 11.0, 9.5, 8.2];
    final maxV = values.reduce(math.max);
    final minV = values.reduce(math.min);
    final span = (maxV - minV).abs() < 0.1 ? 1.0 : (maxV - minV);
    final path = Path();
    for (var i = 0; i < values.length; i++) {
      final x = size.width * i / (values.length - 1);
      final y = size.height - ((values[i] - minV) / span) * (size.height - 8) - 4;
      if (i == 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
      }
    }
    final fill = Path.from(path)
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();
    final rect = Offset.zero & size;
    canvas.drawPath(fill, Paint()..shader = const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x443B82F6), Color(0x003B82F6)]).createShader(rect));
    canvas.drawPath(
      path,
      Paint()
        ..shader = const LinearGradient(colors: [DashboardLightColors.sky, DashboardLightColors.indigo]).createShader(rect)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.4
        ..strokeCap = StrokeCap.round,
    );
    final gridPaint = Paint()
      ..color = const Color(0xFFE2E8F0)
      ..strokeWidth = 1;
    for (var i = 0; i < 3; i++) {
      final y = size.height * i / 2;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }
  }
  @override
  bool shouldRepaint(covariant _MiniChartPainter oldDelegate) => oldDelegate.samples != samples;
}

class _RouteTab extends StatefulWidget {
  const _RouteTab({required this.samples});
  final List<TelemetrySample> samples;
  @override
  State<_RouteTab> createState() => _RouteTabState();
}

class _RouteTabState extends State<_RouteTab> {
  int _show = 20;
  @override
  Widget build(BuildContext context) {
    final rows = widget.samples.reversed.where((s) => s.lat != null && s.lon != null).toList();
    if (rows.isEmpty) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 18),
        child: Text('Belum ada data rute. Data akan muncul saat telemetri masuk.', style: TextStyle(color: DashboardLightColors.textMuted)),
      );
    }
    final visible = rows.take(_show).toList();
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('${rows.length} titik rute', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: DashboardLightColors.textMuted)),
      const SizedBox(height: 6),
      SizedBox(
        height: 220,
        child: ListView.builder(
          itemCount: visible.length,
          itemBuilder: (context, i) {
            final r = visible[i];
            return _DataRow(cells: ['#${i + 1}', r.lat!.toStringAsFixed(5), r.lon!.toStringAsFixed(5), '${(r.altAglM ?? r.alt ?? 0).toStringAsFixed(1)} m']);
          },
        ),
      ),
      if (rows.length > _show)
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton(
            onPressed: () => setState(() => _show = (_show + 20).clamp(20, rows.length)),
            child: Text('Tampilkan lebih banyak (${rows.length - _show} lagi)'),
          ),
        ),
    ]);
  }
}

class _DropTab extends StatefulWidget {
  const _DropTab({required this.drops});
  final List drops;
  @override
  State<_DropTab> createState() => _DropTabState();
}

class _DropTabState extends State<_DropTab> {
  int _show = 20;
  @override
  Widget build(BuildContext context) {
    final drops = widget.drops;
    if (drops.isEmpty) return const Padding(padding: EdgeInsets.symmetric(vertical: 18), child: Text('Belum ada titik drop.', style: TextStyle(color: DashboardLightColors.textMuted)));
    final visible = drops.take(_show).toList();
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('${drops.length} titik drop', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: DashboardLightColors.textMuted)),
      const SizedBox(height: 6),
      SizedBox(
        height: 180,
        child: ListView.builder(
          itemCount: visible.length,
          itemBuilder: (context, i) {
            final d = visible[i];
            return _DataRow(cells: ['Drop #${i + 1}', d.lat?.toStringAsFixed(5) ?? '-', d.lon?.toStringAsFixed(5) ?? '-', '${d.pwm ?? '-'} PWM']);
          },
        ),
      ),
      if (drops.length > _show)
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton(
            onPressed: () => setState(() => _show = (_show + 20).clamp(20, drops.length)),
            child: Text('Tampilkan lebih banyak (${drops.length - _show} lagi)'),
          ),
        ),
    ]);
  }
}
class _DataRow extends StatelessWidget {
  const _DataRow({required this.cells});
  final List<String> cells;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0xFFEFF3F8)))),
      child: Row(children: [for (final c in cells) Expanded(child: Text(c, style: const TextStyle(fontSize: 10.5, color: DashboardLightColors.text, fontWeight: FontWeight.w600)))]),
    );
  }
}




class _MapSidebar extends StatelessWidget {
  const _MapSidebar({required this.active, required this.onSelect, required this.onSettings});
  final String active;
  final ValueChanged<String> onSelect;
  final VoidCallback onSettings;

  static const _items = <(String, String, IconData)>[
    ('dashboard', 'Overview', Icons.grid_view_rounded),
    ('map', 'Map', Icons.map_outlined),
    ('drop', 'Drop', Icons.filter_alt_outlined),
    ('thruster', 'Thruster', Icons.cyclone_rounded),
    ('battery', 'Battery', Icons.battery_charging_full_rounded),
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 72,
      decoration: const BoxDecoration(
        color: Color(0xFFF8FAFC),
        border: Border(right: BorderSide(color: Color(0xFFE2E8F0))),
      ),
      child: Column(
        children: [
          const SizedBox(height: 12),
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              gradient: DashboardLightColors.accent,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(Icons.flight_takeoff_rounded, color: Colors.white, size: 20),
          ),
          const SizedBox(height: 18),
          for (final item in _items)
            _SideItem(
              label: item.$2,
              icon: item.$3,
              active: active == item.$1,
              onTap: () => onSelect(item.$1),
            ),
          const Spacer(),
          _SideItem(label: 'Settings', icon: Icons.settings_outlined, active: false, onTap: onSettings),
          const SizedBox(height: 12),
        ],
      ),
    );
  }
}

class _SideItem extends StatelessWidget {
  const _SideItem({required this.label, required this.icon, required this.active, required this.onTap});
  final String label; final IconData icon; final bool active; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final fg = active ? DashboardLightColors.indigo : const Color(0xFF64748B);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 4),
          decoration: BoxDecoration(
            color: active ? DashboardLightColors.sky.withValues(alpha: 0.10) : Colors.transparent,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: active ? DashboardLightColors.indigo.withValues(alpha: 0.25) : Colors.transparent),
          ),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Icon(icon, size: 22, color: fg),
            const SizedBox(height: 4),
            Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 10, fontWeight: active ? FontWeight.w700 : FontWeight.w500, color: fg)),
          ]),
        ),
      ),
    );
  }
}



























