import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/core/theme/app_theme.dart';
import 'package:drone_command_center/data/models/drop_point.dart';
import 'package:drone_command_center/data/models/drone_status.dart';
import 'package:drone_command_center/data/models/seed_info.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:drone_command_center/features/drop/pages/drop_page.dart';
import 'package:drone_command_center/features/drop/widgets/capacity_arc_gauge.dart';
import 'package:drone_command_center/features/drop/widgets/drop_action_dock.dart';
import 'package:drone_command_center/features/drop/widgets/drop_analytics_card.dart';
import 'package:drone_command_center/features/drop/widgets/rotary_chamber_card.dart';
import 'package:drone_command_center/features/shell/app_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../mocks/mock_drone_repository.dart';

class _TrackingDropRepo extends FakeDroneRepository {
  _TrackingDropRepo({super.statusValue, super.dropsValue});

  int dropCalls = 0;
  int stopCalls = 0;
  int? lastLoadedSeed;

  @override
  Future<DropRecord> drop() async {
    dropCalls++;
    const rec = DropRecord(
      time: 1735024935,
      lat: -6.89714,
      lon: 107.63582,
      thrust: 70,
      duration: 1.0,
    );
    dropsValue = [...dropsValue, rec];
    statusValue = statusValue.copyWith(
      seed: SeedInfo(
        loaded: statusValue.seed.loaded > 0 ? statusValue.seed.loaded : 100,
        dropped: statusValue.seed.dropped + 1,
        remaining: (statusValue.seed.remaining - 1).clamp(0, 1000),
      ),
    );
    return rec;
  }

  @override
  Future<SeedInfo> loadSeed(int loaded) async {
    lastLoadedSeed = loaded;
    final next = SeedInfo(loaded: loaded, dropped: 0, remaining: loaded);
    statusValue = statusValue.copyWith(seed: next);
    return next;
  }

  @override
  Future<dynamic> noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  for (final width in const [390.0, 412.0]) {
    testWidgets(
      'Halaman PENABURAN BENIH bebas overflow di ${width.round()}px, toggle chamber, analitik, & long-press 1.5s',
      (tester) async {
        final prevDummy = AppConfig.dummyMode.value;
        AppConfig.dummyMode.value = false;
        final repo = _TrackingDropRepo(
          statusValue: const DroneStatus(
            connected: true,
            armed: true,
            mode: 'GUIDED',
            seed: SeedInfo(loaded: 100, dropped: 21, remaining: 79),
          ),
          dropsValue: const [
            DropRecord(
              time: 1735024935,
              lat: -6.89714,
              lon: 107.63582,
              thrust: 70,
              duration: 1.0,
            ),
          ],
        );
        final provider = DashboardProvider(repository: repo);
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
            home: Scaffold(body: DropPage(provider: provider)),
          ),
        );
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 250));

        expect(tester.takeException(), isNull);

        // A. Header seragam tanpa ikon setting
        expect(find.text('PENABURAN BENIH'), findsOneWidget);
        expect(find.text('KONTROL HOPPER & ROTARY \u2022 CH9'), findsOneWidget);
        expect(find.text('Siap'), findsOneWidget);
        expect(find.byTooltip('Setelan'), findsNothing);

        // B. Status & utilitas 1 baris
        expect(find.text('ARMED'), findsOneWidget);
        expect(find.text('ISI ULANG'), findsOneWidget);
        expect(find.text('EKSPOR'), findsOneWidget);

        // C. Hero Capacity Gauge
        expect(find.byType(CapacityArcGauge), findsOneWidget);
        expect(find.text('79'), findsOneWidget);
        expect(find.text('/ 100 BENIH'), findsOneWidget);
        expect(find.text('79% KAPASITAS'), findsOneWidget);

        // D. Rotary Chamber Card & toggle TRANSPARAN | TERTUTUP
        expect(find.byType(RotaryChamberCard), findsOneWidget);
        expect(find.text('MEKANISME ROTARY CHAMBER \u2022 CUTAWAY'), findsOneWidget);
        expect(find.text('TRANSPARAN'), findsOneWidget);
        expect(find.text('TERTUTUP'), findsOneWidget);

        await tester.tap(find.text('TERTUTUP'));
        await tester.pump();
        final closedCard = tester.widget<RotaryChamberCard>(
          find.byType(RotaryChamberCard),
        );
        expect(closedCard.transparent, isFalse);

        await tester.tap(find.text('TRANSPARAN'));
        await tester.pump();
        final openCard = tester.widget<RotaryChamberCard>(
          find.byType(RotaryChamberCard),
        );
        expect(openCard.transparent, isTrue);

        // E. Strip Metrik Ringkas (4 kolom)
        await tester.drag(find.byType(ListView), const Offset(0, -320));
        await tester.pumpAndSettle();
        expect(find.text('TERLEPAS'), findsOneWidget);
        expect(find.text('JARAK'), findsOneWidget);
        expect(find.text('VALID'), findsOneWidget);
        expect(find.text('STATUS'), findsOneWidget);
        expect(find.text('READY \u2022 CH9'), findsOneWidget);

        // F. Kartu Analitik Bertab (GRAFIK SEBARAN | RIWAYAT DROP)
        expect(find.byType(DropAnalyticsCard), findsOneWidget);
        expect(find.text('GRAFIK SEBARAN'), findsOneWidget);
        expect(find.text('RIWAYAT DROP'), findsOneWidget);

        await tester.tap(find.text('RIWAYAT DROP'));
        await tester.pump();
        expect(find.text('[ LIHAT SEMUA > ]'), findsOneWidget);
        expect(find.text('OK'), findsWidgets);

        // G. Fixed Bottom Action Dock (proporsi flex 7 : 3)
        expect(find.byType(DropActionDock), findsOneWidget);
        final dropExpanded = tester.widget<Expanded>(
          find
              .ancestor(
                of: find.text('\u25BC TAHAN 1.5s UNTUK DROP'),
                matching: find.byType(Expanded),
              )
              .first,
        );
        final stopExpanded = tester.widget<Expanded>(
          find
              .ancestor(
                of: find.text('\u25A0 STOP'),
                matching: find.byType(Expanded),
              )
              .first,
        );
        expect(dropExpanded.flex, 7);
        expect(stopExpanded.flex, 3);

        // Uji tahan singkat (< 1.5s) TIDAK memicu drop
        final dropCenter = tester.getCenter(
          find.text('\u25BC TAHAN 1.5s UNTUK DROP'),
        );
        final shortGesture = await tester.startGesture(dropCenter);
        await tester.pump(const Duration(milliseconds: 500));
        await shortGesture.up();
        await tester.pump();
        expect(repo.dropCalls, 0);

        // Uji tahan penuh 1.5s memicu drop CH9 & animasi rotasi 180°
        final holdGesture = await tester.startGesture(dropCenter);
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 1600));
        await holdGesture.up();
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 400));
        expect(repo.dropCalls, 1);

        // Tunggu animasi rotary selesai (950ms)
        await tester.pump(const Duration(milliseconds: 700));
        expect(tester.takeException(), isNull);

        disposeProvider();
        await tester.pumpWidget(const SizedBox());
      },
    );
  }

  testWidgets(
    'ISI ULANG reset kapasitas ke 100 & [ LIHAT SEMUA > ] di Drop membuka /history tab LOG DROP',
    (tester) async {
      final prevDummy = AppConfig.dummyMode.value;
      AppConfig.dummyMode.value = false;
      final repo = _TrackingDropRepo(
        statusValue: const DroneStatus(
          connected: true,
          armed: false,
          mode: 'GUIDED',
          seed: SeedInfo(loaded: 100, dropped: 21, remaining: 79),
        ),
      );
      final provider = DashboardProvider(repository: repo);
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
          home: AppShell(
            themeMode: ValueNotifier(ThemeMode.dark),
            provider: provider,
          ),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 250));

      // Buka halaman Drop lewat shortcut Overview
      await tester.tap(find.text('DROP').first);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 250));
      expect(find.text('PENABURAN BENIH'), findsOneWidget);
      expect(find.text('DISARMED'), findsWidgets);

      // Tap ISI ULANG -> RESET KAPASITAS KE 100 BENIH
      await tester.tap(find.text('ISI ULANG'));
      await tester.pumpAndSettle();
      expect(find.text('RESET KAPASITAS KE 100 BENIH'), findsOneWidget);
      await tester.tap(find.text('RESET KAPASITAS KE 100 BENIH'));
      await tester.pumpAndSettle();
      expect(repo.lastLoadedSeed, 100);
      expect(find.text('100'), findsWidgets);

      // Pindah ke tab RIWAYAT DROP lalu tap [ LIHAT SEMUA > ] -> /history tab LOG DROP
      await tester.drag(find.byType(ListView), const Offset(0, -420));
      await tester.pumpAndSettle();
      await tester.tap(find.text('RIWAYAT DROP'));
      await tester.pump();
      await tester.tap(find.text('[ LIHAT SEMUA > ]'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      expect(find.text('RIWAYAT PENERBANGAN'), findsOneWidget);
      expect(find.textContaining('LAT -6.897'), findsWidgets);

      disposeProvider();
      await tester.pumpWidget(const SizedBox());
    },
  );
}
