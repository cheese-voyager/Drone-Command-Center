import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:drone_command_center/features/shell/app_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('app shell renders dashboard', (WidgetTester tester) async {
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

    expect(find.text('Astra Versa'), findsOneWidget);
    expect(find.text('Dashboard'), findsWidgets);

    disposeProvider();
    await tester.pumpWidget(const SizedBox());
  });
}
