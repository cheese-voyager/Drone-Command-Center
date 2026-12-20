import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:drone_command_center/features/shell/app_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('AppShell menampilkan dashboard, sidebar, dan navigasi tab', (tester) async {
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
        home: AppShell(themeMode: ValueNotifier(ThemeMode.dark), provider: provider),
      ),
    );
    await tester.pump();

    expect(find.text('DroneX'), findsWidgets);
    expect(find.text('Overview'), findsWidgets);
    expect(find.byIcon(Icons.map_outlined), findsWidgets);

    // Buka halaman non-dashboard untuk memastikan top bar shared muncul
    await tester.tap(find.widgetWithText(InkWell, 'Map').last);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('STOP'), findsOneWidget);

    await tester.tap(find.widgetWithText(InkWell, 'Overview').last);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Start Mission'), findsOneWidget);

    disposeProvider();
    await tester.pumpWidget(const SizedBox());
  });
}
