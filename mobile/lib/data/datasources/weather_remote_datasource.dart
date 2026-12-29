import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;

import 'package:http/http.dart' as http;

import '../../core/config/app_config.dart';
import '../models/weather.dart';
import '../services/weather_location_resolver.dart';
import 'dummy_weather.dart';

/// Service cuaca dual-layer (100% aman di Web Chrome & Android, tanpa `dart:io`):
/// 1. Utama: `GET {backendUrl}/api/weather?lat=...&lon=...` (BMKG Auto-ADM4 via backend).
/// 2. Fallback Client-Side: langsung ke Open-Meteo API (bebas CORS) jika backend offline.
class WeatherService {
  WeatherService({
    this.timeout = const Duration(seconds: 6),
    http.Client? client,
  }) : _client = client ?? http.Client();

  final Duration timeout;
  final http.Client _client;

  static const _knownLocations = <(double, double, double, String)>[
    (-6.89723, 107.63587, 3.5, 'CIKUTRA, BANDUNG'),
    (-6.91474, 107.60981, 6.0, 'BANDUNG'),
    (-6.87222, 107.54250, 5.0, 'CIMAHI'),
    (-6.17539, 106.82715, 10.0, 'JAKARTA PUSAT'),
    (-6.26149, 106.81060, 10.0, 'JAKARTA SELATAN'),
    (-6.59715, 106.80604, 8.0, 'BOGOR'),
    (-7.25747, 112.75209, 10.0, 'SURABAYA'),
    (-7.79558, 110.36949, 8.0, 'YOGYAKARTA'),
    (-6.96667, 110.41667, 8.0, 'SEMARANG'),
    (-8.67046, 115.21263, 10.0, 'DENPASAR'),
  ];

  static const _cardinals = <String>[
    'N', 'NNE', 'NE', 'ENE',
    'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW',
    'W', 'WNW', 'NW', 'NNW',
  ];

  Future<WeatherForecast> fetch(
    double lat,
    double lon, {
    bool force = false,
  }) async {
    if (AppConfig.dummyMode.value) return DummyWeatherForecast.build(lat, lon);

    // Layer 1: Backend proxy `/api/weather` (BMKG Auto-ADM4 + Open-Meteo fallback)
    try {
      final backendData = await _fetchFromBackend(lat, lon, force: force);
      if (backendData != null) return backendData;
    } catch (_) {
      // Lanjut otomatis ke Layer 2 (Open-Meteo client-side fallback)
    }

    // Layer 2: Fallback langsung ke Open-Meteo API (bebas CORS di Flutter Web)
    return _fetchFromOpenMeteo(lat, lon);
  }

  void close() => _client.close();

  Future<WeatherForecast?> _fetchFromBackend(
    double lat,
    double lon, {
    bool force = false,
  }) async {
    final query = 'lat=${lat.toStringAsFixed(6)}&lon=${lon.toStringAsFixed(6)}'
        '${force ? '&force=true' : ''}';
    final uri = AppConfig.uri('/api/weather?$query');
    final response = await _client
        .get(uri, headers: const {'Accept': 'application/json'})
        .timeout(timeout);
    if (response.statusCode != 200) return null;
    final decoded = jsonDecode(response.body);
    if (decoded is! Map<String, dynamic>) return null;
    return WeatherForecast.fromBackendJson(decoded);
  }

  Future<WeatherForecast> _fetchFromOpenMeteo(double lat, double lon) async {
    final uri = Uri.parse(
      'https://api.open-meteo.com/v1/forecast?'
      'latitude=${lat.toStringAsFixed(6)}&longitude=${lon.toStringAsFixed(6)}'
      '&current=temperature_2m,relative_humidity_2m,precipitation,cloud_cover,'
      'surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code'
      '&hourly=temperature_2m,precipitation_probability,wind_speed_10m,'
      'weather_code,visibility'
      '&timezone=Asia%2FJakarta&forecast_days=1',
    );

    try {
      final response = await _client
          .get(uri, headers: const {'Accept': 'application/json'})
          .timeout(timeout);
      if (response.statusCode != 200) {
        throw WeatherException('Open-Meteo HTTP ${response.statusCode}');
      }
      final raw = jsonDecode(response.body);
      if (raw is! Map<String, dynamic> || raw['current'] is! Map<String, dynamic>) {
        throw const WeatherException('Format Open-Meteo tidak valid.');
      }
      return _normalizeOpenMeteo(raw, lat, lon);
    } on WeatherException {
      rethrow;
    } on TimeoutException {
      throw const WeatherException('Koneksi cuaca timeout. Periksa internet.');
    } on http.ClientException {
      throw const WeatherException('Gagal menjangkau server cuaca.');
    } catch (e) {
      throw WeatherException('Gagal memuat cuaca: $e');
    }
  }

  WeatherForecast _normalizeOpenMeteo(
    Map<String, dynamic> raw,
    double lat,
    double lon,
  ) {
    final cur = raw['current'] as Map<String, dynamic>;
    final hourly = raw['hourly'] is Map<String, dynamic>
        ? raw['hourly'] as Map<String, dynamic>
        : const <String, dynamic>{};

    final tempC = (cur['temperature_2m'] as num?)?.toDouble() ?? 26.0;
    final humidity = (cur['relative_humidity_2m'] as num?)?.toDouble() ?? 70.0;
    final rainMm = (cur['precipitation'] as num?)?.toDouble() ?? 0.0;
    final cloudCover = (cur['cloud_cover'] as num?)?.toDouble() ?? 35.0;
    final pressureHpa = (cur['surface_pressure'] as num?)?.toDouble();
    final windKmh = (cur['wind_speed_10m'] as num?)?.toDouble() ?? 0.0;
    final gustKmh =
        (cur['wind_gusts_10m'] as num?)?.toDouble() ?? (windKmh * 1.45);
    final windDeg =
        ((cur['wind_direction_10m'] as num?)?.toDouble() ?? 42.0) % 360.0;
    final windDir = _degToCardinal(windDeg);
    final wcode = (cur['weather_code'] as num?)?.toInt();
    final (condLabel, condCode) = _wmoCondition(wcode);
    final shearMs = (windKmh / 25.0).clamp(0.2, 6.0).toDouble();

    final times = (hourly['time'] as List<dynamic>?) ?? const <dynamic>[];
    final hTemps =
        (hourly['temperature_2m'] as List<dynamic>?) ?? const <dynamic>[];
    final hProbs = (hourly['precipitation_probability'] as List<dynamic>?) ??
        const <dynamic>[];
    final hWinds =
        (hourly['wind_speed_10m'] as List<dynamic>?) ?? const <dynamic>[];
    final hCodes =
        (hourly['weather_code'] as List<dynamic>?) ?? const <dynamic>[];
    final hVis = (hourly['visibility'] as List<dynamic>?) ?? const <dynamic>[];

    final nowWib = DateTime.now().toUtc().add(const Duration(hours: 7));
    final curIdx = times.isEmpty
        ? 0
        : nowWib.hour.clamp(0, times.length - 1);

    final curVisRaw = curIdx < hVis.length ? (hVis[curIdx] as num?)?.toDouble() : null;
    final visKm = curVisRaw != null
        ? (curVisRaw > 100 ? curVisRaw / 1000.0 : curVisRaw)
        : 10.0;
    final curProb = curIdx < hProbs.length && hProbs[curIdx] is num
        ? (hProbs[curIdx] as num).round()
        : (rainMm > 0.5 ? 55 : 15);

    final slots = <WeatherSlot>[];
    if (times.isNotEmpty) {
      final startH = (nowWib.hour ~/ 3) * 3;
      var indices = <int>[
        for (var h = startH; h < times.length; h += 3) h,
      ].take(6).toList();
      if (indices.length < 4) {
        final fallbackStart = math.max(0, times.length - 12);
        indices = <int>[
          for (var h = fallbackStart; h < times.length; h += 3) h,
        ].take(6).toList();
      }
      for (final idx in indices) {
        final tStr = times[idx].toString();
        final sTemp = idx < hTemps.length && hTemps[idx] is num
            ? (hTemps[idx] as num).toDouble()
            : tempC;
        final sWindKmh = idx < hWinds.length && hWinds[idx] is num
            ? (hWinds[idx] as num).toDouble()
            : windKmh;
        final sProb = idx < hProbs.length && hProbs[idx] is num
            ? (hProbs[idx] as num).round()
            : curProb;
        final sCode = idx < hCodes.length && hCodes[idx] is num
            ? (hCodes[idx] as num).toInt()
            : wcode;
        final (sCond, sCondCode) = _wmoCondition(sCode);
        final sVisRaw =
            idx < hVis.length && hVis[idx] is num ? (hVis[idx] as num).toDouble() : null;
        final sVisKm = sVisRaw != null
            ? (sVisRaw > 100 ? sVisRaw / 1000.0 : sVisRaw)
            : visKm;
        final sRainEst = sProb >= 75 ? 2.5 : (sProb >= 50 ? 0.8 : 0.0);
        final (_, sRiskStatus) =
            _evaluateRisk(sWindKmh, sWindKmh * 1.45, sRainEst, sVisKm);

        slots.add(
          WeatherSlot(
            localTime: tStr,
            temperature: sTemp,
            description: sCond,
            conditionCode: sCondCode,
            windSpeed: sWindKmh / 3.6,
            windDirection: windDir,
            windDeg: windDeg,
            windGustKmh: sWindKmh * 1.45,
            humidity: humidity,
            rain: sRainEst,
            rainProb: sProb,
            visibility: '${sVisKm.toStringAsFixed(1)} km',
            cloudCover: cloudCover,
            pressureHpa: pressureHpa,
            windShearMs: (sWindKmh / 25.0).clamp(0.2, 6.0).toDouble(),
            riskLevel: sRiskStatus,
          ),
        );
      }
    }

    final (score, riskStatus) =
        _evaluateRisk(windKmh, gustKmh, rainMm, visKm);
    String two(int v) => v.toString().padLeft(2, '0');

    final currentSlot = WeatherSlot(
      localTime: nowWib.toIso8601String(),
      temperature: tempC,
      description: condLabel,
      conditionCode: condCode,
      windSpeed: windKmh / 3.6,
      windDirection: windDir,
      windDeg: windDeg,
      windGustKmh: gustKmh,
      humidity: humidity,
      rain: rainMm,
      rainProb: curProb,
      visibility: '${visKm.toStringAsFixed(1)} km',
      cloudCover: cloudCover,
      pressureHpa: pressureHpa,
      windShearMs: shearMs,
      riskLevel: riskStatus,
    );

    return WeatherForecast(
      location: _guessLocationName(lat, lon),
      adm4: '',
      slots: slots,
      source: 'OPEN-METEO',
      updatedAtWib: '${two(nowWib.hour)}:${two(nowWib.minute)} WIB',
      currentOverride: currentSlot,
      flightScore: score,
      flightRiskStatus: riskStatus,
      maxAltM: windKmh <= 28.0 ? 120 : 60,
      windLimitKmh: 28,
      lat: lat,
      lon: lon,
    );
  }

  static String _guessLocationName(double lat, double lon) {
    String? best;
    var bestDist = double.infinity;
    for (final entry in _knownLocations) {
      final d = WeatherLocationResolver.haversineKm(lat, lon, entry.$1, entry.$2);
      if (d <= entry.$3 && d < bestDist) {
        bestDist = d;
        best = entry.$4;
      }
    }
    return best ?? '${lat.toStringAsFixed(2)}, ${lon.toStringAsFixed(2)}';
  }

  static String _degToCardinal(double deg) {
    final idx = (((deg % 360.0) + 11.25) ~/ 22.5) % 16;
    return _cardinals[idx];
  }

  static (String, String) _wmoCondition(int? code) {
    if (code == null) return ('Berawan', 'CLOUDY');
    if (code == 0) return ('Cerah', 'CLEAR');
    if (code == 1 || code == 2) return ('Cerah Berawan', 'PARTLY_CLOUDY');
    if (code == 3) return ('Berawan', 'CLOUDY');
    if (code == 45 || code == 48) return ('Kabut', 'FOG');
    if (code >= 51 && code <= 57) return ('Gerimis', 'DRIZZLE');
    if (code == 61 || code == 80) return ('Hujan Ringan', 'RAIN');
    if (code == 63 || code == 81) return ('Hujan Sedang', 'RAIN');
    if (code == 65 || code == 66 || code == 67 || code == 82) {
      return ('Hujan Lebat', 'RAIN');
    }
    if (code >= 95) return ('Badai Petir', 'STORM');
    return ('Berawan', 'CLOUDY');
  }

  static (int, String) _evaluateRisk(
    double windKmh,
    double gustKmh,
    double rainMm,
    double visKm,
  ) {
    var score = (100 - windKmh * 0.9).round();
    if (windKmh > 28.0 || rainMm > 2.0 || visKm < 2.0) {
      score -= 42;
    } else if (windKmh > 18.0 ||
        gustKmh > 28.0 ||
        rainMm > 0.5 ||
        visKm < 4.0) {
      score -= 18;
    }
    score = score.clamp(0, 100);
    final status = score >= 75
        ? 'AMAN'
        : (score >= 50 ? 'WASPADA' : 'BAHAYA');
    return (score, status);
  }
}

class WeatherException implements Exception {
  const WeatherException(this.message);

  final String message;

  @override
  String toString() => message;
}
