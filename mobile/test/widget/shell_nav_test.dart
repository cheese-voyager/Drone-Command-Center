import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/core/theme/app_theme.dart';
import 'package:drone_command_center/data/models/battery_info.dart';
import 'package:drone_command_center/data/models/drone_status.dart';
import 'package:drone_command_center/data/models/navigation_info.dart';
import 'package:drone_command_center/features/dashboard/pages/dashboard_page.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:drone_command_center/features/dashboard/widgets/battery_cell_bar.dart';
import 'package:drone_command_center/features/shell/app_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_test/flutter_test.dart';

import '../mocks/mock_drone_repository.dart';

void main() {
  testWidgets('AppShell menampilkan Overview Dotwave tanpa tombol Settings di header dan navigasi drawer', (tester) async {
    final previousDummy = AppConfig.dummyMode.value;
    AppConfig.dummyMode.value = true;
    final provider = DashboardProvider();
    var disposed = false;
    void disposeProvider() {
      if (disposed) return;
      disposed = true;
      provider.dispose();
    }
    addTearDown(() {
      disposeProvider();
      AppConfig.dummyMode.value = previousDummy;
    });

    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light(),
        darkTheme: AppTheme.dark(),
        themeMode: ThemeMode.dark,
        home: AppShell(themeMode: ValueNotifier(ThemeMode.dark), provider: provider),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 200));

    expect(find.text('OVERVIEW'), findsOneWidget);
    expect(find.text('FLIGHT TELEMETRY \u2022 CORE'), findsOneWidget);
    expect(find.text('DROP SEKARANG'), findsNothing);
    expect(find.text('Stop Darurat'), findsNothing);
    expect(find.byTooltip('Setelan'), findsNothing);

    await tester.tap(find.byIcon(Icons.menu_rounded).first);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 260));

    await tester.tap(find.widgetWithText(InkWell, 'Settings').last);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('STOP'), findsOneWidget);

    await tester.tap(find.byIcon(Icons.menu_rounded).first);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 260));
    await tester.tap(find.widgetWithText(InkWell, 'Overview').last);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('OVERVIEW'), findsOneWidget);

    disposeProvider();
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('Overview declutter: baterai 1 baris, IMU PITCH/ROLL/YAW, motor 2x2 tanpa PWM, tanpa footer peta', (tester) async {
    final previousDummy = AppConfig.dummyMode.value;
    AppConfig.dummyMode.value = false;
    final provider = DashboardProvider(
      repository: FakeDroneRepository(
        statusValue: const DroneStatus(
          connected: true,
          armed: false,
          mode: 'GUIDED',
          lat: -6.89723,
          lon: 107.63587,
          alt: 12.0,
          yaw: 215.0,
          speed: 6.5,
          voltage: 21.9,
          current: 25.0,
          gpsFix: 3,
          satellites: 12,
          nav: NavInfo(headingDeg: 215.0, altRelM: 12.0, groundspeedMps: 6.5),
          battery: BatteryInfo(
            capacityMah: 10000,
            remainingMah: 0,
            remainingPercent: 0,
            estimatedMinutesLeft: 0,
            low: false,
          ),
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
    tester.view.physicalSize = const Size(390, 900);

    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.dark(),
        home: Scaffold(body: DashboardPage(provider: provider)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 250));

    expect(tester.takeException(), isNull);

    // 1. Kartu Baterai minimalis: hanya voltase & estimasi menit, tanpa mAh/A/W
    expect(find.text('BATERAI (6S LIPO)'), findsOneWidget);
    expect(find.text('39%'), findsOneWidget);
    expect(find.text('21.9V \u2022 9 MNT'), findsOneWidget);
    expect(find.textContaining('mAh'), findsNothing);
    expect(find.textContaining('548W'), findsNothing);
    final cellBar = tester.widget<BatteryCellBar>(find.byType(BatteryCellBar));
    expect(cellBar.cellCount, 6);

    // 2. Kartu Benih & Cuaca & Pintasan minimalis + tanpa footer peta
    expect(find.textContaining('TERISI'), findsNothing);
    expect(find.textContaining('RH '), findsNothing);
    expect(find.text('8 km/h'), findsOneWidget);
    expect(find.text('0.73 km'), findsOneWidget);
    expect(find.text('21 drop'), findsOneWidget);
    expect(find.text('Idle'), findsOneWidget);
    expect(find.textContaining('agricultural zone'), findsNothing);

    // 3. IMU 3 sumbu lengkap (PITCH, ROLL, YAW tanpa titik dua) & Motor 2x2 tanpa PWM
    expect(find.text('PITCH'), findsOneWidget);
    expect(find.text('ROLL'), findsOneWidget);
    expect(find.text('YAW'), findsOneWidget);
    expect(find.text('HEADING:'), findsNothing);
    expect(find.text('215\u00B0 SW'), findsNWidgets(2));
    expect(find.text('M1'), findsOneWidget);
    expect(find.text('M2'), findsOneWidget);
    expect(find.text('M3'), findsOneWidget);
    expect(find.text('M4'), findsOneWidget);
    expect(find.text('1000'), findsNWidgets(4));
    expect(find.textContaining('PWM'), findsNothing);

    // 4. Mini map overlays active, tanpa kotak melayang UAV, legenda konsisten UAV
    expect(find.byType(FlutterMap), findsOneWidget);
    expect(find.byType(PolylineLayer), findsOneWidget);
    expect(find.byType(MarkerLayer), findsOneWidget);
    expect(find.text('\u25B2 UAV'), findsNothing);
    expect(find.text('HOME BASE'), findsNothing);
    expect(find.text('UAV'), findsOneWidget);

    disposeProvider();
    await tester.pumpWidget(const SizedBox());
  });

  for (final width in const [390.0, 412.0]) {
    testWidgets('Overview tidak overflow pada lebar layar ${width.round()}px', (tester) async {
      final previousDummy = AppConfig.dummyMode.value;
      AppConfig.dummyMode.value = true;
      final provider = DashboardProvider();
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

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.dark(),
          home: Scaffold(body: DashboardPage(provider: provider)),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 250));

      expect(tester.takeException(), isNull);
      expect(find.text('OVERVIEW'), findsOneWidget);
      expect(find.text('ATTITUDE IMU & OUTPUT MOTOR'), findsOneWidget);
      expect(find.text('RIWAYAT DROP BENIH'), findsOneWidget);
      expect(find.text('AREA OPERASI (ITENAS)'), findsOneWidget);

      disposeProvider();
      await tester.pumpWidget(const SizedBox());
    });
  }
}
