import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/core/theme/app_theme.dart';
import 'package:drone_command_center/data/models/battery_info.dart';
import 'package:drone_command_center/data/models/diagnostics_info.dart';
import 'package:drone_command_center/data/models/drone_status.dart';
import 'package:drone_command_center/features/battery/pages/battery_page.dart';
import 'package:drone_command_center/features/battery/widgets/battery_config_sheet.dart';
import 'package:drone_command_center/features/battery/widgets/battery_orbital_gauge.dart';
import 'package:drone_command_center/features/battery/widgets/cell_balance_equalizer.dart';
import 'package:drone_command_center/features/battery/widgets/power_history_chart.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../mocks/mock_drone_repository.dart';

class _TrackingBatteryRepo extends FakeDroneRepository {
  _TrackingBatteryRepo({super.statusValue});

  BatterySetup? lastSetup;

  @override
  Future<BatterySetup> configureBattery(BatterySetup setup) async {
    lastSetup = setup;
    return setup;
  }
}

void main() {
  for (final width in const [390.0, 412.0]) {
    testWidgets(
      'Halaman BATERAI & DAYA bebas overflow di ${width.round()}px, Orbital Gauge, Equalizer, & Konfigurasi 4S -> 6S',
      (tester) async {
        final prevDummy = AppConfig.dummyMode.value;
        AppConfig.dummyMode.value = false;
        final repo = _TrackingBatteryRepo(
          statusValue: const DroneStatus(
            connected: true,
            armed: false,
            voltage: 15.42,
            current: 25.0,
            battery: BatteryInfo(
              capacityMah: 5200,
              remainingMah: 4576,
              remainingPercent: 88,
              estimatedMinutesLeft: 32,
              low: false,
              usedMah: 624,
              avgCurrent: 25.0,
            ),
            power: PowerInfo(
              cellVoltagesV: [3.86, 3.85, 3.87, 3.85],
            ),
          ),
        );
        final provider = DashboardProvider(repository: repo);
        // Seed beberapa titik historis untuk grafik multi-lapis
        final now = DateTime(2026, 12, 25, 14, 15);
        for (var i = 0; i < 6; i++) {
          provider.history.add(
            repo.statusValue.copyWith(
              voltage: 15.8 - i * 0.08,
              current: 20.0 + i * 1.0,
              battery: BatteryInfo(
                capacityMah: 5200,
                remainingMah: 4900 - i * 60,
                remainingPercent: 94 - i * 1.2,
                low: false,
              ),
            ),
            now: now.add(Duration(minutes: i * 5)),
          );
        }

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
            home: Scaffold(body: BatteryPage(provider: provider)),
          ),
        );
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 250));

        expect(tester.takeException(), isNull);

        // A. Header seragam (tanpa ikon setting & tanpa badge % ganda)
        expect(find.text('BATERAI & DAYA'), findsOneWidget);
        expect(find.text('TELEMETRI DAYA & SIKLUS \u2022 DRN-01'), findsOneWidget);
        expect(find.text('AMAN'), findsOneWidget);
        expect(find.byIcon(Icons.settings_outlined), findsNothing);

        // B. Hero Dual-Concentric Orbital Gauge
        expect(find.byType(BatteryOrbitalGauge), findsOneWidget);
        expect(find.text('15.42V'), findsOneWidget);
        expect(find.text('TOTAL TEGANGAN'), findsOneWidget);
        expect(find.text('3.85V/SEL'), findsOneWidget);
        expect(find.text('RATA-RATA SEL'), findsOneWidget);
        expect(find.text('88%'), findsOneWidget);
        expect(find.text('4576 / 5200 mAh'), findsOneWidget);

        // C. Section Keseimbangan Sel (4S)
        expect(find.byType(CellBalanceEqualizerSection), findsOneWidget);
        expect(find.text('KESEIMBANGAN SEL (4S)'), findsOneWidget);
        expect(find.text('\u0394 0.02V \u2022 SEIMBANG'), findsOneWidget);

        // D. Section Riwayat Daya Historis & toggle 3 layer
        await tester.drag(find.byType(ListView), const Offset(0, -240));
        await tester.pump();
        expect(find.byType(PowerHistoryChartSection), findsOneWidget);
        expect(find.text('RIWAYAT DAYA HISTORIS'), findsOneWidget);
        expect(find.text('BATERAI %'), findsOneWidget);
        expect(find.text('TEGANGAN V'), findsOneWidget);
        expect(find.text('ARUS A'), findsOneWidget);

        await tester.tap(find.text('ARUS A'));
        await tester.pump();

        // E. Bottom Bar + Sheet Konfigurasi & Siklus (ubah 4S -> 6S, batas 25% -> 30%, 10000 mAh)
        expect(find.byType(BatteryBottomBar), findsOneWidget);
        expect(
          find.text('PACK AKTIF: 4S \u2022 5200 mAh \u2022 BATAS 25%'),
          findsOneWidget,
        );
        await tester.tap(find.text('KONFIGURASI & SIKLUS \u25B2'));
        await tester.pumpAndSettle();

        expect(find.byType(BatteryConfigSheet), findsOneWidget);
        expect(find.text('KONFIGURASI PACK'), findsOneWidget);
        expect(find.text('RIWAYAT SIKLUS (LOKAL)'), findsOneWidget);

        // Pilih preset 10000, naikkan sel 4S -> 6S (+2x), naikkan batas aman 25% -> 30% (+1x)
        await tester.tap(find.text('10000'));
        await tester.pump();
        await tester.tap(find.byTooltip('Tambah sel'));
        await tester.pump();
        await tester.tap(find.byTooltip('Tambah sel'));
        await tester.pump();
        await tester.tap(find.byTooltip('Tambah batas aman'));
        await tester.pump();

        expect(find.text('6S'), findsOneWidget);
        expect(find.text('30%'), findsOneWidget);

        await tester.tap(find.text('\u2713 SIMPAN & RESET SIKLUS'));
        await tester.pumpAndSettle();

        // Verifikasi provider dipanggil & UI langsung update ke 6S & RTL 30%
        expect(repo.lastSetup?.capacityMah, 10000);
        expect(repo.lastSetup?.cells, 6);
        expect(repo.lastSetup?.minSafePercent, 30);

        expect(
          find.text('PACK AKTIF: 6S \u2022 10000 mAh \u2022 BATAS 30%'),
          findsOneWidget,
        );

        // Scroll balik ke atas dan verifikasi Orbital Gauge + Equalizer 6S
        await tester.drag(find.byType(ListView), const Offset(0, 300));
        await tester.pump();
        final gauge = tester.widget<BatteryOrbitalGauge>(
          find.byType(BatteryOrbitalGauge),
        );
        expect(gauge.minSafePercent, 30);
        expect(gauge.cellCount, 6);
        expect(find.text('KESEIMBANGAN SEL (6S)'), findsOneWidget);

        // Buka sheet lagi -> tab RIWAYAT SIKLUS (LOKAL) menampilkan catatan reset baru
        await tester.tap(find.text('KONFIGURASI & SIKLUS \u25B2'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('RIWAYAT SIKLUS (LOKAL)'));
        await tester.pump();
        expect(
          find.text('6S \u2022 10000 mAh \u2022 RTL 30%'),
          findsOneWidget,
        );

        expect(tester.takeException(), isNull);

        disposeProvider();
        await tester.pumpWidget(const SizedBox());
      },
    );
  }

  testWidgets(
    'Halaman BATERAI & DAYA saat offline menampilkan fallback -- dan BELUM ADA DATA HISTORIS tanpa crash',
    (tester) async {
      final prevDummy = AppConfig.dummyMode.value;
      AppConfig.dummyMode.value = false;
      final provider = DashboardProvider(
        repository: _TrackingBatteryRepo(statusValue: DroneStatus.empty),
      );
      // Kosongkan sampel historis untuk menguji placeholder kosong
      provider.clearHistory();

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
          home: Scaffold(body: BatteryPage(provider: provider)),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));
      provider.clearHistory();
      await tester.pump();

      expect(tester.takeException(), isNull);
      expect(find.text('OFFLINE'), findsOneWidget);
      expect(find.text('--V'), findsOneWidget);
      expect(find.text('--V/SEL'), findsOneWidget);
      expect(find.text('--%'), findsOneWidget);
      expect(find.text('\u0394 --V \u2022 OFFLINE'), findsOneWidget);

      await tester.drag(find.byType(ListView), const Offset(0, -240));
      await tester.pump();
      expect(find.text('BELUM ADA DATA HISTORIS'), findsOneWidget);

      disposeProvider();
      await tester.pumpWidget(const SizedBox());
    },
  );
}
