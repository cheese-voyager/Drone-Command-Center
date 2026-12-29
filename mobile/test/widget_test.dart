import 'package:drone_command_center/app.dart';
import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/data/models/battery_info.dart';
import 'package:drone_command_center/data/models/drone_status.dart';
import 'package:drone_command_center/data/models/seed_info.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:drone_command_center/features/preflight/widgets/dotwave_boot_widgets.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'mocks/mock_drone_repository.dart';

void main() {
  for (final width in const [390.0, 412.0]) {
    testWidgets(
      'Auto-Boot Dotwave Splash bebas overflow di ${width.round()}px dan otomatis masuk ke Overview',
      (WidgetTester tester) async {
        final previousDummy = AppConfig.dummyMode.value;
        AppConfig.dummyMode.value = true;
        final provider = DashboardProvider(
          repository: FakeDroneRepository(
            statusValue: const DroneStatus(
              connected: true,
              armed: false,
              mode: 'STABILIZE',
              lat: -6.89723,
              lon: 107.63587,
              alt: 12.4,
              speed: 1.2,
              yaw: 90,
              gpsFix: 3,
              satellites: 10,
              battery: BatteryInfo(
                capacityMah: 5000,
                remainingMah: 4000,
                remainingPercent: 80,
                low: false,
                estimatedMinutesLeft: 18,
                usedMah: 1000,
                avgCurrent: 3.2,
              ),
              seed: SeedInfo(loaded: 100, dropped: 21, remaining: 79),
            ),
          ),
        );

        var disposed = false;
        void disposeProvider() {
          if (disposed) return;
          disposed = true;
          provider.dispose();
        }

        addTearDown(() {
          disposeProvider();
          AppConfig.dummyMode.value = previousDummy;
          tester.view.resetPhysicalSize();
          tester.view.resetDevicePixelRatio();
        });

        tester.view.devicePixelRatio = 1.0;
        tester.view.physicalSize = Size(width, 844);

        await tester.pumpWidget(DccApp(provider: provider));
        await tester.pump(const Duration(milliseconds: 120));

        expect(tester.takeException(), isNull);

        // Elemen lama sudah dihapus total
        expect(find.text('DroneX'), findsNothing);
        expect(find.text('Ready for Launch'), findsNothing);
        expect(find.text('Launch Mission'), findsNothing);
        expect(find.byIcon(Icons.close), findsNothing);
        expect(find.textContaining('SISTEM SEDANG DIMUAT'), findsNothing);

        // A. Top Metadata Bar
        expect(find.text('DRN-01 \u2022 LAB I-WILL ITENAS'), findsOneWidget);
        expect(find.textContaining('SYSTEM BOOT \u2022 '), findsOneWidget);

        // B. Centerpiece Stealth Emblem & Brand
        expect(find.byType(StealthEmblemFrame), findsOneWidget);
        expect(find.text('ASTRA VERSA'), findsOneWidget);
        expect(find.text('GROUND CONTROL STATION \u2022 V2.4'), findsOneWidget);

        // C. Lower-Middle Dotwave Spectral + Segmented Bar + Skala 00..100
        expect(find.byType(DotwaveSpectralWave), findsOneWidget);
        expect(find.byType(BootSegmentedProgressBar), findsOneWidget);
        expect(find.text('00'), findsOneWidget);
        expect(find.text('25'), findsOneWidget);
        expect(find.text('50'), findsOneWidget);
        expect(find.text('75'), findsOneWidget);
        expect(find.text('100'), findsOneWidget);

        // Progres bergerak hingga 100% lalu otomatis masuk Overview tanpa interaksi manual
        await tester.pump(const Duration(milliseconds: 2450));
        expect(find.text('SYSTEM BOOT \u2022 100%'), findsOneWidget);

        // Jeda 220ms + transisi fade 350ms -> otomatis masuk Dashboard Overview
        await tester.pump(const Duration(milliseconds: 300));
        await tester.pump(const Duration(milliseconds: 450));

        expect(tester.takeException(), isNull);
        expect(find.text('OVERVIEW'), findsOneWidget);
        expect(find.text('FLIGHT TELEMETRY \u2022 CORE'), findsOneWidget);

        // pushReplacement: tombol Back tidak bisa kembali ke splash screen
        final navState = tester.state<NavigatorState>(find.byType(Navigator));
        expect(navState.canPop(), isFalse);

        disposeProvider();
        await tester.pumpWidget(const SizedBox.shrink());
      },
    );
  }
}
