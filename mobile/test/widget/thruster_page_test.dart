import 'package:drone_command_center/core/config/app_config.dart';
import 'package:drone_command_center/core/theme/app_theme.dart';
import 'package:drone_command_center/data/models/drone_status.dart';
import 'package:drone_command_center/data/models/thruster_status.dart';
import 'package:drone_command_center/features/dashboard/providers/dashboard_provider.dart';
import 'package:drone_command_center/features/thruster_test/pages/thruster_test_page.dart';
import 'package:drone_command_center/features/thruster_test/widgets/thruster_action_dock.dart';
import 'package:drone_command_center/features/thruster_test/widgets/thruster_param_card.dart';
import 'package:drone_command_center/features/thruster_test/widgets/thruster_radar_hero.dart';
import 'package:drone_command_center/features/thruster_test/widgets/thruster_scope_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../mocks/mock_drone_repository.dart';

class _TrackingThrusterRepo extends FakeDroneRepository {
  _TrackingThrusterRepo({super.statusValue});

  int testCalls = 0;
  int stopCalls = 0;
  String? lastTarget;
  double? lastThrust;
  double? lastDuration;

  @override
  Future<ThrusterResult> testThruster({
    required String target,
    required double thrustPercent,
    required double durationS,
  }) async {
    testCalls++;
    lastTarget = target;
    lastThrust = thrustPercent;
    lastDuration = durationS;
    return ThrusterResult(
      target: target,
      thrust: thrustPercent,
      duration: durationS,
    );
  }

  @override
  Future<ThrusterResult> emergencyStop() async {
    stopCalls++;
    return const ThrusterResult(
      target: 'all',
      thrust: 0,
      duration: 0,
      stopped: true,
    );
  }
}

void main() {
  for (final width in const [390.0, 412.0]) {
    testWidgets(
      'Halaman TES THRUSTER bebas overflow di ${width.round()}px, radar monokrom, parameter, scope, & dock 6:4',
      (tester) async {
        final prevDummy = AppConfig.dummyMode.value;
        AppConfig.dummyMode.value = false;
        final repo = _TrackingThrusterRepo(
          statusValue: const DroneStatus(
            connected: true,
            armed: false,
            satellites: 12,
            voltage: 13.6,
            current: 0.0,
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
        tester.view.physicalSize = Size(width, 844);

        await tester.pumpWidget(
          MaterialApp(
            theme: AppTheme.dark(),
            home: Scaffold(body: ThrusterTestPage(provider: provider)),
          ),
        );
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 250));

        expect(tester.takeException(), isNull);

        // A. Sticky Header seragam (tanpa tombol ? dan tanpa STOP ALL ganda di header)
        expect(find.text('TES THRUSTER'), findsOneWidget);
        expect(
          find.text('UJI AKTUATOR & KALIBRASI PROPULSI \u2022 DRN-01'),
          findsOneWidget,
        );
        expect(find.text('Siap'), findsOneWidget);
        expect(find.byIcon(Icons.question_mark_rounded), findsNothing);
        // STOP ALL hanya ada 1 kali (di Bottom Dock, bukan duplikat di header)
        expect(find.text('\u25A0 STOP ALL'), findsOneWidget);

        // B. Baris telemetri 4 chip
        expect(find.text('DISARMED'), findsOneWidget);
        expect(find.text('GPS: 12 SAT'), findsOneWidget);
        expect(find.text('13.6V'), findsOneWidget);
        expect(find.text('0.0A'), findsOneWidget);

        // C. Hero Radar + Foto Drone Monokrom + 4 Callout Motor
        expect(find.byType(ThrusterRadarHeroCard), findsOneWidget);
        expect(find.text('VISUALISASI UNIT & TELEMETRI REAL-TIME'), findsOneWidget);
        expect(find.text('STANDBY'), findsOneWidget);
        expect(find.textContaining('Motor Status:'), findsNothing);
        expect(find.byType(ColorFiltered), findsWidgets);
        expect(find.text('M3 (CW) \u2022 FRONT L'), findsOneWidget);
        expect(find.text('M1 (CCW) \u2022 FRONT R'), findsOneWidget);
        expect(find.text('M2 (CCW) \u2022 REAR L'), findsOneWidget);
        expect(find.text('M4 (CW) \u2022 REAR R'), findsOneWidget);
        expect(find.text('1000 PWM'), findsNWidgets(4));

        // D. Parameter & Target Pengujian
        await tester.drag(find.byType(ListView), const Offset(0, -300));
        await tester.pump();
        expect(find.byType(ThrusterParamCard), findsOneWidget);
        expect(find.text('SEMUA MOTOR'), findsOneWidget);
        expect(find.text('SEEDER (CH9)'), findsOneWidget);
        expect(find.text('50%'), findsOneWidget);
        expect(find.text('10s'), findsOneWidget);

        // Pilih target M1, preset 20%, durasi 1s
        await tester.tap(find.text('M1'));
        await tester.pump();
        await tester.tap(find.text('20%'));
        await tester.pump();
        await tester.tap(find.text('1s'));
        await tester.pump();
        expect(find.text('1.0s'), findsWidgets);

        // E. Kartu Analitik Bertab (LIVE SCOPE (PWM) | HASIL UJI)
        await tester.drag(find.byType(ListView), const Offset(0, -340));
        await tester.pump();
        expect(find.byType(ThrusterScopeCard), findsOneWidget);
        expect(find.text('LIVE SCOPE (PWM)'), findsOneWidget);
        expect(find.text('HASIL UJI'), findsOneWidget);

        // F. Fixed Bottom Action Dock (flex 6 : 4)
        expect(find.byType(ThrusterActionDock), findsOneWidget);
        final runExpanded = tester.widget<Expanded>(
          find
              .ancestor(
                of: find.text('\u25B6 JALANKAN TES THRUSTER'),
                matching: find.byType(Expanded),
              )
              .first,
        );
        final stopExpanded = tester.widget<Expanded>(
          find
              .ancestor(
                of: find.text('\u25A0 STOP ALL'),
                matching: find.byType(Expanded),
              )
              .first,
        );
        expect(runExpanded.flex, 6);
        expect(stopExpanded.flex, 4);

        // Jalankan Tes Thruster (1.0s) -> selesai -> tercatat OK di HASIL UJI
        await tester.tap(find.text('\u25B6 JALANKAN TES THRUSTER'));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));
        expect(repo.testCalls, 1);
        expect(repo.lastTarget, 'motor_1');
        expect(repo.lastThrust, 20.0);
        expect(repo.lastDuration, 1.0);

        // Tunggu durasi 1.0s selesai
        await tester.pump(const Duration(milliseconds: 900));
        await tester.pump();

        // Buka tab HASIL UJI -> verifikasi entri OK & PEAK 1200 PWM
        await tester.tap(find.text('HASIL UJI (1)'));
        await tester.pump();
        expect(find.text('OK'), findsOneWidget);
        expect(find.textContaining('PEAK 1200 PWM'), findsOneWidget);

        // Jalankan lagi lalu tekan STOP ALL di tengah tes -> tercatat ABORT
        await tester.tap(find.text('\u25B6 JALANKAN TES THRUSTER'));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 200));
        await tester.tap(find.text('\u25A0 STOP ALL'));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 200));
        expect(repo.stopCalls, 1);
        expect(find.text('ABORT'), findsOneWidget);

        expect(tester.takeException(), isNull);

        disposeProvider();
        await tester.pumpWidget(const SizedBox());
      },
    );
  }
}
