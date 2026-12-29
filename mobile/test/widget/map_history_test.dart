import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/core/theme/app_theme.dart';
import 'package:drone_command_center/data/models/drone_status.dart';
import 'package:drone_command_center/data/models/navigation_info.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:drone_command_center/features/history/pages/history_page.dart';
import 'package:drone_command_center/features/history/widgets/history_painters.dart';
import 'package:drone_command_center/features/map/pages/map_page.dart';
import 'package:drone_command_center/features/map/widgets/map_tactical_widgets.dart';
import 'package:drone_command_center/features/shell/app_shell.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_test/flutter_test.dart';

import '../mocks/mock_drone_repository.dart';

void main() {
  for (final width in const [390.0, 412.0]) {
    testWidgets('Halaman PETA bebas overflow di ${width.round()}px, proporsi tombol 3:4:3, dan target WP sinkron', (tester) async {
      final prevDummy = AppConfig.dummyMode.value;
      AppConfig.dummyMode.value = false;
      final provider = DashboardProvider(
        repository: FakeDroneRepository(
          statusValue: const DroneStatus(
            connected: true,
            armed: false,
            mode: 'GUIDED',
            lat: -6.89738,
            lon: 107.63580,
            alt: 12.0,
            speed: 8.0,
            yaw: 142.0,
            voltage: 22.2,
            current: 18.0,
            mission: MissionInfo(currentWp: 4, totalWp: 8, wpDistanceM: 38),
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
        AppConfig.dummyMode.value = prevDummy;
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      tester.view.devicePixelRatio = 1.0;
      tester.view.physicalSize = Size(width, 844);

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.dark(),
          home: Scaffold(body: MapPage(provider: provider)),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 250));

      expect(tester.takeException(), isNull);
      expect(find.text('PETA'), findsOneWidget);
      expect(find.text('DRN-01 \u2022 ITENAS'), findsOneWidget);
      expect(find.byTooltip('Setelan'), findsNothing);
      expect(find.text('LIVE CAM'), findsNothing);

      // Sinkronisasi target waypoint: WP 4/8 -> target dock tepat → WP-04 (bukan WP-05)
      expect(find.text('ROUTE #04 \u2022 WP 4/8'), findsOneWidget);
      expect(find.text('\u2192 WP-04 \u2022 38m'), findsOneWidget);

      // Proporsi 3 tombol Command Dock (flex 3 : 4 : 3)
      final mulaiBtn = tester.widget<Expanded>(
        find.ancestor(
          of: find.text('\u25B6 MULAI'),
          matching: find.byType(Expanded),
        ).first,
      );
      final dropBtn = tester.widget<Expanded>(
        find.ancestor(
          of: find.text('\u25BC DROP'),
          matching: find.byType(Expanded),
        ).first,
      );
      final stopBtn = tester.widget<Expanded>(
        find.ancestor(
          of: find.text('\u25A0 STOP'),
          matching: find.byType(Expanded),
        ).first,
      );
      expect(mulaiBtn.flex, 3);
      expect(dropBtn.flex, 4);
      expect(stopBtn.flex, 3);

      // Telemetry strip & map layers
      expect(find.text('ALT'), findsOneWidget);
      expect(find.text('SPD'), findsOneWidget);
      expect(find.text('BAT'), findsOneWidget);
      expect(find.text('BENIH'), findsOneWidget);
      expect(find.byType(FlutterMap), findsOneWidget);
      expect(find.byType(PolylineLayer), findsWidgets);
      expect(find.byType(MarkerLayer), findsOneWidget);
      expect(find.byType(MapCommandDock), findsOneWidget);

      // Toggle MULAI -> JEDA
      await tester.tap(find.text('\u25B6 MULAI'));
      await tester.pump();
      expect(find.text('\u23F8 JEDA'), findsOneWidget);

      // Toggle Edit Waypoint mode
      await tester.tap(find.byTooltip('Mode Edit Waypoint'));
      await tester.pump();
      expect(find.textContaining('MODE EDIT AKTIF'), findsOneWidget);

      // Open DAFTAR WP bottom sheet
      await tester.tap(find.text('DAFTAR WP \u25B2'));
      await tester.pumpAndSettle();
      expect(find.textContaining('DAFTAR WAYPOINT'), findsOneWidget);
      expect(find.text('+ TAMBAH'), findsOneWidget);
      expect(find.text('UPLOAD'), findsOneWidget);
      expect(find.text('HAPUS'), findsOneWidget);

      disposeProvider();
      await tester.pumpWidget(const SizedBox());
    });

    testWidgets('Halaman RIWAYAT PENERBANGAN di ${width.round()}px: Hero sinkron, tab MISI | LOG DROP, & detail koordinat', (tester) async {
      final prevDummy = AppConfig.dummyMode.value;
      AppConfig.dummyMode.value = false;
      final provider = DashboardProvider(
        repository: FakeDroneRepository(),
      );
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
          home: Scaffold(body: HistoryPage(provider: provider)),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 250));

      expect(tester.takeException(), isNull);
      expect(find.text('RIWAYAT PENERBANGAN'), findsOneWidget);
      expect(find.byTooltip('Setelan'), findsNothing);
      expect(find.text('IKHTISAR PENERBANGAN \u2022 TOTAL'), findsOneWidget);
      expect(find.byType(WeeklyActivityChart), findsOneWidget);
      expect(find.byType(MiniRoutePreview), findsWidgets);

      // Hero count dinamis sinkron dengan jumlah list (4 misi fallback -> '4' & 'SEMUA (4)')
      expect(find.text('4'), findsOneWidget);
      expect(find.text('SEMUA (4)'), findsOneWidget);
      expect(find.text('MISI (4)'), findsOneWidget);
      expect(find.textContaining('LOG DROP ('), findsOneWidget);

      // Filter chip BATAL pada tab MISI
      await tester.tap(find.textContaining('BATAL ('));
      await tester.pump();
      expect(find.text('MISI #02 \u2022 SURVEI ANGIN'), findsOneWidget);
      expect(find.text('MISI #04 \u2022 JALUR ITENAS'), findsNothing);

      // Tap kartu misi -> bottom sheet menampilkan daftar titik drop & koordinat
      await tester.tap(find.text('MISI #02 \u2022 SURVEI ANGIN'));
      await tester.pumpAndSettle();
      expect(find.textContaining('TITIK DROP & KOORDINAT'), findsOneWidget);
      expect(find.textContaining('LAT -6.897'), findsWidgets);
      expect(find.text('EKSPOR PDF'), findsOneWidget);
      expect(find.text('EKSPOR CSV'), findsOneWidget);

      // Tutup sheet lalu pindah ke tab LOG DROP
      Navigator.of(tester.element(find.text('EKSPOR PDF'))).pop();
      await tester.pumpAndSettle();
      await tester.tap(find.textContaining('LOG DROP ('));
      await tester.pump();
      expect(find.textContaining('WP-12 \u2022 MISI #04'), findsOneWidget);
      expect(find.textContaining('LAT -6.89714'), findsOneWidget);
      expect(find.text('OK'), findsWidgets);

      disposeProvider();
      await tester.pumpWidget(const SizedBox());
    });
  }

  testWidgets('Tombol [ LIHAT SEMUA > ] di Overview langsung membuka RIWAYAT PENERBANGAN pada tab LOG DROP', (tester) async {
    final prevDummy = AppConfig.dummyMode.value;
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
      AppConfig.dummyMode.value = prevDummy;
    });

    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.dark(),
        home: AppShell(themeMode: ValueNotifier(ThemeMode.dark), provider: provider),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 250));

    // Scroll ke [ LIHAT SEMUA > ] dan tap -> langsung masuk RIWAYAT PENERBANGAN tab LOG DROP
    await tester.ensureVisible(find.text('[ LIHAT SEMUA > ]'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('[ LIHAT SEMUA > ]'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    expect(find.text('RIWAYAT PENERBANGAN'), findsOneWidget);
    // Langsung berada di tab LOG DROP (koordinat LAT/LON tampil langsung, filter chips MISI tersembunyi)
    expect(find.textContaining('LAT -6.897'), findsWidgets);
    expect(find.textContaining('SEMUA ('), findsNothing);

    disposeProvider();
    await tester.pumpWidget(const SizedBox());
  });
}
