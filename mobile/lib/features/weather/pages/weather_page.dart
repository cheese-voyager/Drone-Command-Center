import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../../core/config/app_config.dart';
import '../../../../data/datasources/weather_remote_datasource.dart';
import '../../../../data/models/weather.dart';
import '../../../../shared/widgets/hud_panel.dart';
import '../../dashboard/dashboard_colors.dart';
import '../../dashboard/providers/dashboard_provider.dart';

enum _RiskLevel { safe, caution, danger }

class WeatherRisk {
  const WeatherRisk({
    required this.label,
    required this.tone,
    required this.reason,
  });

  final String label;
  final PillTone tone;
  final String reason;
}

WeatherRisk? assessWeatherRisk(WeatherSlot? slot) {
  if (slot == null) return null;

  final rain = slot.rain;
  final wind = slot.windSpeed;
  final reasons = <String>[];
  var danger = false;
  var warn = false;

  if (wind != null) {
    if (wind >= 12) {
      danger = true;
      reasons.add('angin ${wind.toStringAsFixed(1)} m/s');
    } else if (wind >= 7) {
      warn = true;
      reasons.add('angin ${wind.toStringAsFixed(1)} m/s');
    } else {
      reasons.add('angin ${wind.toStringAsFixed(1)} m/s');
    }
  }
  if (rain != null) {
    if (rain >= 5) {
      danger = true;
      reasons.add('hujan ${rain.toStringAsFixed(1)} mm');
    } else if (rain >= 1) {
      warn = true;
      reasons.add('hujan ${rain.toStringAsFixed(1)} mm');
    } else {
      reasons.add('hujan ${rain.toStringAsFixed(1)} mm');
    }
  }

  if (danger) {
    return WeatherRisk(
      label: 'CUACA BURUK',
      tone: PillTone.danger,
      reason: 'Tidak disarankan terbang: ${reasons.join(', ')}.',
    );
  }
  if (warn) {
    return WeatherRisk(
      label: 'WASPADA',
      tone: PillTone.warn,
      reason: 'Perlu waspada: ${reasons.join(', ')}.',
    );
  }
  if (rain == null || wind == null) {
    return const WeatherRisk(
      label: 'DATA CUACA TIDAK LENGKAP',
      tone: PillTone.warn,
      reason: 'Data angin dan hujan belum lengkap; penilaian otomatis dinonaktifkan.',
    );
  }
  return WeatherRisk(
    label: 'AMAN TERBANG',
    tone: PillTone.ok,
    reason: 'Angin ${wind.toStringAsFixed(1)} m/s \u2022 hujan ${rain.toStringAsFixed(1)} mm.',
  );
}

class _FlightRisk {
  const _FlightRisk({
    required this.level,
    required this.score,
    required this.label,
    required this.caption,
  });

  final _RiskLevel level;
  final int score;
  final String label;
  final String caption;

  Color get color => switch (level) {
        _RiskLevel.safe => const Color(0xFF10B981),
        _RiskLevel.caution => const Color(0xFFF59E0B),
        _RiskLevel.danger => const Color(0xFFEF4444),
      };
  String get pillLabel => switch (level) {
        _RiskLevel.safe => 'AMAN UNTUK TERBANG',
        _RiskLevel.caution => 'WASPADA',
        _RiskLevel.danger => 'BERBAHAYA',
      };
  String get shortTitle => switch (level) {
        _RiskLevel.safe => 'AMAN',
        _RiskLevel.caution => 'WASPADA',
        _RiskLevel.danger => 'BERBAHAYA',
      };
  String get subTitle => switch (level) {
        _RiskLevel.safe => 'UNTUK TERBANG',
        _RiskLevel.caution => 'PERIKSA KONDISI',
        _RiskLevel.danger => 'JANGAN TERBANG',
      };
}

_FlightRisk _assessFlightRisk(WeatherSlot? slot) {
  if (slot == null) {
    return const _FlightRisk(level: _RiskLevel.caution, score: 50, label: 'Data Belum Lengkap', caption: 'Menunggu data cuaca dari BMKG');
  }
  final windKmh = (slot.windSpeed ?? 0) * 3.6;
  final gustKmh = windKmh * 1.45;
  final rain = slot.rain ?? 0;
  final visKm = _parseVisibilityKm(slot.visibility);
  var score = 100;
  if (windKmh > 28 || rain > 2 || (visKm != null && visKm < 2)) {
    score -= 45;
  } else if (windKmh > 18 || gustKmh > 28 || rain > 0.5 || (visKm != null && visKm < 4)) {
    score -= 20;
  }
  score = score.clamp(0, 100);
  final level = score >= 75 ? _RiskLevel.safe : (score >= 50 ? _RiskLevel.caution : _RiskLevel.danger);
  final caption = level == _RiskLevel.safe
      ? 'Kondisi Cuaca Optimal untuk Penaburan Benih'
      : (level == _RiskLevel.caution ? 'Tinjau kondisi sebelum terbang' : 'Tunda penerbangan sampai kondisi aman');
  final label = score >= 85 ? 'Risiko Sangat Rendah' : (score >= 75 ? 'Risiko Rendah' : (score >= 50 ? 'Risiko Sedang' : 'Risiko Tinggi'));
  return _FlightRisk(level: level, score: score, label: label, caption: caption);
}

double? _parseVisibilityKm(String? raw) {
  if (raw == null) return null;
  final t = raw.trim().toLowerCase();
  final m = RegExp(r'([0-9]+(?:\.[0-9]+)?)').firstMatch(t);
  if (m == null) return null;
  final v = double.tryParse(m.group(1)!);
  if (v == null) return null;
  if (t.contains('km')) return v;
  if (t.contains('m')) return v / 1000.0;
  if (v > 100) return v / 1000.0;
  return v;
}

String _fmtUpdated(DateTime? t) {
  if (t == null) return '--';
  final diff = DateTime.now().difference(t);
  if (diff.inMinutes < 1) return 'baru saja';
  if (diff.inMinutes < 60) return '${diff.inMinutes} mnt lalu';
  return '${diff.inHours} jam lalu';
}

String _windDirShort(String? dir) {
  if (dir == null || dir.trim().isEmpty) return '--';
  final d = dir.trim().toUpperCase();
  const map = {
    'N': 'N', 'NORTH': 'N', 'UTARA': 'N',
    'NNE': 'NNE', 'UTARA-TIMUR LAUT': 'NNE', 'UTARA TIMUR LAUT': 'NNE',
    'NE': 'NE', 'TIMUR LAUT': 'NE', 'NORTHEAST': 'NE',
    'ENE': 'ENE', 'TIMUR-TIMUR LAUT': 'ENE', 'TIMUR TIMUR LAUT': 'ENE',
    'E': 'E', 'EAST': 'E', 'TIMUR': 'E',
    'ESE': 'ESE', 'TIMUR-TENGGARA': 'ESE', 'TIMUR TENGGARA': 'ESE',
    'SE': 'SE', 'TENGGARA': 'SE', 'SOUTHEAST': 'SE',
    'SSE': 'SSE', 'SELATAN-TENGGARA': 'SSE', 'SELATAN TENGGARA': 'SSE',
    'S': 'S', 'SOUTH': 'S', 'SELATAN': 'S',
    'SSW': 'SSW', 'SELATAN-BARAT DAYA': 'SSW', 'SELATAN BARAT DAYA': 'SSW',
    'SW': 'SW', 'BARAT DAYA': 'SW', 'SOUTHWEST': 'SW',
    'WSW': 'WSW', 'BARAT-BARAT DAYA': 'WSW', 'BARAT BARAT DAYA': 'WSW',
    'W': 'W', 'WEST': 'W', 'BARAT': 'W',
    'WNW': 'WNW', 'BARAT-BARAT LAUT': 'WNW', 'BARAT BARAT LAUT': 'WNW',
    'NW': 'NW', 'BARAT LAUT': 'NW', 'NORTHWEST': 'NW',
    'NNW': 'NNW', 'UTARA-BARAT LAUT': 'NNW', 'UTARA BARAT LAUT': 'NNW',
    'VARIABLE': 'VAR',
  };
  return map[d] ?? (d.length <= 3 ? d : d.substring(0, 2));
}

double _windDirDeg(String? dir) {
  switch (_windDirShort(dir)) {
    case 'N': return 0;
    case 'NNE': return 22.5;
    case 'NE': return 45;
    case 'ENE': return 67.5;
    case 'E': return 90;
    case 'ESE': return 112.5;
    case 'SE': return 135;
    case 'SSE': return 157.5;
    case 'S': return 180;
    case 'SSW': return 202.5;
    case 'SW': return 225;
    case 'WSW': return 247.5;
    case 'W': return 270;
    case 'WNW': return 292.5;
    case 'NW': return 315;
    case 'NNW': return 337.5;
    default: return 45;
  }
}

String _windDirLabel(String? dir) {
  switch (_windDirShort(dir)) {
    case 'N': return 'Utara';
    case 'NE': return 'Timur Laut';
    case 'E': return 'Timur';
    case 'SE': return 'Tenggara';
    case 'S': return 'Selatan';
    case 'SW': return 'Barat Daya';
    case 'W': return 'Barat';
    case 'NW': return 'Barat Laut';
    default: return dir?.trim().isEmpty ?? true ? '-' : dir!.trim();
  }
}

double _windKmh(double? ms) => (ms ?? 0) * 3.6;

String _visibilityDisplay(WeatherSlot? s) {
  final raw = s?.visibility;
  final km = _parseVisibilityKm(raw);
  if (km != null) return '> ${km.toStringAsFixed(1)} km';
  if (raw == null || raw.trim().isEmpty) return '--';
  return raw;
}

String _cloudLabel(double? cc) {
  if (cc == null) return '--';
  if (cc < 12.5) return 'Cerah';
  if (cc < 37.5) return 'Sedikit';
  if (cc < 62.5) return 'Berawan';
  if (cc < 87.5) return 'Mendung';
  return 'Tertutup';
}

class WeatherPage extends StatefulWidget {
  const WeatherPage({super.key, required this.provider, this.onOpenMenu});

  static const fallbackLat = -6.8971983;
  static const fallbackLon = 107.636371;

  final DashboardProvider provider;
  final VoidCallback? onOpenMenu;

  @override
  State<WeatherPage> createState() => _WeatherPageState();
}

class _WeatherPageState extends State<WeatherPage> {
  final WeatherService _service = WeatherService();
  WeatherForecast? _forecast;
  String? _error;
  bool _loading = true;
  DateTime? _updatedAt;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _service.close();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final status = widget.provider.status;
      final lat = status.lat ?? WeatherPage.fallbackLat;
      final lon = status.lon ?? WeatherPage.fallbackLon;
      final value = await _service.fetch(lat, lon);
      if (!mounted) return;
      setState(() {
        _forecast = value;
        _updatedAt = DateTime.now();
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<bool>(
      valueListenable: AppConfig.dummyMode,
      builder: (context, dummy, _) {
        return AnimatedBuilder(
          animation: widget.provider,
          builder: (context, _) {
            final s = widget.provider.status;
            final usingFallback = s.lat == null || s.lon == null;
            final batteryPct = s.battery.capacityMah > 0
                ? s.battery.remainingPercent.clamp(0, 100).round()
                : ((s.power.remainingPercent ?? 0).clamp(0, 100).round());
            final forecast = _forecast;
            final current = forecast?.current;
            final risk = _assessFlightRisk(current);
            final slots = (forecast?.slots ?? const <WeatherSlot>[]).take(4).toList();

            return ColoredBox(
              color: DashboardLightColors.bg,
              child: SafeArea(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(14, 10, 14, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _Header(
                        onMenu: widget.onOpenMenu,
                        onRefresh: _load,
                        batteryPct: batteryPct,
                        loading: _loading,
                      ),
                      const SizedBox(height: 8),
                      _StatusPills(risk: risk, humidity: current?.humidity, usingDummy: dummy, usingFallback: usingFallback),
                      if (_error != null) ...[
                        const SizedBox(height: 8),
                        _OfflineBanner(message: _error!, onRetry: _load),
                      ],
                      const SizedBox(height: 10),
                      _RiskHero(risk: risk),
                      const SizedBox(height: 10),
                      _MetricsGrid(current: current),
                      const SizedBox(height: 10),
                      _WindRadarCard(current: current),
                      const SizedBox(height: 10),
                      _ForecastSection(slots: slots, loading: _loading),
                      const SizedBox(height: 10),
                      _FooterCard(updated: _fmtUpdated(_updatedAt), source: 'BMKG ITENAS'),
                      const SizedBox(height: 8),
                    ],
                  ),
                ),
              ),
            );
          },
        );
      },
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.onMenu, required this.onRefresh, required this.batteryPct, required this.loading});
  final VoidCallback? onMenu;
  final VoidCallback onRefresh;
  final int batteryPct;
  final bool loading;
  @override
  Widget build(BuildContext context) {
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _CircleBtn(icon: Icons.menu_rounded, onTap: onMenu),
      const SizedBox(width: 10),
      const Expanded(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Cuaca & Meteorologi', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: DashboardLightColors.text, letterSpacing: -0.2)),
          SizedBox(height: 2),
          Text('BMKG Station \u2022 ITENAS Bandung', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
        ]),
      ),
      const SizedBox(width: 8),
      _Pill(icon: Icons.battery_charging_full_rounded, iconColor: DashboardLightColors.indigo, label: '$batteryPct%'),
      const SizedBox(width: 8),
      _CircleBtn(icon: loading ? Icons.sync_rounded : Icons.refresh_rounded, onTap: loading ? null : onRefresh),
    ]);
  }
}

class _CircleBtn extends StatelessWidget {
  const _CircleBtn({required this.icon, required this.onTap});
  final IconData icon;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      shape: const CircleBorder(side: BorderSide(color: Color(0xFFE2E8F0))),
      child: InkWell(customBorder: const CircleBorder(), onTap: onTap, child: SizedBox(width: 36, height: 36, child: Icon(icon, size: 18, color: DashboardLightColors.text))),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.icon, required this.label, this.iconColor});
  final IconData icon;
  final String label;
  final Color? iconColor;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(999), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: 13, color: iconColor ?? DashboardLightColors.textMuted),
        const SizedBox(width: 6),
        Text(label, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
      ]),
    );
  }
}

class _StatusPills extends StatelessWidget {
  const _StatusPills({required this.risk, required this.humidity, required this.usingDummy, required this.usingFallback});
  final _FlightRisk risk;
  final double? humidity;
  final bool usingDummy;
  final bool usingFallback;
  @override
  Widget build(BuildContext context) {
    final riskBg = risk.color.withValues(alpha: 0.10);
    final riskBorder = risk.color.withValues(alpha: 0.28);
    return Wrap(spacing: 6, runSpacing: 6, children: [
      Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(color: riskBg, borderRadius: BorderRadius.circular(999), border: Border.all(color: riskBorder)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Container(width: 7, height: 7, decoration: BoxDecoration(color: risk.color, shape: BoxShape.circle)),
          const SizedBox(width: 8),
          Text(risk.pillLabel, style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: risk.color, letterSpacing: 0.2)),
        ]),
      ),
      _Pill(icon: Icons.cell_tower_rounded, iconColor: DashboardLightColors.indigo, label: usingDummy ? 'BMKG DUMMY' : 'BMKG ITENAS'),
      _Pill(icon: Icons.water_drop_outlined, iconColor: DashboardLightColors.sky, label: 'Kelembapan: ${humidity == null ? "--" : "${humidity!.round()}%"}'),
      if (usingFallback) const _Pill(icon: Icons.location_on_outlined, iconColor: Color(0xFFF59E0B), label: 'Fallback Lokasi'),
    ]);
  }
}

class _RiskHero extends StatelessWidget {
  const _RiskHero({required this.risk});
  final _FlightRisk risk;
  @override
  Widget build(BuildContext context) {
    return Container(
      height: 184,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: const [BoxShadow(color: Color(0x0A0F172A), blurRadius: 12, offset: Offset(0, 4))],
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(fit: StackFit.expand, children: [
        Opacity(
          opacity: 0.58,
          child: Image.asset(
            'assets/images/bg-biru.jpeg',
            fit: BoxFit.cover,
            errorBuilder: (context, e, s) => Container(color: const Color(0xFFF1F6FF)),
          ),
        ),
        Container(decoration: BoxDecoration(gradient: LinearGradient(colors: [Colors.white.withValues(alpha: 0.74), Colors.white.withValues(alpha: 0.18)], begin: Alignment.centerLeft, end: Alignment.centerRight))),
        Padding(
          padding: const EdgeInsets.fromLTRB(14, 12, 10, 12),
          child: Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('Evaluasi Risiko Terbang (Flight Risk)', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: DashboardLightColors.textMuted)),
                const SizedBox(height: 10),
                Row(crossAxisAlignment: CrossAxisAlignment.center, children: [
                  Container(
                    width: 34, height: 34,
                    decoration: BoxDecoration(color: risk.color.withValues(alpha: 0.14), borderRadius: BorderRadius.circular(10), border: Border.all(color: risk.color.withValues(alpha: 0.30))),
                    child: Icon(Icons.verified_user_outlined, color: risk.color, size: 20),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(risk.shortTitle, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: risk.color, height: 1.0, letterSpacing: -0.4)),
                      const SizedBox(height: 2),
                      Text(risk.subTitle, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: DashboardLightColors.text, letterSpacing: 0.8)),
                    ]),
                  ),
                ]),
                const Spacer(),
                Text(risk.caption, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: DashboardLightColors.text)),
              ]),
            ),
            const SizedBox(width: 6),
            SizedBox(
              width: 165,
              child: Stack(children: [
                Positioned.fill(
                  child: Align(
                    alignment: Alignment.centerRight,
                    child: Image.asset(
                      'assets/images/operator-drone.png',
                      fit: BoxFit.contain,
                      errorBuilder: (context, e, s) => Icon(Icons.flight_takeoff_rounded, size: 96, color: DashboardLightColors.indigo.withValues(alpha: 0.4)),
                    ),
                  ),
                ),
                Positioned(
                  right: 0,
                  bottom: 0,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                    decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.94), borderRadius: BorderRadius.circular(10), border: Border.all(color: const Color(0xFFE2E8F0))),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      SizedBox(width: 30, height: 30, child: CustomPaint(painter: _MiniGaugePainter(score: risk.score, color: risk.color))),
                      const SizedBox(width: 8),
                      Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                        Text('${risk.score} / 100', style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: DashboardLightColors.text)),
                        Text(risk.label, style: TextStyle(fontSize: 9, fontWeight: FontWeight.w600, color: risk.color)),
                      ]),
                    ]),
                  ),
                ),
              ]),
            ),
          ]),
        ),
      ]),
    );
  }
}

class _MiniGaugePainter extends CustomPainter {
  const _MiniGaugePainter({required this.score, required this.color});
  final int score;
  final Color color;
  @override
  void paint(Canvas canvas, Size size) {
    final c = Offset(size.width / 2, size.height / 2);
    final r = math.min(size.width, size.height) / 2 - 3;
    const stroke = 4.0;
    final bg = Paint()..color = const Color(0xFFE2E8F0)..style = PaintingStyle.stroke..strokeWidth = stroke..strokeCap = StrokeCap.round;
    canvas.drawCircle(c, r, bg);
    final fg = Paint()..color = color..style = PaintingStyle.stroke..strokeWidth = stroke..strokeCap = StrokeCap.round;
    canvas.drawArc(Rect.fromCircle(center: c, radius: r), -math.pi / 2, 2 * math.pi * (score.clamp(0, 100) / 100), false, fg);
  }
  @override
  bool shouldRepaint(covariant _MiniGaugePainter old) => old.score != score || old.color != color;
}

class _MetricsGrid extends StatelessWidget {
  const _MetricsGrid({required this.current});
  final WeatherSlot? current;
  @override
  Widget build(BuildContext context) {
    final t = current?.temperature;
    final hum = current?.humidity;
    final windMs = current?.windSpeed;
    final windKmh = windMs == null ? null : _windKmh(windMs);
    final gustKmh = windKmh == null ? null : windKmh * 1.45;
    final dir = current?.windDirection;
    final rain = current?.rain;
    final vis = _visibilityDisplay(current);
    final cloud = current?.cloudCover;

    return LayoutBuilder(builder: (context, c) {
      final tight = c.maxWidth < 430;
      const gap = 12.0;
      final a = _MetricCard(
        icon: Icons.wb_sunny_outlined,
        iconColor: const Color(0xFFF59E0B),
        title: 'Suhu & Kondisi',
        value: t == null ? '--°C' : '${t.round()}°C',
        sub: '${current?.description ?? "--"} \u2022 Kelembapan: ${hum == null ? "--" : "${hum.round()}%"}',
        tight: tight,
      );
      final b = _MetricCard(
        icon: Icons.air_rounded,
        iconColor: DashboardLightColors.sky,
        title: 'Angin & Arah',
        value: windKmh == null ? '-- km/h' : '${windKmh.round()} km/h ${_windDirShort(dir)}',
        sub: 'Arah: ${_windDirLabel(dir)} \u2022 Gust: ${gustKmh == null ? "--" : "${gustKmh.round()} km/h"}',
        tight: tight,
      );
      final d = _MetricCard(
        icon: Icons.umbrella_outlined,
        iconColor: DashboardLightColors.indigo,
        title: 'Curah Hujan',
        value: rain == null ? '-- mm/h' : '${rain.toStringAsFixed(1)} mm/h',
        sub: 'Probabilitas: ${rain == null ? "--" : (rain > 0 ? "Tinggi" : "15%")} \u2022 ${rain == null ? "--" : (rain > 0 ? "Hujan" : "Nihil")}',
        tight: tight,
      );
      final e = _MetricCard(
        icon: Icons.visibility_outlined,
        iconColor: const Color(0xFF10B981),
        title: 'Visibilitas & Awan',
        value: vis,
        sub: 'Tutupan Awan: ${cloud == null ? "--" : "${cloud.round()}%"} (${_cloudLabel(cloud)})',
        tight: tight,
      );
      return Column(children: [
        IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Expanded(child: a), const SizedBox(width: gap), Expanded(child: b)])),
        const SizedBox(height: gap),
        IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Expanded(child: d), const SizedBox(width: gap), Expanded(child: e)])),
      ]);
    });
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({required this.icon, required this.iconColor, required this.title, required this.value, required this.sub, required this.tight});
  final IconData icon;
  final Color iconColor;
  final String title;
  final String value;
  final String sub;
  final bool tight;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.all(tight ? 10 : 12),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: tight ? 24 : 28, height: tight ? 24 : 28, decoration: BoxDecoration(color: iconColor.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(8)), child: Icon(icon, size: tight ? 13 : 15, color: iconColor)),
          SizedBox(width: tight ? 6 : 8),
          Expanded(child: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 9.5 : 11, fontWeight: FontWeight.w700, color: DashboardLightColors.text))),
        ]),
        SizedBox(height: tight ? 10 : 12),
        Text(value, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 20 : 24, fontWeight: FontWeight.w900, color: DashboardLightColors.text, letterSpacing: -0.3)),
        const SizedBox(height: 4),
        Text(sub, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: tight ? 9.5 : 10.5, fontWeight: FontWeight.w500, color: DashboardLightColors.textMuted, height: 1.25)),
      ]),
    );
  }
}

class _WindRadarCard extends StatelessWidget {
  const _WindRadarCard({required this.current});
  final WeatherSlot? current;
  @override
  Widget build(BuildContext context) {
    final windKmh = _windKmh(current?.windSpeed);
    final dir = current?.windDirection;
    final dirShort = _windDirShort(dir);
    final deg = _windDirDeg(dir);
    final gust = windKmh * 1.45;
    final shear = (windKmh / 25).clamp(0.2, 6.0);
    final shearLabel = shear < 2 ? 'Rendah' : (shear < 4 ? 'Sedang' : 'Tinggi');
    final maxAltOk = windKmh <= 28;

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('Radar Angin & Turbulensi', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: DashboardLightColors.text)),
        const SizedBox(height: 12),
        LayoutBuilder(builder: (context, c) {
          final compact = c.maxWidth < 420;
          final compass = SizedBox(
            width: compact ? 150 : 170,
            height: compact ? 150 : 170,
            child: CustomPaint(painter: _CompassPainter(deg: deg, color: const Color(0xFF10B981))),
          );
          final info = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Wind Direction Vector', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600, color: DashboardLightColors.textMuted)),
            const SizedBox(height: 4),
            Text('${windKmh.round()} km/h $dirShort', style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: DashboardLightColors.text, letterSpacing: -0.3)),
            const SizedBox(height: 10),
            _InfoRow(label: 'Wind Shear', value: '$shearLabel (${shear.toStringAsFixed(1)} m/s)'),
            const SizedBox(height: 6),
            _InfoRow(label: 'Ketinggian Max', value: maxAltOk ? '120m Aman' : 'Batasi < 60m'),
            const SizedBox(height: 6),
            const _InfoRow(label: 'Batas Operasi', value: '28 km/h max'),
            const SizedBox(height: 6),
            _InfoRow(label: 'Gust', value: '${gust.round()} km/h'),
          ]);
          if (compact) {
            return Column(children: [Center(child: compass), const SizedBox(height: 12), info]);
          }
          return Row(children: [compass, const SizedBox(width: 16), Expanded(child: info)]);
        }),
      ]),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.label, required this.value});
  final String label;
  final String value;
  @override
  Widget build(BuildContext context) {
    return Row(children: [
      Expanded(child: Text(label, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w500, color: DashboardLightColors.textMuted))),
      Text(value, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
    ]);
  }
}

class _CompassPainter extends CustomPainter {
  const _CompassPainter({required this.deg, required this.color});
  final double deg;
  final Color color;
  @override
  void paint(Canvas canvas, Size size) {
    final c = Offset(size.width / 2, size.height / 2);
    final r = math.min(size.width, size.height) / 2 - 10;
    final ring = Paint()..color = const Color(0xFFE2E8F0)..style = PaintingStyle.stroke..strokeWidth = 1.2;
    canvas.drawCircle(c, r, ring);
    canvas.drawCircle(c, r * 0.66, ring);
    canvas.drawCircle(c, r * 0.33, ring..strokeWidth = 1.2);
    final cross = Paint()..color = const Color(0xFFEDF2F7)..strokeWidth = 1;
    canvas.drawLine(Offset(c.dx - r, c.dy), Offset(c.dx + r, c.dy), cross);
    canvas.drawLine(Offset(c.dx, c.dy - r), Offset(c.dx, c.dy + r), cross);

    void label(String t, Offset pos, {bool bold = false}) {
      final tp = TextPainter(text: TextSpan(text: t, style: TextStyle(fontSize: 10, fontWeight: bold ? FontWeight.w800 : FontWeight.w600, color: bold ? DashboardLightColors.text : DashboardLightColors.textMuted)), textDirection: TextDirection.ltr)..layout();
      tp.paint(canvas, pos - Offset(tp.width / 2, tp.height / 2));
    }
    label('N', Offset(c.dx, c.dy - r - 6), bold: true);
    label('S', Offset(c.dx, c.dy + r + 6));
    label('E', Offset(c.dx + r + 6, c.dy));
    label('W', Offset(c.dx - r - 6, c.dy));

    final angle = (deg - 90) * math.pi / 180.0;
    final end = c + Offset(math.cos(angle), math.sin(angle)) * (r - 8);
    final grad = Paint()
      ..shader = LinearGradient(colors: [color.withValues(alpha: 0.15), color]).createShader(Rect.fromPoints(c, end))
      ..strokeWidth = 3
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;
    canvas.drawLine(c, end, grad);
    canvas.drawCircle(c, 4, Paint()..color = color);
    const headLen = 10.0;
    final left = end + Offset(math.cos(angle + 2.5), math.sin(angle + 2.5)) * -headLen;
    final right = end + Offset(math.cos(angle - 2.5), math.sin(angle - 2.5)) * -headLen;
    final path = Path()..moveTo(end.dx, end.dy)..lineTo(left.dx, left.dy)..lineTo(right.dx, right.dy)..close();
    canvas.drawPath(path, Paint()..color = color);
  }
  @override
  bool shouldRepaint(covariant _CompassPainter old) => old.deg != deg || old.color != color;
}

class _ForecastSection extends StatelessWidget {
  const _ForecastSection({required this.slots, required this.loading});
  final List<WeatherSlot> slots;
  final bool loading;
  @override
  Widget build(BuildContext context) {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Text('Prakiraan per Slot Waktu (BMKG ITENAS)', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: DashboardLightColors.text)),
      const SizedBox(height: 10),
      if (loading && slots.isEmpty)
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFE2E8F0))),
          child: const Center(child: SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))),
        )
      else if (slots.isEmpty)
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFE2E8F0))),
          child: const Text('Prakiraan belum tersedia.', style: TextStyle(fontSize: 11, color: DashboardLightColors.textMuted)),
        )
      else
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(children: [
            for (var i = 0; i < slots.length; i++) ...[
              _ForecastSlotCard(slot: slots[i]),
              if (i != slots.length - 1) const SizedBox(width: 10),
            ],
          ]),
        ),
    ]);
  }
}

class _ForecastSlotCard extends StatelessWidget {
  const _ForecastSlotCard({required this.slot});
  final WeatherSlot slot;
  @override
  Widget build(BuildContext context) {
    final risk = _assessFlightRisk(slot);
    final ok = risk.level == _RiskLevel.safe;
    final caution = risk.level == _RiskLevel.caution;
    final color = ok ? const Color(0xFF10B981) : (caution ? const Color(0xFFF59E0B) : const Color(0xFFEF4444));
    final status = ok ? 'AMAN' : (caution ? 'WASPADA' : 'BAHAYA');
    final windKmh = _windKmh(slot.windSpeed);
    final icon = _iconFor(slot.description);

    return Container(
      width: 128,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(slot.clock, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: DashboardLightColors.text)),
        const SizedBox(height: 10),
        Icon(icon, size: 22, color: DashboardLightColors.indigo),
        const SizedBox(height: 8),
        Text(slot.temperature == null ? '--°C' : '${slot.temperature!.round()}°C', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: DashboardLightColors.text)),
        const SizedBox(height: 2),
        Text(slot.description ?? '--', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w500, color: DashboardLightColors.textMuted)),
        const SizedBox(height: 6),
        Text('Angin ${windKmh.round()} km/h', style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w500, color: DashboardLightColors.textMuted)),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          decoration: BoxDecoration(color: color.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(999), border: Border.all(color: color.withValues(alpha: 0.28))),
          child: Text(status, style: TextStyle(fontSize: 9, fontWeight: FontWeight.w800, color: color, letterSpacing: 0.3)),
        ),
      ]),
    );
  }

  IconData _iconFor(String? desc) {
    final d = (desc ?? '').toLowerCase();
    if (d.contains('hujan') || d.contains('rain')) return Icons.grain_rounded;
    if (d.contains('petir') || d.contains('thunder')) return Icons.thunderstorm_outlined;
    if (d.contains('berawan') || d.contains('cloud') || d.contains('mendung')) return Icons.cloud_outlined;
    if (d.contains('cerah') || d.contains('sun')) return Icons.wb_sunny_outlined;
    return Icons.wb_cloudy_outlined;
  }
}

class _FooterCard extends StatelessWidget {
  const _FooterCard({required this.updated, required this.source});
  final String updated;
  final String source;
  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(10), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Text('Sumber data: $source \u2022 Diperbarui $updated', style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w500, color: DashboardLightColors.textMuted)),
    );
  }
}

class _OfflineBanner extends StatelessWidget {
  const _OfflineBanner({required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(color: const Color(0xFFFFFBEB), borderRadius: BorderRadius.circular(10), border: Border.all(color: const Color(0xFFFDE68A))),
      child: Wrap(
        spacing: 8,
        runSpacing: 6,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          const Icon(Icons.cloud_off_outlined, size: 14, color: Color(0xFFB45309)),
          const Text('Offline \u2022 Gagal menjangkau BMKG', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: Color(0xFF92400E))),
          InkWell(
            onTap: onRetry,
            borderRadius: BorderRadius.circular(6),
            child: const Padding(
              padding: EdgeInsets.symmetric(horizontal: 4, vertical: 2),
              child: Text('Coba lagi', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: DashboardLightColors.indigo, decoration: TextDecoration.underline)),
            ),
          ),
        ],
      ),
    );
  }
}
