import 'dart:convert';

import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/core/theme/app_theme.dart';
import 'package:drone_command_center/data/datasources/weather_remote_datasource.dart';
import 'package:drone_command_center/data/models/weather.dart';
import 'package:drone_command_center/data/services/weather_location_resolver.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:drone_command_center/features/weather/pages/weather_page.dart';
import 'package:drone_command_center/features/weather/widgets/weather_forecast_strip.dart';
import 'package:drone_command_center/features/weather/widgets/weather_metrics_strip.dart';
import 'package:drone_command_center/features/weather/widgets/weather_sync_bar.dart';
import 'package:drone_command_center/features/weather/widgets/wind_rose_radar_hero.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import '../mocks/mock_drone_repository.dart';

class _FakeWeatherService extends WeatherService {
  _FakeWeatherService({this.shouldFail = false});

  bool shouldFail;
  final String source = 'BMKG';
  int fetchCalls = 0;
  double? lastLat;
  double? lastLon;

  @override
  Future<WeatherForecast> fetch(
    double lat,
    double lon, {
    bool force = false,
  }) async {
    fetchCalls++;
    lastLat = lat;
    lastLon = lon;
    if (shouldFail) {
      throw const WeatherException('Tidak bisa menjangkau BMKG.');
    }
    return WeatherForecast(
      location: 'CIKUTRA, BANDUNG',
      adm4: source == 'BMKG' ? '32.73.18.1001' : '',
      source: source,
      updatedAtWib: '08:45 WIB',
      slots: const [
        WeatherSlot(
          datetime: '2026-12-25T02:00:00Z',
          localTime: '2026-12-25 09:00:00',
          temperature: 24,
          description: 'Berawan',
          windSpeed: 3.05, // ~11 km/h
          windDirection: 'NE',
          windDeg: 42,
          humidity: 68,
          rain: 0.0,
          rainProb: 15,
          visibility: '10.0 km',
          cloudCover: 35,
        ),
        WeatherSlot(
          datetime: '2026-12-25T05:00:00Z',
          localTime: '2026-12-25 12:00:00',
          temperature: 28,
          description: 'Cerah berawan',
          windSpeed: 4.16, // ~15 km/h
          windDirection: 'E',
          windDeg: 90,
          humidity: 62,
          rain: 0.0,
          rainProb: 15,
          visibility: '10.0 km',
          cloudCover: 25,
        ),
        WeatherSlot(
          datetime: '2026-12-25T08:00:00Z',
          localTime: '2026-12-25 15:00:00',
          temperature: 26,
          description: 'Hujan ringan',
          windSpeed: 5.83, // ~21 km/h -> WASPADA
          windDirection: 'SW',
          windDeg: 225,
          humidity: 82,
          rain: 1.5,
          rainProb: 55,
          visibility: '6.0 km',
          cloudCover: 80,
        ),
        WeatherSlot(
          datetime: '2026-12-25T11:00:00Z',
          localTime: '2026-12-25 18:00:00',
          temperature: 22,
          description: 'Berawan',
          windSpeed: 2.5, // ~9 km/h
          windDirection: 'N',
          windDeg: 0,
          humidity: 76,
          rain: 0.0,
          rainProb: 15,
          visibility: '9.5 km',
          cloudCover: 40,
        ),
      ],
    );
  }

  @override
  void close() {}
}

void main() {
  test('WeatherLocationResolver prioritas Drone GPS -> Device GPS -> ITENAS & Haversine 1.5 km', () async {
    final resolver = WeatherLocationResolver(
      deviceLocator: () async => (-6.17539, 106.82715),
    );

    // Prioritas 1: GPS drone valid dipakai langsung
    final p1 = await resolver.resolve(droneLat: -7.2575, droneLon: 112.7521);
    expect(p1.source, WeatherLocationSource.droneGps);
    expect(p1.lat, closeTo(-7.2575, 1e-4));

    // (0.0, 0.0) dianggap tidak valid -> jatuh ke Prioritas 2 (Device GPS)
    final p2 = await resolver.resolve(droneLat: 0.0, droneLon: 0.0);
    expect(p2.source, WeatherLocationSource.deviceGps);
    expect(p2.lat, closeTo(-6.17539, 1e-4));

    // Jika izin device ditolak / throw -> jatuh ke Prioritas 3 (ITENAS) tanpa crash
    final fallbackResolver = WeatherLocationResolver(
      deviceLocator: () async => throw Exception('Permission denied'),
    );
    final p3 = await fallbackResolver.resolve(droneLat: null, droneLon: null);
    expect(p3.source, WeatherLocationSource.fallbackItenas);
    expect(p3.lat, closeTo(WeatherLocationResolver.itenasLat, 1e-5));

    // Anti-spam Haversine: pindah < 1.5 km dalam < 10 menit TIDAK refresh
    final t0 = DateTime(2026, 12, 25, 8, 30);
    expect(
      WeatherLocationResolver.shouldAutoRefresh(
        nextLat: -6.8980,
        nextLon: 107.6360,
        lastLat: -6.89723,
        lastLon: 107.63587,
        lastFetchedAt: t0,
        now: t0.add(const Duration(minutes: 2)),
      ),
      isFalse,
    );
    // Pindah > 1.5 km -> refresh
    expect(
      WeatherLocationResolver.shouldAutoRefresh(
        nextLat: -6.9200,
        nextLon: 107.63587,
        lastLat: -6.89723,
        lastLon: 107.63587,
        lastFetchedAt: t0,
        now: t0.add(const Duration(minutes: 2)),
      ),
      isTrue,
    );
    // Jeda > 10 menit -> refresh
    expect(
      WeatherLocationResolver.shouldAutoRefresh(
        nextLat: -6.89723,
        nextLon: 107.63587,
        lastLat: -6.89723,
        lastLon: 107.63587,
        lastFetchedAt: t0,
        now: t0.add(const Duration(minutes: 11)),
      ),
      isTrue,
    );
  });

  test('WeatherService dual-layer: fallback otomatis ke Open-Meteo saat backend mati', () async {
    final prevDummy = AppConfig.dummyMode.value;
    AppConfig.dummyMode.value = false;
    addTearDown(() => AppConfig.dummyMode.value = prevDummy);

    final mockClient = MockClient((request) async {
      if (request.url.path.contains('/api/weather')) {
        throw http.ClientException('Connection refused');
      }
      if (request.url.host.contains('open-meteo.com')) {
        return http.Response(
          jsonEncode({
            'current': {
              'temperature_2m': 25.4,
              'relative_humidity_2m': 66,
              'precipitation': 0.0,
              'cloud_cover': 30,
              'surface_pressure': 1012.3,
              'wind_speed_10m': 11.2,
              'wind_direction_10m': 42,
              'wind_gusts_10m': 16.0,
              'weather_code': 2,
            },
            'hourly': {
              'time': [
                '2026-12-25T09:00',
                '2026-12-25T10:00',
                '2026-12-25T11:00',
                '2026-12-25T12:00',
                '2026-12-25T13:00',
                '2026-12-25T14:00',
                '2026-12-25T15:00',
                '2026-12-25T16:00',
                '2026-12-25T17:00',
                '2026-12-25T18:00',
              ],
              'temperature_2m': [24, 25, 26, 28, 28, 27, 26, 25, 23, 22],
              'precipitation_probability': [10, 10, 15, 15, 20, 25, 45, 30, 15, 10],
              'wind_speed_10m': [11, 12, 13, 15, 16, 17, 19, 14, 10, 9],
              'weather_code': [2, 2, 2, 1, 2, 3, 61, 3, 2, 2],
              'visibility': [10000, 10000, 10000, 10000, 10000, 10000, 8000, 10000, 10000, 10000],
            },
          }),
          200,
        );
      }
      return http.Response('Not found', 404);
    });

    final service = WeatherService(client: mockClient);
    final result = await service.fetch(-6.89723, 107.63587);
    expect(result.source, 'OPEN-METEO');
    expect(result.location, 'CIKUTRA, BANDUNG');
    expect(result.current?.pressureHpa, closeTo(1012.3, 0.1));
    expect(result.slots.length, greaterThanOrEqualTo(4));
    service.close();
  });

  for (final width in const [390.0, 412.0]) {
    testWidgets(
      'Halaman CUACA & METEO Online bebas overflow di ${width.round()}px, label lokasi dinamis, & slot interaktif',
      (tester) async {
        final prevDummy = AppConfig.dummyMode.value;
        AppConfig.dummyMode.value = false;
        final weatherService = _FakeWeatherService();
        final provider = DashboardProvider(repository: FakeDroneRepository());
        var disposed = false;
        void disposeProvider() {
          if (disposed) return;
          disposed = true;
          provider.dispose();
        }

        addTearDown(() {
          disposeProvider();
          AppConfig.dummyMode.value = prevDummy;
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        tester.view.devicePixelRatio = 1.0;
        tester.view.physicalSize = Size(width, 844);

        await tester.pumpWidget(
          MaterialApp(
            theme: AppTheme.dark(),
            home: Scaffold(
              body: WeatherPage(provider: provider, service: weatherService),
            ),
          ),
        );
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 200));

        expect(tester.takeException(), isNull);

        // A. Header seragam dengan lokasi & sumber dinamis
        expect(find.text('CUACA & METEO'), findsOneWidget);
        expect(find.text('BMKG \u2022 CIKUTRA, BANDUNG'), findsOneWidget);
        expect(find.text('AMAN'), findsOneWidget);
        expect(find.byIcon(Icons.battery_charging_full_rounded), findsNothing);
        expect(find.byType(Image), findsNothing);

        // B. Hero Wind Rose Radar
        expect(find.byType(WindRoseRadarHero), findsOneWidget);
        expect(find.text('SKOR TERBANG'), findsOneWidget);
        expect(find.text('24\u00B0C'), findsOneWidget);
        expect(find.text('11'), findsOneWidget);
        expect(find.text('km/h'), findsOneWidget);
        expect(find.text('NE 042\u00B0 \u2022 GUST 16'), findsOneWidget);

        // C. Strip Metrik Meteorologi (4 kolom borderless)
        expect(find.byType(WeatherMetricsStrip), findsOneWidget);
        expect(find.text('KELEMBAPAN'), findsOneWidget);
        expect(find.text('HUJAN'), findsOneWidget);
        expect(find.text('VISIBILITAS'), findsOneWidget);
        expect(find.text('TURBULENSI'), findsOneWidget);
        expect(find.text('RENDAH'), findsOneWidget);

        // D. Prakiraan Slot Waktu (4 kartu interaktif)
        await tester.drag(find.byType(ListView), const Offset(0, -180));
        await tester.pump();
        expect(find.byType(WeatherForecastStrip), findsOneWidget);
        expect(find.text('09:00'), findsOneWidget);
        expect(find.text('12:00'), findsOneWidget);
        expect(find.text('15:00'), findsOneWidget);
        expect(find.text('18:00'), findsOneWidget);

        // Tap slot 15:00 (hujan ringan + angin 21 km/h -> WASPADA)
        await tester.tap(find.text('15:00'));
        await tester.pump();
        expect(find.text('WASPADA'), findsOneWidget);
        expect(find.text('26\u00B0C'), findsOneWidget);
        expect(find.text('21'), findsOneWidget);

        // E. Bottom Sync Bar & aksi SYNC (label dinamis mengikuti sumber & lokasi)
        expect(find.byType(WeatherSyncBar), findsOneWidget);
        expect(
          find.text('BMKG CIKUTRA, BANDUNG \u2022 DIPERBARUI 08:45 WIB'),
          findsOneWidget,
        );
        final prevCalls = weatherService.fetchCalls;
        await tester.tap(find.text('SYNC'));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 100));
        expect(weatherService.fetchCalls, prevCalls + 1);

        expect(tester.takeException(), isNull);

        disposeProvider();
        await tester.pumpWidget(const SizedBox());
      },
    );
  }

  testWidgets(
    'Halaman CUACA & METEO Offline menampilkan banner amber + COBA LAGI lalu pulih saat online',
    (tester) async {
      final prevDummy = AppConfig.dummyMode.value;
      AppConfig.dummyMode.value = false;
      final weatherService = _FakeWeatherService(shouldFail: true);
      final provider = DashboardProvider(repository: FakeDroneRepository());
      var disposed = false;
      void disposeProvider() {
        if (disposed) return;
        disposed = true;
        provider.dispose();
      }

      addTearDown(() {
        disposeProvider();
        AppConfig.dummyMode.value = prevDummy;
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      tester.view.devicePixelRatio = 1.0;
      tester.view.physicalSize = const Size(390, 844);

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.dark(),
          home: Scaffold(
            body: WeatherPage(provider: provider, service: weatherService),
          ),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 200));

      expect(tester.takeException(), isNull);
      expect(
        find.text('\u2022 OFFLINE \u2022 GAGAL MENJANGKAU BMKG'),
        findsOneWidget,
      );
      expect(find.text('COBA LAGI'), findsOneWidget);
      expect(find.text('--/100'), findsOneWidget);
      expect(find.text('--\u00B0C'), findsOneWidget);
      expect(find.text('BMKG ITENAS \u2022 OFFLINE'), findsOneWidget);

      await tester.drag(find.byType(ListView), const Offset(0, -180));
      await tester.pump();
      expect(find.text('PRAKIRAAN BELUM TERSEDIA'), findsOneWidget);

      // Pulihkan koneksi & tekan COBA LAGI -> banner hilang & data muncul
      weatherService.shouldFail = false;
      await tester.tap(find.text('COBA LAGI'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 200));

      expect(
        find.text('\u2022 OFFLINE \u2022 GAGAL MENJANGKAU BMKG'),
        findsNothing,
      );
      expect(find.text('AMAN'), findsOneWidget);
      expect(find.text('09:00'), findsOneWidget);

      disposeProvider();
      await tester.pumpWidget(const SizedBox());
    },
  );
}
