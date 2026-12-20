import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../data/datasources/weather_remote_datasource.dart';
import '../../../data/models/drop_point.dart';
import '../../../data/models/weather.dart';
import '../../../data/services/telemetry_history.dart';
import '../../preflight/widgets/drone_hero.dart';
import '../../weather/pages/weather_page.dart';
import '../dashboard_colors.dart';
import '../providers/dashboard_provider.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({
    super.key,
    required this.provider,
    this.onOpenMap,
    this.onOpenDrop,
    this.onOpenWeather,
    this.onOpenThruster,
    this.onOpenSettings,
    this.onOpenMenu,
    this.onStop,
    this.onOpenBattery,
  });

  final DashboardProvider provider;
  final VoidCallback? onOpenMap;
  final VoidCallback? onOpenDrop;
  final VoidCallback? onOpenWeather;
  final VoidCallback? onOpenThruster;
  final VoidCallback? onOpenSettings;
  final VoidCallback? onOpenMenu;
  final VoidCallback? onStop;
  final VoidCallback? onOpenBattery;

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  final WeatherService _weatherService = WeatherService();
  Future<WeatherForecast?>? _weatherFuture;
  String? _weatherKey;

  @override
  void dispose() {
    _weatherService.close();
    super.dispose();
  }

  void _ensureWeather(double lat, double lon) {
    final key = '${lat.toStringAsFixed(3)},${lon.toStringAsFixed(3)}';
    if (_weatherKey == key && _weatherFuture != null) return;
    _weatherKey = key;
    _weatherFuture = _weatherService.fetch(lat, lon).then<WeatherForecast?>((v) => v).catchError((_) => null);
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.provider,
      builder: (context, _) {
        final s = widget.provider.status;
        final lat = s.lat;
        final lon = s.lon;
        final hasPos = lat != null && lon != null;
        _ensureWeather(lat ?? -6.8975, lon ?? 107.6361);

        final battery = s.battery.remainingPercent > 0 ? s.battery.remainingPercent : (s.power.remainingPercent ?? 0).toDouble();
        final minutes = s.battery.estimatedMinutesLeft;
        final armed = s.armed;
        final connected = widget.provider.backendOnline || s.connected;
        final seedRemaining = s.seed.remaining;
        final seedDropped = s.seed.dropped;
        final seedLoaded = s.seed.loaded;
        final seedFraction = (seedLoaded > 0 ? seedRemaining / seedLoaded : 0.0).clamp(0.0, 1.0).toDouble();
        final alt = s.nav.altRelM ?? s.alt;
        final spd = s.nav.groundspeedMps ?? s.speed;
        final voltage = s.voltage;
        final current = s.current;
        final power = (voltage != null && current != null) ? voltage * current : null;
        final deltaV = _cellDelta(s.power.cellVoltagesV);
        final fix = s.gps.fixType ?? s.gpsFix;
        final sats = s.gps.satellitesVisible ?? s.satellites;
        final mode = (s.mode == null || s.mode!.isEmpty) ? (armed ? 'GUIDED' : 'STANDBY') : s.mode!;
        final recentDrops = widget.provider.drops.reversed.take(3).toList();
        final pitch = s.pitch;
        final roll = s.roll;
        final heading = s.nav.headingDeg ?? s.yaw;
        final motors = s.motors;

        return Stack(
          fit: StackFit.expand,
          children: [
            const ColoredBox(color: DashboardLightColors.bg),
            Image.asset(
              'assets/images/bg-biru.jpeg',
              fit: BoxFit.cover,
              errorBuilder: (context, error, stack) => const SizedBox.shrink(),
            ),
            Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    DashboardLightColors.bg.withValues(alpha: 0.74),
                    DashboardLightColors.bg.withValues(alpha: 0.86),
                    DashboardLightColors.bg.withValues(alpha: 0.96),
                  ],
                ),
              ),
            ),
            SafeArea(
              bottom: false,
              child: SingleChildScrollView(
                padding: EdgeInsets.fromLTRB(14, 8, 14, MediaQuery.of(context).padding.bottom + 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    FutureBuilder<WeatherForecast?>(
                      future: _weatherFuture,
                      builder: (context, snap) {
                        return _Header(
                          armed: armed,
                          fix: fix,
                          sats: sats,
                          batteryPercent: battery,
                          weatherSlot: snap.data?.current,
                          onMenu: widget.onOpenMenu,
                          onSettings: widget.onOpenSettings,
                        );
                      },
                    ),
                    const SizedBox(height: 8),
                    _HeroSection(lat: lat, lon: lon, armed: armed, mode: mode),
                    const SizedBox(height: 8),
                    _ActionBar(connected: connected, onStart: widget.onOpenDrop, onStop: widget.onStop),
                    const SizedBox(height: 12),
                    LayoutBuilder(builder: (context, c) {
                      final cardH = c.maxWidth < 390 ? 162.0 : 154.0;
                      return Column(children: [
                        Row(children: [
                          Expanded(child: SizedBox(height: cardH, child: _CoreCard(onTap: widget.onOpenMap, child: _RouteCard(lat: lat, lon: lon, hasPos: hasPos, alt: alt, spd: spd)))),
                          const SizedBox(width: 10),
                          Expanded(child: SizedBox(height: cardH, child: _CoreCard(onTap: widget.onOpenDrop, child: _SeedCard(remaining: seedRemaining, dropped: seedDropped, loaded: seedLoaded, fraction: seedFraction)))),
                        ]),
                        const SizedBox(height: 8),
                        Row(children: [
                          Expanded(child: SizedBox(height: cardH, child: _CoreCard(onTap: widget.onOpenWeather, child: FutureBuilder<WeatherForecast?>(future: _weatherFuture, builder: (context, snap) {
                            final slot = snap.data?.current;
                            final risk = assessWeatherRisk(slot);
                            return _WeatherCard(slot: slot, risk: risk, loading: snap.connectionState == ConnectionState.waiting);
                          })))),
                          const SizedBox(width: 10),
                          Expanded(child: SizedBox(height: cardH, child: _CoreCard(onTap: widget.onOpenBattery ?? widget.onOpenThruster, child: _PowerCard(voltage: voltage, current: current, power: power, pct: battery, minutes: minutes, deltaV: deltaV, samples: widget.provider.samples)))),
                        ]),
                      ]);
                    }),
                    const SizedBox(height: 12),
                    const _ScrollDivider(),
                    const SizedBox(height: 12),
                    _SectionCard(
                      title: 'Attitude IMU & Kontrol Motor',
                      subtitle: 'Orientasi UAV & Output Propulsi',
                      child: _ImuMotorSection(pitch: pitch, roll: roll, heading: heading, motors: motors, power: power),
                    ),
                    const SizedBox(height: 8),
                    _SectionCard(
                      title: 'Riwayat Drop Benih',
                      subtitle: '${seedDropped > 0 ? '$seedDropped DATA' : '0 DATA'} • LIVE',
                      trailing: _LinkPill(label: 'Lihat Semua', onTap: widget.onOpenDrop),
                      child: _DropHistorySection(drops: recentDrops),
                    ),
                    const SizedBox(height: 8),
                    _SectionCard(
                      title: 'Area Operasi & Posisi Drone',
                      subtitle: 'ITENAS Bandung Area • Pelacakan Aktif',
                      child: _MapPreview(lat: lat, lon: lon, hasPos: hasPos, onTap: widget.onOpenMap),
                    ),
                  ],
                ),
              ),
            ),
          ],
        );
      },
    );
  }

  static double? _cellDelta(List<double> cells) {
    if (cells.isEmpty) return null;
    return cells.reduce(math.max) - cells.reduce(math.min);
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.armed, required this.fix, required this.sats, required this.batteryPercent, required this.weatherSlot, this.onMenu, this.onSettings});
  final bool armed;
  final int? fix;
  final int? sats;
  final double batteryPercent;
  final WeatherSlot? weatherSlot;
  final VoidCallback? onMenu;
  final VoidCallback? onSettings;

  @override
  Widget build(BuildContext context) {
    final statusColor = armed ? DashboardLightColors.ok : DashboardLightColors.warn;
    final fixLabel = fix == null ? 'GPS --' : (fix! >= 3 ? 'GPS 3D' : (fix == 2 ? 'GPS 2D' : 'NO GPS'));
    final satLabel = sats != null ? '$sats SAT' : '-- SAT';
    final w = weatherSlot;
    final wLabel = (w?.temperature != null) ? '${w!.temperature!.round()}Â°C ${w.description ?? ''}'.trim() : '--Â°C';
    final statusLabel = armed ? 'ARMED' : 'DISARMED';
    return Row(
      children: [
        _IconBtn(icon: Icons.menu_rounded, onTap: onMenu),
        const SizedBox(width: 10),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('DroneX', style: TextStyle(color: DashboardLightColors.text, fontSize: 20, fontWeight: FontWeight.w800, height: 1.0)),
            const SizedBox(height: 3),
            Row(children: [
              Container(width: 7, height: 7, decoration: BoxDecoration(color: statusColor, shape: BoxShape.circle)),
              const SizedBox(width: 6),
              Flexible(child: Text('$statusLabel • $fixLabel • $satLabel', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 10.5, fontWeight: FontWeight.w600))),
            ]),
          ]),
        ),
        _InfoPill(icon: Icons.cloud_outlined, label: wLabel),
        const SizedBox(width: 8),
        _InfoPill(icon: Icons.battery_charging_full_rounded, label: '${batteryPercent.round()}%', iconColor: DashboardLightColors.sky),
        const SizedBox(width: 8),
        _IconBtn(icon: Icons.settings_outlined, onTap: onSettings),
      ],
    );
  }
}

class _IconBtn extends StatelessWidget {
  const _IconBtn({required this.icon, this.onTap});
  final IconData icon;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        width: 36, height: 36,
        decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.85), borderRadius: BorderRadius.circular(12), border: Border.all(color: DashboardLightColors.borderStrong), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 8, offset: const Offset(0, 2))]),
        child: Icon(icon, size: 18, color: DashboardLightColors.text),
      ),
    );
  }
}

class _InfoPill extends StatelessWidget {
  const _InfoPill({required this.icon, required this.label, this.iconColor});
  final IconData icon;
  final String label;
  final Color? iconColor;
  @override
  Widget build(BuildContext context) {
    return Container(
      height: 34,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.88), borderRadius: BorderRadius.circular(999), border: Border.all(color: DashboardLightColors.borderStrong), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 8, offset: const Offset(0, 2))]),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: 14, color: iconColor ?? DashboardLightColors.indigo),
        const SizedBox(width: 5),
        ConstrainedBox(constraints: const BoxConstraints(maxWidth: 92), child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.text, fontSize: 10.5, fontWeight: FontWeight.w700))),
      ]),
    );
  }
}

class _HeroSection extends StatelessWidget {
  const _HeroSection({required this.lat, required this.lon, required this.armed, required this.mode});
  final double? lat;
  final double? lon;
  final bool armed;
  final String mode;
  @override
  Widget build(BuildContext context) {
    final statusColor = armed ? DashboardLightColors.ok : DashboardLightColors.warn;
    final statusLabel = armed ? 'Armed' : 'Standby';
    return SizedBox(
      height: 185,
      child: Stack(
        children: [
          Positioned.fill(child: CustomPaint(painter: _RadarPainter())),
          Align(
            alignment: Alignment.center,
            child: Transform.translate(offset: const Offset(0, 10), child: const DroneHero(size: 200)),
          ),
          Positioned(
            left: 2, top: 8,
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              _coord('LAT', lat?.toStringAsFixed(5)),
              const SizedBox(height: 2),
              _coord('LON', lon?.toStringAsFixed(5)),
            ]),
          ),
          Positioned(
            right: 0, bottom: 8,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.88), borderRadius: BorderRadius.circular(999), border: Border.all(color: statusColor.withValues(alpha: 0.45))),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Container(width: 6, height: 6, decoration: BoxDecoration(color: statusColor, shape: BoxShape.circle)),
                const SizedBox(width: 6),
                Text('$statusLabel • $mode', style: TextStyle(color: statusColor, fontSize: 10, fontWeight: FontWeight.w700)),
              ]),
            ),
          ),
        ],
      ),
    );
  }

  Widget _coord(String k, String? v) => Text('$k ${v ?? '--'}', style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 9.5, fontWeight: FontWeight.w600, letterSpacing: 0.4));
}

class _RadarPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final c = Offset(size.width / 2, size.height / 2 + 10);
    final r = size.width * 0.34;
    final ring = Paint()..style = PaintingStyle.stroke..strokeWidth = 1.0;
    for (var i = 1; i <= 3; i++) {
      ring.color = const Color(0xFF6366F1).withValues(alpha: 0.10 + i * 0.04);
      canvas.drawCircle(c, r * i / 3, ring);
    }
    final glow = Paint()..shader = RadialGradient(colors: [DashboardLightColors.sky.withValues(alpha: 0.16), DashboardLightColors.indigo.withValues(alpha: 0.04), Colors.transparent]).createShader(Rect.fromCircle(center: c, radius: r));
    canvas.drawCircle(c, r, glow);
    final cross = Paint()..color = DashboardLightColors.sky.withValues(alpha: 0.10)..strokeWidth = 1;
    canvas.drawLine(Offset(c.dx - r, c.dy), Offset(c.dx + r, c.dy), cross);
    canvas.drawLine(Offset(c.dx, c.dy - r), Offset(c.dx, c.dy + r), cross);
  }
  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _ActionBar extends StatelessWidget {
  const _ActionBar({required this.connected, this.onStart, this.onStop});
  final bool connected;
  final VoidCallback? onStart;
  final VoidCallback? onStop;
  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 42, height: 42,
          decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.9), shape: BoxShape.circle, border: Border.all(color: DashboardLightColors.borderStrong)),
          child: Icon(connected ? Icons.wifi_tethering_rounded : Icons.wifi_off_rounded, size: 20, color: connected ? DashboardLightColors.sky : DashboardLightColors.textMuted),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: DecoratedBox(
            decoration: BoxDecoration(gradient: DashboardLightColors.accent, borderRadius: BorderRadius.circular(999), boxShadow: [BoxShadow(color: DashboardLightColors.indigo.withValues(alpha: 0.25), blurRadius: 14, offset: const Offset(0, 6))]),
            child: Material(
              color: Colors.transparent,
              child: InkWell(
                onTap: onStart,
                borderRadius: BorderRadius.circular(999),
                child: const SizedBox(
                  height: 42,
                  child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                    Icon(Icons.play_arrow_rounded, color: Colors.white, size: 20),
                    SizedBox(width: 8),
                    Text('Start Mission', style: TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w700)),
                  ]),
                ),
              ),
            ),
          ),
        ),
        const SizedBox(width: 10),
        InkWell(
          onTap: onStop,
          borderRadius: BorderRadius.circular(999),
          child: Container(
            height: 42,
            padding: const EdgeInsets.symmetric(horizontal: 14),
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.92), borderRadius: BorderRadius.circular(999), border: Border.all(color: DashboardLightColors.danger.withValues(alpha: 0.45))),
            child: const Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(Icons.stop_rounded, color: DashboardLightColors.danger, size: 18),
              SizedBox(width: 6),
              Text('Stop Darurat', style: TextStyle(color: DashboardLightColors.danger, fontSize: 12.5, fontWeight: FontWeight.w700)),
            ]),
          ),
        ),
      ],
    );
  }
}

class _CoreCard extends StatelessWidget {
  const _CoreCard({required this.child, this.onTap});
  final Widget child;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Ink(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.92),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: DashboardLightColors.borderStrong),
            boxShadow: [BoxShadow(color: const Color(0xFF64748B).withValues(alpha: 0.10), blurRadius: 16, offset: const Offset(0, 6))],
          ),
          child: child,
        ),
      ),
    );
  }
}

class _CardTitle extends StatelessWidget {
  const _CardTitle({required this.icon, required this.title});
  final IconData icon;
  final String title;
  @override
  Widget build(BuildContext context) {
    return Row(children: [
      Icon(icon, size: 14, color: DashboardLightColors.indigo),
      const SizedBox(width: 6),
      Expanded(child: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.text, fontSize: 11.5, fontWeight: FontWeight.w700))),
      const Icon(Icons.chevron_right_rounded, size: 16, color: DashboardLightColors.textMuted),
    ]);
  }
}

class _RouteCard extends StatelessWidget {
  const _RouteCard({required this.lat, required this.lon, required this.hasPos, required this.alt, required this.spd});
  final double? lat;
  final double? lon;
  final bool hasPos;
  final double? alt;
  final double? spd;
  @override
  Widget build(BuildContext context) {
    final coord = hasPos ? '${lat!.toStringAsFixed(4)}, ${lon!.toStringAsFixed(4)}' : '--';
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const _CardTitle(icon: Icons.route_rounded, title: 'Route #04 • ITENAS'),
      const SizedBox(height: 4),
      Text(coord, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 9.5, fontWeight: FontWeight.w600)),
      const SizedBox(height: 8),
      Expanded(child: ClipRRect(borderRadius: BorderRadius.circular(10), child: DecoratedBox(decoration: BoxDecoration(color: const Color(0xFFF1F5FF), borderRadius: BorderRadius.circular(10)), child: CustomPaint(painter: _RoutePainter(), child: const SizedBox.expand())))),
      const SizedBox(height: 8),
      Text('Alt ${_fmt(alt, 'm')} • Spd ${_fmt(spd, 'm/s')}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 9.5, fontWeight: FontWeight.w600)),
    ]);
  }
}

class _RoutePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final grid = Paint()..color = DashboardLightColors.sky.withValues(alpha: 0.08)..strokeWidth = 1;
    for (double x = 0; x < size.width; x += 18) { canvas.drawLine(Offset(x, 0), Offset(x, size.height), grid); }
    for (double y = 0; y < size.height; y += 18) { canvas.drawLine(Offset(0, y), Offset(size.width, y), grid); }
    final path = Path()..moveTo(10, size.height - 12)..quadraticBezierTo(size.width * 0.35, size.height * 0.65, size.width * 0.55, size.height * 0.42)..quadraticBezierTo(size.width * 0.78, size.height * 0.18, size.width - 12, 14);
    final paint = Paint()..shader = DashboardLightColors.accent.createShader(Offset.zero & size)..style = PaintingStyle.stroke..strokeWidth = 2.6..strokeCap = StrokeCap.round;
    canvas.drawPath(path, paint);
    canvas.drawCircle(Offset(10, size.height - 12), 3, Paint()..color = DashboardLightColors.sky);
    canvas.drawCircle(Offset(size.width - 12, 14), 3.5, Paint()..color = DashboardLightColors.indigo);
  }
  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _SeedCard extends StatelessWidget {
  const _SeedCard({required this.remaining, required this.dropped, required this.loaded, required this.fraction});
  final int remaining; final int dropped; final int loaded; final double fraction;
  @override
  Widget build(BuildContext context) {
    final pct = (fraction * 100).round();
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const _CardTitle(icon: Icons.grain_rounded, title: 'Seed & Dropper'),
      const SizedBox(height: 8),
      Text(loaded > 0 ? '$remaining / $loaded benih' : '-- / -- benih', style: const TextStyle(color: DashboardLightColors.text, fontSize: 18, fontWeight: FontWeight.w800, height: 1.1)),
      const SizedBox(height: 8),
      Row(children: [
        Expanded(child: ClipRRect(borderRadius: BorderRadius.circular(999), child: SizedBox(height: 7, child: Stack(children: [Container(color: const Color(0xFFE2E8F0)), FractionallySizedBox(widthFactor: fraction, child: Container(decoration: const BoxDecoration(gradient: DashboardLightColors.accent)))])))),
        const SizedBox(width: 8),
        Text('$pct%', style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 10.5, fontWeight: FontWeight.w700)),
      ]),
      const Spacer(),
      Row(children: [
        Expanded(child: Text('Dropped: $dropped', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 9.5, fontWeight: FontWeight.w600))),
        _Badge(label: loaded > 0 ? 'TERISI' : 'KOSONG', color: loaded > 0 ? DashboardLightColors.ok : DashboardLightColors.warn),
      ]),
    ]);
  }
}

class _Badge extends StatelessWidget {
  const _Badge({required this.label, required this.color});
  final String label; final Color color;
  @override
  Widget build(BuildContext context) {
    return Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4), decoration: BoxDecoration(color: color.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(999), border: Border.all(color: color.withValues(alpha: 0.25))), child: Text(label, style: TextStyle(color: color, fontSize: 8.5, fontWeight: FontWeight.w800)));
  }
}

class _WeatherCard extends StatelessWidget {
  const _WeatherCard({required this.slot, required this.risk, required this.loading});
  final WeatherSlot? slot;
  final WeatherRisk? risk;
  final bool loading;
  @override
  Widget build(BuildContext context) {
    final temp = slot?.temperature?.round();
    final desc = slot?.description;
    final wind = slot?.windSpeed;
    final rh = slot?.humidity;
    final wd = slot?.windDirection;
    final riskColor = switch (risk?.label) {
      'AMAN TERBANG' => DashboardLightColors.ok,
      'WASPADA' => DashboardLightColors.warn,
      'CUACA BURUK' => DashboardLightColors.danger,
      _ => DashboardLightColors.textMuted,
    };
    final riskLabel = switch (risk?.label) {
      'AMAN TERBANG' => 'Aman Terbang',
      'WASPADA' => 'Waspada',
      'CUACA BURUK' => 'Cuaca Buruk',
      _ => (loading ? 'Memuat...' : 'Tidak ada data'),
    };
    final windStr = wind != null ? wind.toStringAsFixed(1) : '--';
    final wdStr = (wd != null && wd.isNotEmpty) ? ' ($wd)' : '';
    final rhStr = rh != null ? '${rh.round()}%' : '--';
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const _CardTitle(icon: Icons.cloud_outlined, title: 'Cuaca BMKG'),
      const SizedBox(height: 8),
      Row(children: [
        Icon(Icons.wb_cloudy_outlined, size: 18, color: DashboardLightColors.sky),
        const SizedBox(width: 8),
        Expanded(child: Text(temp != null ? '$tempÂ°C ${desc ?? ''}'.trim() : (loading ? 'Memuat...' : '--Â°C'), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.text, fontSize: 14, fontWeight: FontWeight.w800))),
      ]),
      const SizedBox(height: 6),
      Text('Angin $windStr km/j$wdStr • RH $rhStr', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 9.8, fontWeight: FontWeight.w500, height: 1.3)),
      const Spacer(),
      Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5), decoration: BoxDecoration(color: riskColor.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(999), border: Border.all(color: riskColor.withValues(alpha: 0.22))), child: Row(mainAxisSize: MainAxisSize.min, children: [Container(width: 5, height: 5, decoration: BoxDecoration(color: riskColor, shape: BoxShape.circle)), const SizedBox(width: 6), Text(riskLabel, style: TextStyle(color: riskColor, fontSize: 9.5, fontWeight: FontWeight.w700))])),
    ]);
  }
}

class _PowerCard extends StatelessWidget {
  const _PowerCard({required this.voltage, required this.current, required this.power, required this.pct, required this.minutes, required this.deltaV, required this.samples});
  final double? voltage; final double? current; final double? power; final double pct; final double? minutes; final double? deltaV; final List<TelemetrySample> samples;
  @override
  Widget build(BuildContext context) {
    final v = voltage != null ? '${voltage!.toStringAsFixed(1)} V' : '-- V';
    final a = current != null ? '${current!.toStringAsFixed(1)} A' : '-- A';
    final w = power != null ? '${power!.round()} W' : '-- W';
    final est = minutes != null ? '${minutes!.round()} mnt' : '--';
    final spark = samples.map((s) => s.voltage).whereType<double>().toList();
    final deltaText = deltaV != null ? '${deltaV!.toStringAsFixed(2)} V' : '-- V';
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const _CardTitle(icon: Icons.battery_charging_full_rounded, title: 'Modul Daya & Baterai'),
      const SizedBox(height: 8),
      Text('$v • $a • $w', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.text, fontSize: 12.5, fontWeight: FontWeight.w800)),
      const SizedBox(height: 4),
      Text('${pct.round()}% • Est. Sisa: $est', style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 10, fontWeight: FontWeight.w600)),
      const SizedBox(height: 6),
      Text('Delta: $deltaText', style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 9.5)),
      const Spacer(),
      SizedBox(height: 28, width: double.infinity, child: CustomPaint(painter: _SparkPainter(values: spark))),
    ]);
  }
}

class _SparkPainter extends CustomPainter {
  const _SparkPainter({required this.values});
  final List<double> values;
  @override
  void paint(Canvas canvas, Size size) {
    if (values.length < 2) {
      final p = Paint()..color = DashboardLightColors.sky.withValues(alpha: 0.35)..strokeWidth = 1.5..style = PaintingStyle.stroke;
      final y = size.height * 0.6;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), p);
      return;
    }
    final tail = values.length > 24 ? values.sublist(values.length - 24) : values;
    final minV = tail.reduce(math.min); final maxV = tail.reduce(math.max); final span = (maxV - minV).abs() < 0.001 ? 1.0 : (maxV - minV);
    final path = Path();
    for (var i = 0; i < tail.length; i++) {
      final x = size.width * i / (tail.length - 1);
      final y = size.height - ((tail[i] - minV) / span) * (size.height - 6) - 3;
      if (i == 0) { path.moveTo(x, y); } else { path.lineTo(x, y); }
    }
    final fill = Path.from(path)..lineTo(size.width, size.height)..lineTo(0, size.height)..close();
    canvas.drawPath(fill, Paint()..shader = LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [DashboardLightColors.sky.withValues(alpha: 0.20), DashboardLightColors.indigo.withValues(alpha: 0.02)]).createShader(Offset.zero & size));
    canvas.drawPath(path, Paint()..shader = const LinearGradient(colors: [DashboardLightColors.sky, DashboardLightColors.indigo, DashboardLightColors.warn]).createShader(Offset.zero & size)..style = PaintingStyle.stroke..strokeWidth = 2..strokeCap = StrokeCap.round);
  }
  @override
  bool shouldRepaint(covariant _SparkPainter old) => old.values != values;
}

class _ScrollDivider extends StatelessWidget {
  const _ScrollDivider();
  @override
  Widget build(BuildContext context) {
    return Row(children: [
      const Expanded(child: Divider(color: Color(0xFFD7E3F3), height: 1)),
      Container(margin: const EdgeInsets.symmetric(horizontal: 10), padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5), decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.8), borderRadius: BorderRadius.circular(999), border: Border.all(color: DashboardLightColors.borderStrong)), child: const Text('SCROLL UNTUK DETAIL & ANALITIK', style: TextStyle(color: DashboardLightColors.textMuted, fontSize: 8.5, fontWeight: FontWeight.w700, letterSpacing: 0.8))),
      const Expanded(child: Divider(color: Color(0xFFD7E3F3), height: 1)),
    ]);
  }
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({required this.title, required this.subtitle, required this.child, this.trailing});
  final String title; final String subtitle; final Widget child; final Widget? trailing;
  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.92), borderRadius: BorderRadius.circular(18), border: Border.all(color: DashboardLightColors.borderStrong), boxShadow: [BoxShadow(color: const Color(0xFF64748B).withValues(alpha: 0.08), blurRadius: 14, offset: const Offset(0, 6))]),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(title, style: const TextStyle(color: DashboardLightColors.text, fontSize: 14, fontWeight: FontWeight.w800)),
            const SizedBox(height: 2),
            Text(subtitle, style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 10.5, fontWeight: FontWeight.w500)),
          ])),
          if (trailing != null) trailing!,
        ]),
        const SizedBox(height: 10),
        child,
      ]),
    );
  }
}

class _LinkPill extends StatelessWidget {
  const _LinkPill({required this.label, this.onTap});
  final String label; final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    return InkWell(onTap: onTap, borderRadius: BorderRadius.circular(999), child: Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6), decoration: BoxDecoration(color: DashboardLightColors.sky.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(999), border: Border.all(color: DashboardLightColors.sky.withValues(alpha: 0.22))), child: Text('$label  >', style: const TextStyle(color: DashboardLightColors.sky, fontSize: 10, fontWeight: FontWeight.w700))));
  }
}

class _ImuMotorSection extends StatelessWidget {
  const _ImuMotorSection({required this.pitch, required this.roll, required this.heading, required this.motors, required this.power});
  final double? pitch; final double? roll; final double? heading; final List motors; final double? power;
  @override
  Widget build(BuildContext context) {
    String motorText(int n) {
      for (final m in motors) {
        if (m.id == n) return 'M$n (${m.percent.toStringAsFixed(0)}% • ${m.pwm} PWM)';
      }
      return 'M$n (--% • ---- PWM)';
    }
    final powerText = power != null ? '${power!.round()} W' : '-- W';
    return Column(children: [
      Row(children: [
        Expanded(child: _ImuBox(label: 'Pitch', value: pitch != null ? '°' : '--°', sub: 'Dual-axis', child: _TiltBar(value: pitch ?? 0, max: 30))),
        const SizedBox(width: 10),
        Expanded(child: _ImuBox(label: 'Roll', value: roll != null ? '°' : '--°', sub: 'Kemiringan Samping', child: _TiltBar(value: roll ?? 0, max: 30))),
        const SizedBox(width: 10),
        Expanded(child: _ImuBox(label: 'Heading', value: heading != null ? '° ' : '--°', sub: 'Arah Kompas', child: _Compass(value: heading))),
      ]),
      const SizedBox(height: 10),
      const Divider(height: 1, color: Color(0xFFE2E8F0)),
      const SizedBox(height: 10),
      Wrap(spacing: 8, runSpacing: 8, alignment: WrapAlignment.start, children: [
        _motorChip(motorText(1)),
        _motorChip(motorText(2)),
        _motorChip(motorText(3)),
        _motorChip(motors.any((m) => m.id == 4) ? motorText(4) : 'Daya Aktif: $powerText', accent: true),
      ]),
    ]);
  }

  static Widget _motorChip(String text, {bool accent = false}) {
    return Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7), decoration: BoxDecoration(color: accent ? DashboardLightColors.sky.withValues(alpha: 0.08) : const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(10), border: Border.all(color: accent ? DashboardLightColors.sky.withValues(alpha: 0.20) : const Color(0xFFE2E8F0))), child: Text(text, style: TextStyle(color: accent ? DashboardLightColors.sky : DashboardLightColors.text, fontSize: 10.5, fontWeight: FontWeight.w600)));
  }
}

class _ImuBox extends StatelessWidget {
  const _ImuBox({required this.label, required this.value, required this.sub, required this.child});
  final String label; final String value; final String sub; final Widget child;
  @override
  Widget build(BuildContext context) {
    return Container(padding: const EdgeInsets.all(10), decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFE8EEF6))), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(label, style: const TextStyle(color: DashboardLightColors.textMuted, fontSize: 9.5, fontWeight: FontWeight.w600)),
      const SizedBox(height: 4),
      Text(value, style: const TextStyle(color: DashboardLightColors.text, fontSize: 15, fontWeight: FontWeight.w800)),
      const SizedBox(height: 6),
      SizedBox(height: 24, child: Center(child: child)),
      const SizedBox(height: 4),
      Text(sub, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.textSubtle, fontSize: 8.8)),
    ]));
  }
}

class _TiltBar extends StatelessWidget {
  const _TiltBar({required this.value, required this.max});
  final double value; final double max;
  @override
  Widget build(BuildContext context) {
    final clamped = (value / max).clamp(-1.0, 1.0).toDouble();
    return SizedBox(height: 20, width: double.infinity, child: CustomPaint(painter: _TiltPainter(clamped)));
  }
}

class _TiltPainter extends CustomPainter {
  const _TiltPainter(this.v); final double v;
  @override
  void paint(Canvas canvas, Size size) {
    final mid = Offset(size.width / 2, size.height / 2);
    final base = Paint()..color = const Color(0xFFD7E3F3)..strokeWidth = 2..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(4, mid.dy), Offset(size.width - 4, mid.dy), base);
    final dx = (size.width / 2 - 8) * v;
    final p = Paint()..color = DashboardLightColors.indigo..strokeWidth = 2.4..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(mid.dx - 18 + dx * 0.2, mid.dy - v * 8), Offset(mid.dx + 18 + dx * 0.2, mid.dy + v * 8), p);
    canvas.drawCircle(mid, 2.5, Paint()..color = DashboardLightColors.sky);
  }
  @override
  bool shouldRepaint(covariant _TiltPainter old) => old.v != v;
}

class _Compass extends StatelessWidget {
  const _Compass({required this.value}); final double? value;
  @override
  Widget build(BuildContext context) {
    return Transform.rotate(angle: ((value ?? 0) * math.pi / 180), child: Icon(Icons.navigation_rounded, size: 22, color: value == null ? DashboardLightColors.textSubtle : DashboardLightColors.indigo));
  }
}

String _headingDir(double deg) {
  const dirs = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  final i = ((deg % 360) / 45).round() % 8;
  return dirs[i];
}

class _DropHistorySection extends StatelessWidget {
  const _DropHistorySection({required this.drops});
  final List<DropRecord> drops;
  @override
  Widget build(BuildContext context) {
    if (drops.isEmpty) {
      return Container(width: double.infinity, padding: const EdgeInsets.all(14), decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFE8EEF6))), child: const Text('Belum ada riwayat drop.', style: TextStyle(color: DashboardLightColors.textMuted, fontSize: 11)));
    }
    return Column(children: [
      for (var i = 0; i < drops.length; i++) ...[
        _DropRow(index: drops.length - i, record: drops[i]),
        if (i != drops.length - 1) const Divider(height: 14, color: Color(0xFFEAF0F7)),
      ],
    ]);
  }
}

class _DropRow extends StatelessWidget {
  const _DropRow({required this.index, required this.record});
  final int index; final DropRecord record;
  @override
  Widget build(BuildContext context) {
    final time = _fmtClock(record.time);
    final coord = (record.lat != null && record.lon != null) ? '${record.lat!.toStringAsFixed(5)}, ${record.lon!.toStringAsFixed(5)}' : '--';
    return Row(children: [
      Container(width: 28, height: 28, alignment: Alignment.center, decoration: BoxDecoration(color: DashboardLightColors.sky.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(8)), child: Text('#$index', style: const TextStyle(color: DashboardLightColors.sky, fontSize: 9.5, fontWeight: FontWeight.w800))),
      const SizedBox(width: 10),
      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('$time • $coord', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: DashboardLightColors.text, fontSize: 10.5, fontWeight: FontWeight.w600)),
        const SizedBox(height: 2),
        const Text('1 butir', style: TextStyle(color: DashboardLightColors.textMuted, fontSize: 9.5)),
      ])),
      const SizedBox(width: 8),
      const _Badge(label: 'SUKSES', color: DashboardLightColors.ok),
    ]);
  }
}

class _MapPreview extends StatelessWidget {
  const _MapPreview({required this.lat, required this.lon, required this.hasPos, this.onTap});
  final double? lat; final double? lon; final bool hasPos; final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final coord = hasPos ? ', ' : 'Koordinat belum tersedia';
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(14),
        child: Container(
          height: 170,
          decoration: BoxDecoration(color: const Color(0xFFEEF4FF), border: Border.all(color: DashboardLightColors.borderStrong), borderRadius: BorderRadius.circular(14)),
          child: Stack(children: [
            Positioned.fill(child: CustomPaint(painter: _MapPainter())),
            Positioned(left: 10, top: 10, child: Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5), decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.92), borderRadius: BorderRadius.circular(8), border: Border.all(color: DashboardLightColors.borderStrong)), child: Text(coord, style: const TextStyle(color: DashboardLightColors.text, fontSize: 9.5, fontWeight: FontWeight.w600)))),
            Center(child: Container(width: 38, height: 38, decoration: BoxDecoration(color: DashboardLightColors.sky.withValues(alpha: 0.14), shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 2)), child: const Icon(Icons.location_on_rounded, color: DashboardLightColors.indigo, size: 20))),
            Positioned(right: 10, bottom: 10, child: Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6), decoration: BoxDecoration(gradient: DashboardLightColors.accent, borderRadius: BorderRadius.circular(999)), child: const Text('Buka Peta', style: TextStyle(color: Colors.white, fontSize: 9.5, fontWeight: FontWeight.w700)))),
          ]),
        ),
      ),
    );
  }
}

class _MapPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final bg = Paint()..color = const Color(0xFFE8F0FB);
    canvas.drawRect(Offset.zero & size, bg);
    final road = Paint()..color = Colors.white..strokeWidth = 5..strokeCap = StrokeCap.round..style = PaintingStyle.stroke;
    final road2 = Paint()..color = const Color(0xFFD7E3F5)..strokeWidth = 2..style = PaintingStyle.stroke;
    final p = Path()..moveTo(0, size.height * 0.72)..quadraticBezierTo(size.width * 0.25, size.height * 0.62, size.width * 0.45, size.height * 0.45)..quadraticBezierTo(size.width * 0.7, size.height * 0.25, size.width, size.height * 0.22);
    canvas.drawPath(p, road);
    canvas.drawPath(p, road2);
    final p2 = Path()..moveTo(size.width * 0.15, 0)..lineTo(size.width * 0.35, size.height * 0.4)..lineTo(size.width * 0.28, size.height);
    canvas.drawPath(p2, road); canvas.drawPath(p2, road2);
    final p3 = Path()..moveTo(size.width * 0.62, 0)..lineTo(size.width * 0.55, size.height * 0.45)..lineTo(size.width * 0.78, size.height);
    canvas.drawPath(p3, road); canvas.drawPath(p3, road2);
    final block = Paint()..color = const Color(0xFFDCE8F8);
    for (final r in [
      Rect.fromLTWH(size.width*0.05, size.height*0.10, size.width*0.18, size.height*0.18),
      Rect.fromLTWH(size.width*0.42, size.height*0.08, size.width*0.14, size.height*0.18),
      Rect.fromLTWH(size.width*0.72, size.height*0.38, size.width*0.20, size.height*0.16),
      Rect.fromLTWH(size.width*0.06, size.height*0.72, size.width*0.16, size.height*0.16),
      Rect.fromLTWH(size.width*0.44, size.height*0.62, size.width*0.18, size.height*0.22),
    ]) { canvas.drawRRect(RRect.fromRectAndRadius(r, const Radius.circular(4)), block); }
    final route = Path()..moveTo(size.width*0.22, size.height*0.78)..quadraticBezierTo(size.width*0.45, size.height*0.50, size.width*0.62, size.height*0.42)..lineTo(size.width*0.78, size.height*0.30);
    canvas.drawPath(route, Paint()..shader = DashboardLightColors.accent.createShader(Offset.zero & size)..style = PaintingStyle.stroke..strokeWidth = 2.4..strokeCap = StrokeCap.round);
  }
  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

String _fmt(double? v, String unit) => v == null ? '-- ' + unit : v.toStringAsFixed(1) + unit;
String _fmtClock(double seconds) {
  final total = seconds.floor();
  final h = ((total ~/ 3600) % 24).toString().padLeft(2, '0');
  final m = ((total % 3600) ~/ 60).toString().padLeft(2, '0');
  final s = (total % 60).toString().padLeft(2, '0');
  return '$h:$m:$s';
}














