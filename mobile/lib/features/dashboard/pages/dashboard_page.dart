import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/datasources/weather_remote_datasource.dart';
import '../../../data/models/drop_point.dart';
import '../../../data/models/motor_info.dart';
import '../../../data/models/weather.dart';
import '../../../data/services/battery_metrics.dart';
import '../../../data/services/flight_summary.dart';
import '../../../shared/widgets/ambient_crimson_background.dart';
import '../../../shared/widgets/dotwave_header.dart';
import '../../weather/pages/weather_page.dart';
import '../providers/dashboard_provider.dart';
import '../widgets/battery_cell_bar.dart';
import '../widgets/imu_dial.dart';
import '../widgets/overview_map_card.dart';
import '../widgets/tactical_compass.dart';

export '../../../data/services/battery_metrics.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({
    super.key,
    required this.provider,
    this.onOpenMap,
    this.onOpenDrop,
    this.onOpenHistory,
    this.onOpenWeather,
    this.onOpenThruster,
    this.onOpenSettings,
    this.onOpenMenu,
    this.onOpenBattery,
  });

  final DashboardProvider provider;
  final VoidCallback? onOpenMap;
  final VoidCallback? onOpenDrop;
  final VoidCallback? onOpenHistory;
  final VoidCallback? onOpenWeather;
  final VoidCallback? onOpenThruster;
  final VoidCallback? onOpenSettings;
  final VoidCallback? onOpenMenu;
  final VoidCallback? onOpenBattery;

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  final WeatherService _weatherService = WeatherService();
  Future<WeatherForecast?>? _weatherFuture;
  String? _weatherKey;

  static const double _fallbackLat = -6.89723;
  static const double _fallbackLon = 107.63587;

  @override
  void dispose() {
    _weatherService.close();
    super.dispose();
  }

  void _ensureWeather(double lat, double lon) {
    final key = '${lat.toStringAsFixed(3)},${lon.toStringAsFixed(3)}';
    if (_weatherKey == key && _weatherFuture != null) return;
    _weatherKey = key;
    _weatherFuture = _weatherService
        .fetch(lat, lon)
        .then<WeatherForecast?>((v) => v)
        .catchError((_) => null);
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.provider,
      builder: (context, _) {
        final p = widget.provider;
        final s = p.status;

        // Validated coordinates with ITENAS fallback (-6.89723, 107.63587)
        final hasValidGps = isValidGeoCoord(s.lat, s.lon);
        final lat = hasValidGps ? s.lat! : _fallbackLat;
        final lon = hasValidGps ? s.lon! : _fallbackLon;
        _ensureWeather(lat, lon);

        final connected = p.backendOnline || s.connected;

        // Heading (Hero Compass & UAV map orientation)
        final rawHeading = s.nav.headingDeg ?? s.yaw ?? 142.0;
        final headingDeg = ((rawHeading % 360) + 360) % 360;
        final headingText =
            '${headingDeg.round()}\u00B0 ${headingCardinal(headingDeg)}';

        // IMU Yaw (bind dari state yaw IMU, fallback ke heading jika belum terpisah)
        final rawYaw = s.yaw ?? headingDeg;
        final yawDeg = ((rawYaw % 360) + 360) % 360;
        final yawText = '${yawDeg.round()}\u00B0 ${headingCardinal(yawDeg)}';

        final alt = s.nav.altRelM ?? s.alt ?? 8.3;
        final speed = s.nav.groundspeedMps ?? s.speed ?? 8.0;
        final mode = (s.mode == null || s.mode!.isEmpty) ? 'GUIDED' : s.mode!;
        final sats = s.gps.satellitesVisible ?? s.satellites ?? 12;

        final totalWp = (s.mission.totalWp != null && s.mission.totalWp! > 0)
            ? s.mission.totalWp!
            : 29;
        final currentWp = (s.mission.currentWp != null && s.mission.currentWp! >= 0)
            ? s.mission.currentWp!.clamp(0, totalWp)
            : 12;
        final wpFraction = (currentWp / totalWp).clamp(0.0, 1.0);

        // Battery metrics (auto 6S/4S + voltage fallback when remaining_percent == 0)
        final battery = ResolvedBatteryMetrics.fromStatus(s);

        // Seed (CH9)
        final hasSeedTelemetry = s.seed.loaded > 0 || s.seed.dropped > 0;
        final seedLoaded =
            hasSeedTelemetry ? (s.seed.loaded > 0 ? s.seed.loaded : 100) : 100;
        final seedRemaining = hasSeedTelemetry ? s.seed.remaining : 79;
        final seedFraction =
            (seedLoaded > 0 ? seedRemaining / seedLoaded : 0.0).clamp(0.0, 1.0);

        // Shortcut metrics (1 short metric per column)
        final pathSamples =
            p.samples.where((e) => isValidGeoCoord(e.lat, e.lon)).toList();
        final distKm =
            pathSamples.length > 1 ? FlightSummary.pathDistance(pathSamples) : 0.73;
        final validDrops = p.drops.isNotEmpty
            ? p.drops.where((d) => isValidGeoCoord(d.lat, d.lon)).length
            : 21;

        // IMU & Motors
        final pitch = s.pitch ?? -1.2;
        final roll = s.roll ?? 0.5;
        final motors = _resolveMotors(s.motors);
        final avgPwm = motors.isEmpty
            ? 1000
            : (motors.fold<int>(0, (sum, m) => sum + m.pwm) / motors.length).round();

        // Recent drops (max 5)
        final dropEntries = _buildDropEntries(p.drops, currentWp);

        return AmbientCrimsonBackground(
          child: SafeArea(
            bottom: false,
            child: Column(
              children: [
                // A. Sticky Header (seragam dengan PETA & RIWAYAT PENERBANGAN)
                DotwaveHeader(
                  title: 'OVERVIEW',
                  subtitle: 'ASTRA VERSA \u2022 DRN-01 \u2022 ITENAS',
                  ready: connected || !p.loading,
                  onMenu: widget.onOpenMenu,
                ),

                // Scrollable Body
                Expanded(
                  child: SingleChildScrollView(
                    padding: EdgeInsets.fromLTRB(
                      16,
                      14,
                      16,
                      MediaQuery.of(context).padding.bottom + 20,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        // B. Hero Card — FLIGHT TELEMETRY • CORE
                        _FlightTelemetryHeroCard(
                          headingDeg: headingDeg,
                          headingText: headingText,
                          altM: alt,
                          mode: mode,
                          sats: sats,
                          lat: lat,
                          lon: lon,
                          speedMps: speed,
                          currentWp: currentWp,
                          totalWp: totalWp,
                          wpFraction: wpFraction,
                        ),
                        const SizedBox(height: 12),

                        // C. Bento Grid Tengah (2 Kolom — minimalis)
                        IntrinsicHeight(
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Expanded(
                                child: _BatteryFocalCard(
                                  metrics: battery,
                                  cellVoltagesV: s.power.cellVoltagesV,
                                  onTap: widget.onOpenBattery,
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(
                                  children: [
                                    _SeedBentoCard(
                                      remaining: seedRemaining,
                                      loaded: seedLoaded,
                                      fraction: seedFraction,
                                      onTap: widget.onOpenDrop,
                                    ),
                                    const SizedBox(height: 10),
                                    Expanded(
                                      child: FutureBuilder<WeatherForecast?>(
                                        future: _weatherFuture,
                                        builder: (context, snap) =>
                                            _WeatherBentoCard(
                                          slot: snap.data?.current,
                                          onTap: widget.onOpenWeather,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 16),

                        // D. Baris Pintasan (Borderless — 1 metrik pendek per kolom)
                        _BorderlessShortcutRow(
                          distKm: distKm,
                          validDrops: validDrops,
                          avgPwm: avgPwm,
                          onOpenMap: widget.onOpenMap,
                          onOpenDrop: widget.onOpenDrop,
                          onOpenThruster: widget.onOpenThruster,
                        ),
                        const SizedBox(height: 18),

                        // E. ATTITUDE IMU & OUTPUT MOTOR (PITCH / ROLL / YAW + Grid 2x2)
                        _ImuAndMotorsSection(
                          pitchDeg: pitch,
                          rollDeg: roll,
                          yawDeg: yawDeg,
                          yawText: yawText,
                          motors: motors,
                        ),
                        const SizedBox(height: 18),

                        // F. RIWAYAT DROP BENIH (Borderless)
                        _DropHistorySection(
                          entries: dropEntries,
                          onSeeAll: widget.onOpenHistory ?? widget.onOpenDrop,
                        ),
                        const SizedBox(height: 18),

                        // G. AREA OPERASI (ITENAS) — tanpa footer teks di bawah peta
                        _OperationMapSection(
                          lat: lat,
                          lon: lon,
                          headingDeg: headingDeg,
                          provider: p,
                          onOpenMap: widget.onOpenMap,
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

  static List<MotorInfo> _resolveMotors(List<MotorInfo> raw) {
    final byId = <int, MotorInfo>{for (final m in raw) m.id: m};
    return List<MotorInfo>.generate(4, (i) {
      final id = i + 1;
      final existing = byId[id];
      if (existing != null) return existing;
      return MotorInfo(id: id, pwm: 1000, percent: 0);
    });
  }

  static List<_DropLogEntry> _buildDropEntries(
    List<DropRecord> drops,
    int currentWp,
  ) {
    if (drops.isEmpty) {
      return const <_DropLogEntry>[
        _DropLogEntry(number: 21, clock: '14:22:15', waypoint: 'WP-12'),
        _DropLogEntry(number: 20, clock: '14:18:02', waypoint: 'WP-11'),
        _DropLogEntry(number: 19, clock: '14:15:30', waypoint: 'WP-10'),
        _DropLogEntry(number: 18, clock: '14:12:11', waypoint: 'WP-09'),
        _DropLogEntry(number: 17, clock: '14:09:44', waypoint: 'WP-08'),
      ];
    }
    final latest = drops.reversed.take(5).toList();
    return List<_DropLogEntry>.generate(latest.length, (i) {
      final rec = latest[i];
      final number = drops.length - i;
      final wpIndex = (currentWp - i).clamp(1, 99);
      return _DropLogEntry(
        number: number,
        clock: _formatLocalClock(rec.time),
        waypoint: 'WP-${wpIndex.toString().padLeft(2, '0')}',
      );
    });
  }
}

// ============================================================================
// B. Hero Card — FLIGHT TELEMETRY • CORE
// ============================================================================
class _FlightTelemetryHeroCard extends StatelessWidget {
  const _FlightTelemetryHeroCard({
    required this.headingDeg,
    required this.headingText,
    required this.altM,
    required this.mode,
    required this.sats,
    required this.lat,
    required this.lon,
    required this.speedMps,
    required this.currentWp,
    required this.totalWp,
    required this.wpFraction,
  });

  final double headingDeg;
  final String headingText;
  final double altM;
  final String mode;
  final int sats;
  final double lat;
  final double lon;
  final double speedMps;
  final int currentWp;
  final int totalWp;
  final double wpFraction;

  @override
  Widget build(BuildContext context) {
    final wpPercent = (wpFraction * 100).round();

    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardSurface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          const Positioned.fill(
            child: IgnorePointer(
              child: RepaintBoundary(
                child: CustomPaint(
                  painter: MicroDotGridPainter(
                    spacing: 10,
                    dotRadius: 0.7,
                    opacity: 0.05,
                  ),
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 7,
                      height: 7,
                      decoration: const BoxDecoration(
                        color: AppColors.accentRed,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'FLIGHT TELEMETRY \u2022 CORE',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTextStyles.mono(
                          color: AppColors.textSecondary,
                          size: 10.5,
                          weight: FontWeight.w600,
                          letterSpacing: 1.4,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                LayoutBuilder(
                  builder: (context, constraints) {
                    final compassSize =
                        (constraints.maxWidth * 0.46).clamp(132.0, 158.0);
                    return Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        SizedBox(
                          width: compassSize,
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              FittedBox(
                                fit: BoxFit.scaleDown,
                                child: Text(
                                  headingText,
                                  maxLines: 1,
                                  style: AppTextStyles.dotDisplay(
                                    color: AppColors.textPrimary,
                                    size: 19,
                                    weight: 700,
                                    letterSpacing: 1.0,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 6),
                              TacticalCompass(
                                headingDeg: headingDeg,
                                altitudeText: '${altM.toStringAsFixed(1)}m',
                                size: compassSize,
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                'ROUTE #04',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: AppTextStyles.mono(
                                  color: AppColors.textPrimary,
                                  size: 12.5,
                                  weight: FontWeight.w600,
                                  letterSpacing: 0.9,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                mode.toUpperCase(),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: AppTextStyles.mono(
                                  color: AppColors.textSecondary,
                                  size: 11.5,
                                  letterSpacing: 0.8,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                '$sats SAT',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: AppTextStyles.mono(
                                  color: AppColors.textSecondary,
                                  size: 11.5,
                                  letterSpacing: 0.8,
                                ),
                              ),
                              const SizedBox(height: 14),
                              _TelemetryKV(
                                label: 'LAT',
                                value: lat.toStringAsFixed(5),
                              ),
                              const SizedBox(height: 4),
                              _TelemetryKV(
                                label: 'LON',
                                value: lon.toStringAsFixed(5),
                              ),
                              const SizedBox(height: 4),
                              _TelemetryKV(
                                label: 'SPD',
                                value: '${speedMps.toStringAsFixed(1)} m/s',
                              ),
                              const SizedBox(height: 14),
                              SolidThinBar(
                                fraction: wpFraction,
                                height: 4,
                                activeColor: AppColors.accentRed,
                              ),
                              const SizedBox(height: 7),
                              FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  '$currentWp / $totalWp WAYPOINTS ($wpPercent%)',
                                  maxLines: 1,
                                  style: AppTextStyles.mono(
                                    color: AppColors.textSecondary,
                                    size: 9.5,
                                    letterSpacing: 0.5,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    );
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _TelemetryKV extends StatelessWidget {
  const _TelemetryKV({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        SizedBox(
          width: 34,
          child: Text(
            label,
            style: AppTextStyles.mono(
              color: AppColors.textMuted,
              size: 10.5,
              letterSpacing: 0.6,
            ),
          ),
        ),
        Expanded(
          child: Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: AppTextStyles.mono(
              color: AppColors.textPrimary,
              size: 11.5,
              weight: FontWeight.w500,
              letterSpacing: 0.3,
            ),
          ),
        ),
      ],
    );
  }
}

// ============================================================================
// C. Bento Grid Tengah (2 Kolom — minimalis)
// ============================================================================
class _BatteryFocalCard extends StatelessWidget {
  const _BatteryFocalCard({
    required this.metrics,
    required this.cellVoltagesV,
    this.onTap,
  });

  final ResolvedBatteryMetrics metrics;
  final List<double> cellVoltagesV;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    const accentColor = AppColors.accentRed;

    return Material(
      color: AppColors.focalCardSurface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: const BorderSide(color: AppColors.focalCardBorder, width: 1),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                metrics.title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTextStyles.mono(
                  color: AppColors.textPrimary,
                  size: 10.5,
                  weight: FontWeight.w500,
                  letterSpacing: 0.9,
                ),
              ),
              const SizedBox(height: 14),
              FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Text(
                  '${metrics.percent.round()}%',
                  maxLines: 1,
                  style: AppTextStyles.dotDisplay(
                    color: accentColor,
                    size: 40,
                    weight: 800,
                    letterSpacing: 1.5,
                    height: 1.0,
                  ),
                ),
              ),
              const SizedBox(height: 16),
              BatteryCellBar(
                percent: metrics.percent,
                cellCount: metrics.cellCount,
                cellVoltagesV: cellVoltagesV,
                activeColor: accentColor,
                height: 6,
                gap: metrics.cellCount >= 6 ? 4 : 5,
              ),
              const Spacer(),
              const SizedBox(height: 14),
              FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Text(
                  '${metrics.voltage.toStringAsFixed(1)}V \u2022 ${metrics.estimatedMinutes.round()} MNT',
                  maxLines: 1,
                  style: AppTextStyles.ui(
                    color: AppColors.textSecondary,
                    size: 12,
                    weight: FontWeight.w500,
                    height: 1.2,
                    tabularFigures: true,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SeedBentoCard extends StatelessWidget {
  const _SeedBentoCard({
    required this.remaining,
    required this.loaded,
    required this.fraction,
    this.onTap,
  });

  final int remaining;
  final int loaded;
  final double fraction;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.cardSurface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: const BorderSide(color: AppColors.cardBorder, width: 1),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(13),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(
                    Icons.eco_outlined,
                    size: 13,
                    color: AppColors.textSecondary,
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      'BENIH (CH9)',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.mono(
                        color: AppColors.textSecondary,
                        size: 10.2,
                        weight: FontWeight.w500,
                        letterSpacing: 0.8,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Text(
                  '$remaining / $loaded',
                  maxLines: 1,
                  style: AppTextStyles.dotDisplay(
                    color: AppColors.textPrimary,
                    size: 22,
                    weight: 700,
                    letterSpacing: 0.6,
                    height: 1.05,
                  ),
                ),
              ),
              const SizedBox(height: 10),
              SolidThinBar(
                fraction: fraction,
                height: 3.5,
                activeColor: AppColors.accentRed,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _WeatherBentoCard extends StatelessWidget {
  const _WeatherBentoCard({required this.slot, this.onTap});

  final WeatherSlot? slot;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final tempC = (slot?.temperature ?? 26.0).round();
    final windKmh =
        slot?.windSpeed != null ? (slot!.windSpeed! * 3.6).round() : 8;
    final risk = assessWeatherRisk(slot);

    final (pillText, pillColor) = switch (risk?.label) {
      'CUACA BURUK' => ('BURUK', AppColors.accentRed),
      'WASPADA' => ('WASPADA', AppColors.statusWarning),
      _ => ('AMAN', AppColors.statusSafe),
    };

    return Material(
      color: AppColors.cardSurface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: const BorderSide(color: AppColors.cardBorder, width: 1),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(13),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  const Icon(
                    Icons.cloud_outlined,
                    size: 13,
                    color: AppColors.textSecondary,
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      'CUACA BMKG',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.mono(
                        color: AppColors.textSecondary,
                        size: 10.2,
                        weight: FontWeight.w500,
                        letterSpacing: 0.8,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Icon(
                    _weatherIcon(slot?.description),
                    size: 22,
                    color: AppColors.textPrimary,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: Text(
                        '$tempC\u00B0C',
                        maxLines: 1,
                        style: AppTextStyles.dotDisplay(
                          color: AppColors.textPrimary,
                          size: 23,
                          weight: 700,
                          letterSpacing: 0.5,
                          height: 1.0,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      '$windKmh km/h',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.ui(
                        color: AppColors.textSecondary,
                        size: 11,
                        weight: FontWeight.w500,
                        height: 1.1,
                        tabularFigures: true,
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3.5),
                    decoration: BoxDecoration(
                      color: AppColors.cardSurfaceSolid,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(
                        color: pillColor.withValues(alpha: 0.35),
                        width: 1,
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 5,
                          height: 5,
                          decoration: BoxDecoration(
                            color: pillColor,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 4),
                        Text(
                          pillText,
                          style: AppTextStyles.mono(
                            color: pillColor,
                            size: 8.5,
                            weight: FontWeight.w700,
                            letterSpacing: 0.4,
                            height: 1.0,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  static IconData _weatherIcon(String? desc) {
    final d = (desc ?? '').toLowerCase();
    if (d.contains('hujan') || d.contains('petir')) {
      return Icons.thunderstorm_outlined;
    }
    if (d.contains('cerah')) return Icons.wb_sunny_outlined;
    return Icons.wb_cloudy_outlined;
  }
}

// ============================================================================
// D. Baris Pintasan (Borderless — 1 metrik pendek per kolom)
// ============================================================================
class _BorderlessShortcutRow extends StatelessWidget {
  const _BorderlessShortcutRow({
    required this.distKm,
    required this.validDrops,
    required this.avgPwm,
    this.onOpenMap,
    this.onOpenDrop,
    this.onOpenThruster,
  });

  final double distKm;
  final int validDrops;
  final int avgPwm;
  final VoidCallback? onOpenMap;
  final VoidCallback? onOpenDrop;
  final VoidCallback? onOpenThruster;

  @override
  Widget build(BuildContext context) {
    final motorSub = avgPwm <= 1050 ? 'Idle' : '$avgPwm PWM';
    return Container(
      decoration: const BoxDecoration(
        border: Border(
          top: BorderSide(color: AppColors.hairlineDivider, width: 1),
          bottom: BorderSide(color: AppColors.hairlineDivider, width: 1),
        ),
      ),
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: _ShortcutCell(
                title: 'MAP',
                subtitle: '${distKm.toStringAsFixed(2)} km',
                onTap: onOpenMap,
              ),
            ),
            const VerticalDivider(
              width: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
            Expanded(
              child: _ShortcutCell(
                title: 'DROP',
                subtitle: '$validDrops drop',
                onTap: onOpenDrop,
              ),
            ),
            const VerticalDivider(
              width: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
            Expanded(
              child: _ShortcutCell(
                title: 'MOTOR',
                subtitle: motorSub,
                onTap: onOpenThruster,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ShortcutCell extends StatelessWidget {
  const _ShortcutCell({
    required this.title,
    required this.subtitle,
    this.onTap,
  });

  final String title;
  final String subtitle;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 11),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: AppTextStyles.mono(
                color: AppColors.textPrimary,
                size: 11.5,
                weight: FontWeight.w600,
                letterSpacing: 1.0,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              subtitle,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: AppTextStyles.ui(
                color: AppColors.textSecondary,
                size: 11,
                weight: FontWeight.w500,
                height: 1.15,
                tabularFigures: true,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ============================================================================
// E. ATTITUDE IMU & OUTPUT MOTOR (PITCH / ROLL / YAW + Motor 2x2)
// ============================================================================
class _ImuAndMotorsSection extends StatelessWidget {
  const _ImuAndMotorsSection({
    required this.pitchDeg,
    required this.rollDeg,
    required this.yawDeg,
    required this.yawText,
    required this.motors,
  });

  final double pitchDeg;
  final double rollDeg;
  final double yawDeg;
  final String yawText;
  final List<MotorInfo> motors;

  @override
  Widget build(BuildContext context) {
    final pitchStr =
        '${pitchDeg >= 0 ? '+' : ''}${pitchDeg.toStringAsFixed(1)}\u00B0';
    final rollStr =
        '${rollDeg >= 0 ? '+' : ''}${rollDeg.toStringAsFixed(1)}\u00B0';

    return Container(
      padding: const EdgeInsets.only(bottom: 18),
      decoration: const BoxDecoration(
        border: Border(
          bottom: BorderSide(color: AppColors.hairlineDivider, width: 1),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'ATTITUDE IMU & OUTPUT MOTOR',
            style: AppTextStyles.sectionHeader(),
          ),
          const SizedBox(height: 14),

          // Top row: 3 sumbu IMU lengkap (PITCH, ROLL, YAW)
          Row(
            children: [
              Expanded(
                child: _ImuColumn(
                  label: 'PITCH',
                  value: pitchStr,
                  kind: ImuDialKind.pitch,
                  deg: pitchDeg,
                ),
              ),
              Expanded(
                child: _ImuColumn(
                  label: 'ROLL',
                  value: rollStr,
                  kind: ImuDialKind.roll,
                  deg: rollDeg,
                ),
              ),
              Expanded(
                child: _ImuColumn(
                  label: 'YAW',
                  value: yawText,
                  kind: ImuDialKind.yaw,
                  deg: yawDeg,
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),

          // Bottom: Output Motor Grid 2x2 (M1, M2 atas; M3, M4 bawah)
          Row(
            children: [
              Expanded(child: _MotorPwmCell(motor: motors[0])),
              const SizedBox(width: 16),
              Expanded(child: _MotorPwmCell(motor: motors[1])),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(child: _MotorPwmCell(motor: motors[2])),
              const SizedBox(width: 16),
              Expanded(child: _MotorPwmCell(motor: motors[3])),
            ],
          ),
        ],
      ),
    );
  }
}

class _ImuColumn extends StatelessWidget {
  const _ImuColumn({
    required this.label,
    required this.value,
    required this.kind,
    required this.deg,
  });

  final String label;
  final String value;
  final ImuDialKind kind;
  final double deg;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          label,
          style: AppTextStyles.mono(
            color: const Color(0xFF71717A),
            size: 10,
            weight: FontWeight.w500,
            letterSpacing: 1.0,
          ),
        ),
        const SizedBox(height: 4),
        FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            value,
            maxLines: 1,
            style: AppTextStyles.mono(
              color: AppColors.textPrimary,
              size: 14.5,
              weight: FontWeight.w700,
              letterSpacing: 0.3,
            ),
          ),
        ),
        const SizedBox(height: 10),
        ImuDial(kind: kind, valueDeg: deg, size: 68),
      ],
    );
  }
}

class _MotorPwmCell extends StatelessWidget {
  const _MotorPwmCell({required this.motor});

  final MotorInfo motor;

  @override
  Widget build(BuildContext context) {
    final pwm = motor.pwm > 0 ? motor.pwm : 1000;
    final isActive = pwm > 1050;
    final throttle = ((pwm - 1000) / 1000.0).clamp(0.0, 1.0);
    final barFill = (0.22 + throttle * 0.78).clamp(0.22, 1.0);
    final barColor = isActive ? AppColors.accentRed : AppColors.textPrimary;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'M${motor.id}',
              style: AppTextStyles.ui(
                color: const Color(0xFF71717A),
                size: 11,
                weight: FontWeight.w500,
                height: 1.1,
              ),
            ),
            Text(
              '$pwm',
              style: AppTextStyles.ui(
                color: const Color(0xFFE4E4E7),
                size: 12,
                weight: FontWeight.w600,
                height: 1.1,
                tabularFigures: true,
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        SolidThinBar(
          fraction: barFill,
          height: 4,
          activeColor: barColor,
          trackColor: AppColors.trackInactive,
          radius: 2,
        ),
      ],
    );
  }
}

// ============================================================================
// F. RIWAYAT DROP BENIH (Borderless, Full Width)
// ============================================================================
class _DropLogEntry {
  const _DropLogEntry({
    required this.number,
    required this.clock,
    required this.waypoint,
  });

  final int number;
  final String clock;
  final String waypoint;
}

class _DropHistorySection extends StatelessWidget {
  const _DropHistorySection({
    required this.entries,
    this.onSeeAll,
  });

  final List<_DropLogEntry> entries;
  final VoidCallback? onSeeAll;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.only(bottom: 6),
      decoration: const BoxDecoration(
        border: Border(
          bottom: BorderSide(color: AppColors.hairlineDivider, width: 1),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Flexible(
                child: Text(
                  'RIWAYAT DROP BENIH',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.sectionHeader(),
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2.5),
                decoration: BoxDecoration(
                  color: AppColors.liveBadgeSurface,
                  borderRadius: BorderRadius.circular(4),
                  border: Border.all(color: AppColors.focalCardBorder, width: 1),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 5,
                      height: 5,
                      decoration: const BoxDecoration(
                        color: AppColors.accentRed,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 4),
                    Text(
                      'LIVE',
                      style: AppTextStyles.mono(
                        color: AppColors.accentRed,
                        size: 8.5,
                        weight: FontWeight.w700,
                        letterSpacing: 0.7,
                        height: 1.0,
                      ),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              InkWell(
                onTap: onSeeAll,
                borderRadius: BorderRadius.circular(4),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 4),
                  child: Text(
                    '[ LIHAT SEMUA > ]',
                    style: AppTextStyles.mono(
                      color: AppColors.textSecondary,
                      size: 9.5,
                      letterSpacing: 0.5,
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          for (var i = 0; i < entries.length; i++) ...[
            _DropLogRow(entry: entries[i]),
            if (i < entries.length - 1)
              const Divider(
                height: 1,
                thickness: 1,
                color: AppColors.hairlineDivider,
              ),
          ],
        ],
      ),
    );
  }
}

class _DropLogRow extends StatelessWidget {
  const _DropLogRow({required this.entry});

  final _DropLogEntry entry;

  @override
  Widget build(BuildContext context) {
    final prefix =
        '[ #${entry.number} ]  ${entry.clock}  \u2022  ${entry.waypoint}  \u2022  DROP  \u2022  ';
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: FittedBox(
        fit: BoxFit.scaleDown,
        alignment: Alignment.centerLeft,
        child: Text.rich(
          TextSpan(
            children: [
              TextSpan(
                text: prefix,
                style: AppTextStyles.mono(
                  color: AppColors.textSecondary,
                  size: 10.5,
                  letterSpacing: 0.3,
                ),
              ),
              TextSpan(
                text: 'OK',
                style: AppTextStyles.mono(
                  color: AppColors.statusSafe,
                  size: 10.5,
                  weight: FontWeight.w700,
                  letterSpacing: 0.5,
                ),
              ),
            ],
          ),
          maxLines: 1,
        ),
      ),
    );
  }
}

// ============================================================================
// G. AREA OPERASI (ITENAS) — tanpa footer teks di bawah peta
// ============================================================================
class _OperationMapSection extends StatelessWidget {
  const _OperationMapSection({
    required this.lat,
    required this.lon,
    required this.headingDeg,
    required this.provider,
    this.onOpenMap,
  });

  final double lat;
  final double lon;
  final double headingDeg;
  final DashboardProvider provider;
  final VoidCallback? onOpenMap;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                'AREA OPERASI (ITENAS)',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTextStyles.sectionHeader(),
              ),
            ),
            const SizedBox(width: 8),
            InkWell(
              onTap: onOpenMap,
              borderRadius: BorderRadius.circular(4),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 4),
                child: Text(
                  '[ BUKA PETA > ]',
                  style: AppTextStyles.mono(
                    color: AppColors.textSecondary,
                    size: 9.5,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        OverviewMapCard(
          lat: lat,
          lon: lon,
          headingDeg: headingDeg,
          samples: provider.samples,
          drops: provider.drops,
          onExpand: onOpenMap,
          height: 256,
        ),
      ],
    );
  }
}

String _formatLocalClock(double epochSeconds) {
  final dt = DateTime.fromMillisecondsSinceEpoch((epochSeconds * 1000).round());
  String two(int v) => v.toString().padLeft(2, '0');
  return '${two(dt.hour)}:${two(dt.minute)}:${two(dt.second)}';
}
