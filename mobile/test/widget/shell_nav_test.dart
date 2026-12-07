import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:drone_command_center/features/shell/app_shell.dart';
import 'package:drone_command_center/shared/widgets/bottom_dock.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('AppShell menampilkan top bar, dock, dan menu sheet', (tester) async {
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
    expect(find.text('STOP'), findsOneWidget);
    expect(find.byType(BottomDock), findsOneWidget);

    await tester.tap(find.text('Menu'));
    await tester.pumpAndSettle();

    expect(find.text('10 modul'), findsOneWidget);
    expect(find.text('Setelan'), findsWidgets);

    await tester.tap(find.text('Setelan').last);
    await tester.pumpAndSettle();

    expect(find.text('Sumber data'), findsOneWidget);

    disposeProvider();
    await tester.pumpWidget(const SizedBox());
  });
}
