import 'package:flutter/material.dart';

import '../../../core/config/app_config.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/datasources/weather_remote_datasource.dart';
import '../../../data/models/weather.dart';
import '../../../data/services/weather_location_resolver.dart';
import '../../../shared/widgets/ambient_crimson_background.dart';
import '../../../shared/widgets/dotwave_header.dart';
import '../../../shared/widgets/hud_panel.dart';
import '../../dashboard/providers/dashboard_provider.dart';
import '../widgets/weather_forecast_strip.dart';
import '../widgets/weather_metrics_strip.dart';
import '../widgets/weather_sync_bar.dart';
import '../widgets/wind_rose_radar_hero.dart';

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
      reason:
          'Data angin dan hujan belum lengkap; penilaian otomatis dinonaktifkan.',
    );
  }
  return WeatherRisk(
    label: 'AMAN TERBANG',
    tone: PillTone.ok,
    reason:
        'Angin ${wind.toStringAsFixed(1)} m/s \u2022 hujan ${rain.toStringAsFixed(1)} mm.',
  );
}

class _FlightEval {
  const _FlightEval({
    required this.level,
    required this.score,
  });

  final _RiskLevel level;
  final int score;

  String get pillText => switch (level) {
        _RiskLevel.safe => 'AMAN',
        _RiskLevel.caution => 'WASPADA',
        _RiskLevel.danger => 'BAHAYA',
      };

  Color get color => switch (level) {
        _RiskLevel.safe => AppColors.statusSafe,
        _RiskLevel.caution => AppColors.statusWarning,
        _RiskLevel.danger => AppColors.accentRed,
      };
}

_FlightEval _evaluateSlot(WeatherSlot? slot) {
  if (slot == null) {
    return const _FlightEval(level: _RiskLevel.caution, score: 0);
  }
  final windKmh = (slot.windSpeed ?? 0) * 3.6;
  final gustKmh = slot.windGustKmh ?? (windKmh * 1.45);
  final rain = slot.rain ?? 0;
  final visKm = _parseVisibilityKm(slot.visibility);

  var score = 100 - (windKmh * 0.9).round();
  if (windKmh > 28 || rain > 2.0 || (visKm != null && visKm < 2.0)) {
    score -= 42;
  } else if (windKmh > 18 ||
      gustKmh > 28 ||
      rain > 0.5 ||
      (visKm != null && visKm < 4.0)) {
    score -= 18;
  }
  score = score.clamp(0, 100);
  final level = score >= 75
      ? _RiskLevel.safe
      : (score >= 50 ? _RiskLevel.caution : _RiskLevel.danger);
  return _FlightEval(level: level, score: score);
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

String _windDirShort(String? dir) {
  if (dir == null || dir.trim().isEmpty) return 'NE';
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
    case 'NNE': return 22;
    case 'NE': return 42;
    case 'ENE': return 68;
    case 'E': return 90;
    case 'ESE': return 112;
    case 'SE': return 135;
    case 'SSE': return 158;
    case 'S': return 180;
    case 'SSW': return 202;
    case 'SW': return 225;
    case 'WSW': return 248;
    case 'W': return 270;
    case 'WNW': return 292;
    case 'NW': return 315;
    case 'NNW': return 338;
    default: return 42;
  }
}

/// Halaman `CUACA & METEO` (`/weather`) — Avionics Wind Rose Radar dengan
/// Auto-Location GPS (Drone -> Device/Browser -> ITENAS) & Dual-Layer Fetch
/// (Backend BMKG ADM4 -> Client Fallback Open-Meteo).
class WeatherPage extends StatefulWidget {
  const WeatherPage({
    super.key,
    required this.provider,
    this.onOpenMenu,
    this.service,
    this.locationResolver,
  });

  static const fallbackLat = WeatherLocationResolver.itenasLat;
  static const fallbackLon = WeatherLocationResolver.itenasLon;

  final DashboardProvider provider;
  final VoidCallback? onOpenMenu;
  final WeatherService? service;
  final WeatherLocationResolver? locationResolver;

  @override
  State<WeatherPage> createState() => _WeatherPageState();
}

class _WeatherPageState extends State<WeatherPage> {
  late final WeatherService _service;
  late final bool _ownsService;
  late final WeatherLocationResolver _resolver;

  WeatherForecast? _forecast;
  String? _error;
  bool _loading = true;
  DateTime? _updatedAt;
  double? _lastFetchLat;
  double? _lastFetchLon;
  int _selectedSlotIndex = 0;

  @override
  void initState() {
    super.initState();
    _ownsService = widget.service == null;
    _service = widget.service ?? WeatherService();
    _resolver = widget.locationResolver ?? const WeatherLocationResolver();
    widget.provider.addListener(_onTelemetryChanged);
    _load(force: true);
  }

  @override
  void dispose() {
    widget.provider.removeListener(_onTelemetryChanged);
    if (_ownsService) _service.close();
    super.dispose();
  }

  void _onTelemetryChanged() {
    if (!mounted || _loading) return;
    final s = widget.provider.status;
    if (!WeatherLocationResolver.isValidCoordinate(s.lat, s.lon)) return;
    final shouldRefresh = WeatherLocationResolver.shouldAutoRefresh(
      nextLat: s.lat!,
      nextLon: s.lon!,
      lastLat: _lastFetchLat,
      lastLon: _lastFetchLon,
      lastFetchedAt: _updatedAt,
    );
    if (shouldRefresh) {
      _load(force: false);
    }
  }

  Future<void> _load({bool force = false}) async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final status = widget.provider.status;
      final resolved = await _resolver.resolve(
        droneLat: status.lat,
        droneLon: status.lon,
      );
      if (!mounted) return;

      final shouldFetch = WeatherLocationResolver.shouldAutoRefresh(
        nextLat: resolved.lat,
        nextLon: resolved.lon,
        lastLat: _lastFetchLat,
        lastLon: _lastFetchLon,
        lastFetchedAt: _updatedAt,
        force: force,
      );
      if (!shouldFetch) {
        setState(() => _loading = false);
        return;
      }

      final value = await _service.fetch(
        resolved.lat,
        resolved.lon,
        force: force,
      );
      if (!mounted) return;
      setState(() {
        _forecast = value;
        _updatedAt = DateTime.now();
        _lastFetchLat = resolved.lat;
        _lastFetchLon = resolved.lon;
        _selectedSlotIndex = 0;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String _formatWib(DateTime? dt) {
    if (dt == null) return '--:-- WIB';
    String two(int v) => v.toString().padLeft(2, '0');
    return '${two(dt.hour)}:${two(dt.minute)} WIB';
  }

  String _headerSubtitle() {
    final fc = _forecast;
    if (fc == null) return 'BMKG STATION \u2022 ITENAS BANDUNG';
    final loc = fc.location.trim().isEmpty
        ? 'ITENAS BANDUNG'
        : fc.location.trim().toUpperCase();
    return '${fc.source} \u2022 $loc';
  }

  String _updatedBarLabel() {
    final fc = _forecast;
    if (fc != null) {
      final loc = fc.location.trim().isEmpty
          ? 'ITENAS'
          : fc.location.trim().toUpperCase();
      final stamp = fc.updatedAtWib ?? _formatWib(_updatedAt);
      return '${fc.source} $loc \u2022 DIPERBARUI $stamp';
    }
    if (_loading) return 'BMKG ITENAS \u2022 MENYINKRONKAN...';
    return 'BMKG ITENAS \u2022 OFFLINE';
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<bool>(
      valueListenable: AppConfig.dummyMode,
      builder: (context, _, __) {
        return AnimatedBuilder(
          animation: widget.provider,
          builder: (context, _) {
            final forecast = _forecast;
            final allSlots = forecast?.slots ?? const <WeatherSlot>[];
            final previewSlots = allSlots.take(6).toList();
            final safeIdx = previewSlots.isEmpty
                ? 0
                : _selectedSlotIndex.clamp(0, previewSlots.length - 1);

            final activeSlot = (safeIdx == 0 && forecast?.currentOverride != null)
                ? forecast!.currentOverride
                : (previewSlots.isNotEmpty
                    ? previewSlots[safeIdx]
                    : forecast?.current);

            final hasData = activeSlot != null;
            final eval = (safeIdx == 0 &&
                    forecast?.flightScore != null &&
                    forecast?.flightRiskStatus != null)
                ? _FlightEval(
                    level: switch (forecast!.flightRiskStatus!) {
                      'AMAN' => _RiskLevel.safe,
                      'BAHAYA' => _RiskLevel.danger,
                      _ => _RiskLevel.caution,
                    },
                    score: forecast.flightScore!,
                  )
                : _evaluateSlot(activeSlot);

            final windMs = activeSlot?.windSpeed;
            final windKmh = windMs != null ? windMs * 3.6 : null;
            final gustKmh = activeSlot?.windGustKmh ??
                (windKmh != null ? windKmh * 1.45 : null);
            final dirShort = _windDirShort(activeSlot?.windDirection);
            final dirDeg = activeSlot?.windDeg ??
                _windDirDeg(activeSlot?.windDirection);
            final shearMs = activeSlot?.windShearMs ??
                (windKmh != null
                    ? (windKmh / 25.0).clamp(0.2, 6.0).toDouble()
                    : null);

            final desc = (activeSlot?.description ?? '').trim();
            final hum = activeSlot?.humidity;
            final condSummary = hasData
                ? '${desc.isEmpty ? "BERAWAN" : desc.toUpperCase()} \u2022 RH ${hum != null ? "${hum.round()}%" : "--%"}'
                : '-- \u2022 RH --%';

            final rain = activeSlot?.rain;
            final rainProb = activeSlot?.rainProb ??
                (rain == null
                    ? null
                    : (rain >= 3.0
                        ? 85
                        : (rain >= 0.8 ? 55 : (rain > 0 ? 30 : 15))));
            final visKm = _parseVisibilityKm(activeSlot?.visibility);
            final cloudPct = activeSlot?.cloudCover ??
                (hasData
                    ? (desc.toLowerCase().contains('cerah')
                        ? 15.0
                        : (desc.toLowerCase().contains('hujan') ? 75.0 : 35.0))
                    : null);

            final slotSummaries = [
              for (final slot in previewSlots)
                WeatherSlotSummary(
                  slot: slot,
                  riskColor: _slotRiskColor(slot),
                  windKmh: (slot.windSpeed ?? 0) * 3.6,
                ),
            ];

            final online = _error == null && hasData;

            return AmbientCrimsonBackground(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // A. Sticky Header seragam dengan lokasi & sumber dinamis
                  DotwaveHeader(
                    title: 'CUACA & METEO',
                    subtitle: _headerSubtitle(),
                    ready: online,
                    statusText: eval.pillText,
                    statusColor: eval.color,
                    onMenu: widget.onOpenMenu,
                  ),

                  // Banner hairline amber hanya muncul saat benar-benar offline
                  if (_error != null)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
                      child: _BmkgOfflineBanner(
                        loading: _loading,
                        onRetry: () => _load(force: true),
                      ),
                    ),

                  // Konten scrollable borderless di atas kanvas obsidian
                  Expanded(
                    child: ListView(
                      padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
                      children: [
                        // B. Hero Section — Tactical Wind Rose Radar + Bar Batas Angin
                        WindRoseRadarHero(
                          hasData: hasData,
                          flightScore: hasData ? eval.score : null,
                          temperatureC: activeSlot?.temperature,
                          conditionSummary: condSummary,
                          windKmh: windKmh,
                          gustKmh: gustKmh,
                          windDirShort: dirShort,
                          windDirDeg: dirDeg,
                          shearMs: shearMs,
                        ),
                        const SizedBox(height: 14),

                        // C. Strip Metrik Meteorologi (4 kolom borderless)
                        WeatherMetricsStrip(
                          hasData: hasData,
                          pressureHpa: activeSlot?.pressureHpa,
                          humidityPct: hum,
                          rainMmH: rain,
                          rainProbPct: rainProb,
                          visibilityKm: visKm,
                          cloudCoverPct: cloudPct,
                          shearMs: shearMs,
                        ),
                        const SizedBox(height: 16),

                        // D. Section Prakiraan Slot Waktu (interaktif)
                        WeatherForecastStrip(
                          items: slotSummaries,
                          selectedIndex: safeIdx,
                          loading: _loading,
                          onSelect: (i) =>
                              setState(() => _selectedSlotIndex = i),
                        ),
                      ],
                    ),
                  ),

                  // E. Fixed Bottom Status & Sync Bar (dinamis mengikuti sumber & lokasi)
                  WeatherSyncBar(
                    online: online,
                    loading: _loading,
                    updatedLabel: _updatedBarLabel(),
                    onSync: () => _load(force: true),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  Color _slotRiskColor(WeatherSlot slot) {
    switch ((slot.riskLevel ?? '').toUpperCase()) {
      case 'AMAN':
        return AppColors.statusSafe;
      case 'BAHAYA':
        return AppColors.accentRed;
      case 'WASPADA':
        return AppColors.statusWarning;
      default:
        return _evaluateSlot(slot).color;
    }
  }
}

/// Banner hairline amber tepat di bawah header saat internet/cuaca gagal dijangkau.
class _BmkgOfflineBanner extends StatelessWidget {
  const _BmkgOfflineBanner({
    required this.loading,
    required this.onRetry,
  });

  final bool loading;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
      decoration: BoxDecoration(
        color: const Color(0xFF1A1408),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(
          color: AppColors.statusWarning.withValues(alpha: 0.40),
          width: 1,
        ),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(
              '\u2022 OFFLINE \u2022 GAGAL MENJANGKAU BMKG',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: AppTextStyles.mono(
                color: AppColors.statusWarning,
                size: 9.2,
                weight: FontWeight.w600,
                letterSpacing: 0.5,
              ),
            ),
          ),
          const SizedBox(width: 8),
          Material(
            color: AppColors.statusWarning.withValues(alpha: 0.14),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(7),
              side: BorderSide(
                color: AppColors.statusWarning.withValues(alpha: 0.50),
                width: 1,
              ),
            ),
            child: InkWell(
              onTap: loading ? null : onRetry,
              borderRadius: BorderRadius.circular(7),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                child: Text(
                  'COBA LAGI',
                  style: AppTextStyles.mono(
                    color: AppColors.statusWarning,
                    size: 9.0,
                    weight: FontWeight.w700,
                    letterSpacing: 0.5,
                    height: 1.0,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
