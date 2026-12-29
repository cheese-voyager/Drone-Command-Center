class WeatherSlot {
  const WeatherSlot({
    this.datetime,
    this.localTime,
    this.temperature,
    this.description,
    this.windSpeed,
    this.windDirection,
    this.windDeg,
    this.windGustKmh,
    this.humidity,
    this.rain,
    this.rainProb,
    this.visibility,
    this.cloudCover,
    this.pressureHpa,
    this.windShearMs,
    this.conditionCode,
    this.riskLevel,
    this.analysisDate,
  });

  final String? datetime;
  final String? localTime;
  final double? temperature;
  final String? description;

  /// Kecepatan angin dalam m/s (untuk kompatibilitas penuh dengan seluruh modul).
  final double? windSpeed;
  final String? windDirection;
  final double? windDeg;
  final double? windGustKmh;
  final double? humidity;
  final double? rain;
  final int? rainProb;
  final String? visibility;
  final double? cloudCover;
  final double? pressureHpa;
  final double? windShearMs;
  final String? conditionCode;
  final String? riskLevel;
  final String? analysisDate;

  factory WeatherSlot.fromJson(Map<String, dynamic> json) {
    return WeatherSlot(
      datetime: json['datetime'] as String? ?? json['utc_datetime'] as String?,
      localTime: json['local_datetime'] as String?,
      temperature: (json['t'] as num?)?.toDouble(),
      description: json['weather_desc'] as String?,
      windSpeed: (json['ws'] as num?)?.toDouble(),
      windDirection: json['wd'] as String?,
      windDeg: (json['wd_deg'] as num?)?.toDouble(),
      humidity: (json['hu'] as num?)?.toDouble(),
      rain: (json['tp'] as num?)?.toDouble(),
      visibility: json['vs_text'] as String?,
      cloudCover: (json['tcc'] as num?)?.toDouble(),
      analysisDate: json['analysis_date'] as String?,
    );
  }

  /// Parse slot dari skema terstandar `GET /api/weather`.
  factory WeatherSlot.fromStandardJson(
    Map<String, dynamic> json, {
    double? fallbackPressureHpa,
  }) {
    final timeStr = (json['time'] as String?)?.trim();
    final windKmh = (json['wind_kmh'] as num?)?.toDouble();
    final visKm = (json['visibility_km'] as num?)?.toDouble();
    final gustKmh = (json['wind_gust_kmh'] as num?)?.toDouble() ??
        (windKmh != null ? windKmh * 1.45 : null);
    final shear = (json['wind_shear_ms'] as num?)?.toDouble() ??
        (windKmh != null ? (windKmh / 25.0).clamp(0.2, 6.0).toDouble() : null);
    final condCode = json['condition_code'] as String?;
    final condText = (json['condition'] as String?) ??
        _conditionLabelFromCode(condCode);

    return WeatherSlot(
      localTime: timeStr != null && timeStr.length == 5
          ? '2026-01-01 $timeStr:00'
          : timeStr,
      temperature: (json['temp_c'] as num?)?.toDouble(),
      description: condText,
      windSpeed: windKmh != null ? windKmh / 3.6 : null,
      windDirection: json['wind_dir'] as String?,
      windDeg: (json['wind_deg'] as num?)?.toDouble(),
      windGustKmh: gustKmh,
      humidity: (json['humidity'] as num?)?.toDouble(),
      rain: (json['rain_mm'] as num?)?.toDouble(),
      rainProb: (json['rain_prob'] as num?)?.round(),
      visibility: visKm != null ? '${visKm.toStringAsFixed(1)} km' : null,
      cloudCover: (json['cloud_cover'] as num?)?.toDouble(),
      pressureHpa:
          (json['pressure_hpa'] as num?)?.toDouble() ?? fallbackPressureHpa,
      windShearMs: shear,
      conditionCode: condCode,
      riskLevel: json['risk_level'] as String?,
    );
  }

  static String _conditionLabelFromCode(String? code) {
    switch ((code ?? '').toUpperCase()) {
      case 'CLEAR':
        return 'Cerah';
      case 'PARTLY_CLOUDY':
        return 'Cerah Berawan';
      case 'FOG':
        return 'Kabut';
      case 'DRIZZLE':
        return 'Gerimis';
      case 'RAIN':
        return 'Hujan';
      case 'STORM':
        return 'Badai Petir';
      default:
        return 'Berawan';
    }
  }

  String get clock {
    final value = localTime;
    if (value != null && value.length >= 16) return value.substring(11, 16);
    if (value != null && value.length == 5 && value.contains(':')) return value;
    return '--:--';
  }
}

class WeatherForecast {
  const WeatherForecast({
    required this.location,
    required this.adm4,
    required this.slots,
    this.source = 'BMKG',
    this.updatedAtWib,
    this.currentOverride,
    this.flightScore,
    this.flightRiskStatus,
    this.maxAltM,
    this.windLimitKmh,
    this.lat,
    this.lon,
  });

  final String location;
  final String adm4;
  final List<WeatherSlot> slots;

  /// `'BMKG'` atau `'OPEN-METEO'`
  final String source;
  final String? updatedAtWib;
  final WeatherSlot? currentOverride;
  final int? flightScore;
  final String? flightRiskStatus;
  final int? maxAltM;
  final int? windLimitKmh;
  final double? lat;
  final double? lon;

  WeatherSlot? get current {
    if (currentOverride != null) return currentOverride;
    if (slots.isEmpty) return null;
    final now = DateTime.now().toUtc();
    WeatherSlot? last;
    for (final slot in slots) {
      final parsed = DateTime.tryParse(slot.datetime ?? '');
      if (parsed == null) continue;
      final utc = parsed.isUtc ? parsed : parsed.toUtc();
      if (!utc.isAfter(now)) {
        last = slot;
      } else {
        break;
      }
    }
    return last ?? slots.first;
  }

  List<WeatherSlot> get upcoming {
    final now = DateTime.now().toUtc();
    final filtered = slots.where((slot) {
      final parsed = DateTime.tryParse(slot.datetime ?? '');
      if (parsed == null) return true;
      final utc = parsed.isUtc ? parsed : parsed.toUtc();
      return !utc.isBefore(now);
    }).take(8).toList();
    return filtered.isEmpty ? slots.take(8).toList() : filtered;
  }

  /// Parse response JSON terstandar dari backend `GET /api/weather`.
  factory WeatherForecast.fromBackendJson(Map<String, dynamic> json) {
    final source = ((json['source'] as String?) ?? 'BMKG').toUpperCase();
    final location = ((json['location_name'] as String?) ?? 'ITENAS, BANDUNG')
        .trim()
        .toUpperCase();
    final adm4 = (json['adm4'] as String?) ?? '';
    final updatedAt = json['updated_at'] as String?;
    final currentMap = json['current'] is Map<String, dynamic>
        ? json['current'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final riskMap = json['flight_risk'] is Map<String, dynamic>
        ? json['flight_risk'] as Map<String, dynamic>
        : const <String, dynamic>{};

    final pressureHpa = (currentMap['pressure_hpa'] as num?)?.toDouble();
    final currentSlot = currentMap.isNotEmpty
        ? WeatherSlot.fromStandardJson(
            currentMap,
            fallbackPressureHpa: pressureHpa,
          )
        : null;

    final rawSlots = (json['slots'] as List<dynamic>?) ?? const <dynamic>[];
    final parsedSlots = rawSlots
        .whereType<Map<String, dynamic>>()
        .map(
          (item) => WeatherSlot.fromStandardJson(
            item,
            fallbackPressureHpa: pressureHpa,
          ),
        )
        .toList();

    return WeatherForecast(
      location: location,
      adm4: adm4,
      slots: parsedSlots,
      source: source,
      updatedAtWib: updatedAt,
      currentOverride: currentSlot,
      flightScore: (riskMap['score'] as num?)?.round(),
      flightRiskStatus: (riskMap['status'] as String?)?.toUpperCase(),
      maxAltM: (riskMap['max_alt_m'] as num?)?.round(),
      windLimitKmh: (riskMap['wind_limit_kmh'] as num?)?.round(),
      lat: (json['lat'] as num?)?.toDouble(),
      lon: (json['lon'] as num?)?.toDouble(),
    );
  }
}
