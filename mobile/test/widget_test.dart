import 'package:drone_command_center/app.dart';
import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/data/models/battery_info.dart';
import 'package:drone_command_center/data/models/drone_status.dart';
import 'package:drone_command_center/data/models/seed_info.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'mocks/mock_drone_repository.dart';

void main() {
  testWidgets('preflight launches into app shell dashboard', (WidgetTester tester) async {
    final previousDummy = AppConfig.dummyMode.value;
    AppConfig.dummyMode.value = true;
    addTearDown(() {
      AppConfig.dummyMode.value = previousDummy;
    });

    final provider = DashboardProvider(
      repository: FakeDroneRepository(
        statusValue: const DroneStatus(
          connected: true,
          armed: false,
          mode: 'STABILIZE',
          lat: -6.9733,
          lon: 107.6302,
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
          seed: SeedInfo(loaded: 40, dropped: 12, remaining: 28),
        ),
      ),
    );

    await tester.pumpWidget(DccApp(provider: provider));
    await tester.pump(const Duration(milliseconds: 100));

    expect(find.text('DroneX'), findsWidgets);
    expect(find.text('Ready for Launch'), findsOneWidget);
    expect(find.text('Launch Mission'), findsOneWidget);

    await tester.drag(find.byType(GestureDetector).last, const Offset(400, 0));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    // Dashboard baru memakai header DroneX sendiri (tanpa AppTopBar Astra Versa)
    expect(find.text('DroneX'), findsWidgets);
    expect(find.text('Overview'), findsWidgets);

    await tester.pumpWidget(const SizedBox.shrink());
    provider.dispose();
  });
}
