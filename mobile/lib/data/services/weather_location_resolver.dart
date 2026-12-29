import 'dart:math' as math;

import 'weather_geo_stub.dart'
    if (dart.library.js_interop) 'weather_geo_web.dart' as geo_platform;

enum WeatherLocationSource { droneGps, deviceGps, fallbackItenas }

class ResolvedWeatherLocation {
  const ResolvedWeatherLocation({
    required this.lat,
    required this.lon,
    required this.source,
  });

  final double lat;
  final double lon;
  final WeatherLocationSource source;
}

typedef DeviceGeoLocator = Future<(double, double)?> Function();

/// Resolver koordinat otomatis untuk `/weather` dengan 3 prioritas:
/// 1. GPS live dari telemetri drone (valid & bukan 0.0, 0.0)
/// 2. GPS perangkat / browser (jika izin ditolak lanjut ke Prioritas 3 tanpa crash)
/// 3. Fallback koordinat ITENAS Bandung (-6.89723, 107.63587)
class WeatherLocationResolver {
  const WeatherLocationResolver({this.deviceLocator});

  static const double itenasLat = -6.89723;
  static const double itenasLon = 107.63587;
  static const double autoRefreshDistanceKm = 1.5;
  static const Duration autoRefreshMaxAge = Duration(minutes: 10);

  final DeviceGeoLocator? deviceLocator;

  static bool isValidCoordinate(double? lat, double? lon) {
    if (lat == null || lon == null) return false;
    if (!lat.isFinite || !lon.isFinite) return false;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return false;
    if (lat.abs() < 1e-6 && lon.abs() < 1e-6) return false;
    return true;
  }

  /// Jarak Haversine dalam kilometer antara 2 titik koordinat.
  static double haversineKm(
    double lat1,
    double lon1,
    double lat2,
    double lon2,
  ) {
    const earthRadiusKm = 6371.0;
    final p1 = lat1 * math.pi / 180.0;
    final p2 = lat2 * math.pi / 180.0;
    final dp = (lat2 - lat1) * math.pi / 180.0;
    final dl = (lon2 - lon1) * math.pi / 180.0;
    final a = math.sin(dp / 2) * math.sin(dp / 2) +
        math.cos(p1) * math.cos(p2) * math.sin(dl / 2) * math.sin(dl / 2);
    final c = 2 * math.asin(math.min(1.0, math.sqrt(a)));
    return earthRadiusKm * c;
  }

  /// Menentukan apakah perlu auto-refresh cuaca (anti-spam):
  /// - Belum pernah fetch, ATAU
  /// - Berpindah > 1,5 km, ATAU
  /// - Jeda waktu > 10 menit, ATAU
  /// - Paksa refresh (`force == true`).
  static bool shouldAutoRefresh({
    required double nextLat,
    required double nextLon,
    required double? lastLat,
    required double? lastLon,
    required DateTime? lastFetchedAt,
    DateTime? now,
    bool force = false,
  }) {
    if (force) return true;
    if (lastFetchedAt == null || lastLat == null || lastLon == null) {
      return true;
    }
    final distKm = haversineKm(lastLat, lastLon, nextLat, nextLon);
    if (distKm > autoRefreshDistanceKm) return true;
    final age = (now ?? DateTime.now()).difference(lastFetchedAt);
    if (age > autoRefreshMaxAge) return true;
    return false;
  }

  Future<ResolvedWeatherLocation> resolve({
    double? droneLat,
    double? droneLon,
  }) async {
    // Prioritas 1: GPS live dari telemetri drone
    if (isValidCoordinate(droneLat, droneLon)) {
      return ResolvedWeatherLocation(
        lat: droneLat!,
        lon: droneLon!,
        source: WeatherLocationSource.droneGps,
      );
    }

    // Prioritas 2: GPS perangkat / browser (aman saat izin ditolak)
    try {
      final deviceCoord = deviceLocator != null
          ? await deviceLocator!()
          : await geo_platform.getBrowserGeolocation();
      if (deviceCoord != null &&
          isValidCoordinate(deviceCoord.$1, deviceCoord.$2)) {
        return ResolvedWeatherLocation(
          lat: deviceCoord.$1,
          lon: deviceCoord.$2,
          source: WeatherLocationSource.deviceGps,
        );
      }
    } catch (_) {
      // Lanjut ke Prioritas 3 tanpa crash
    }

    // Prioritas 3: Fallback koordinat ITENAS Bandung
    return const ResolvedWeatherLocation(
      lat: itenasLat,
      lon: itenasLon,
      source: WeatherLocationSource.fallbackItenas,
    );
  }
}
