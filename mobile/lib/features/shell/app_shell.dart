import 'package:flutter/material.dart';

import '../../core/config/app_config.dart';
import '../../core/constants/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../shared/widgets/app_top_bar.dart';
import '../../shared/widgets/bottom_dock.dart';
import '../battery/pages/battery_page.dart';
import '../dashboard/pages/dashboard_page.dart';
import '../dashboard/providers/dashboard_provider.dart';
import '../drop/pages/drop_page.dart';
import '../history/pages/history_page.dart';
import '../map/pages/map_page.dart';
import '../seed/pages/seed_page.dart';
import '../settings/pages/settings_page.dart';
import '../thruster_test/pages/thruster_test_page.dart';
import '../video/pages/video_page.dart';
import '../weather/pages/weather_page.dart';

class AppShell extends StatefulWidget {
  const AppShell({
    super.key,
    required this.themeMode,
    this.onEmergencyStop,
    this.provider,
  });

  final ValueNotifier<ThemeMode> themeMode;
  final VoidCallback? onEmergencyStop;
  final DashboardProvider? provider;

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  late final DashboardProvider _dashboard;
  late final bool _ownsDashboard;
  String _page = 'dashboard';

  @override
  void initState() {
    super.initState();
    _ownsDashboard = widget.provider == null;
    _dashboard = widget.provider ?? DashboardProvider();
  }

  @override
  void dispose() {
    if (_ownsDashboard) _dashboard.dispose();
    super.dispose();
  }

  Widget _pageFor(String id) {
    switch (id) {
      case 'dashboard':
        return DashboardPage(
          provider: _dashboard,
          onOpenMap: () => setState(() => _page = 'map'),
        );
      case 'map':
        return MapPage(provider: _dashboard);
      case 'weather':
        return WeatherPage(provider: _dashboard);
      case 'drop':
        return DropPage(provider: _dashboard);
      case 'thruster':
        return ThrusterTestPage(provider: _dashboard);
      case 'battery':
        return BatteryPage(provider: _dashboard);
      case 'seed':
        return SeedPage(provider: _dashboard);
      case 'history':
        return HistoryPage(provider: _dashboard);
      case 'video':
        return VideoPage(provider: _dashboard);
      case 'settings':
        return SettingsPage(provider: _dashboard);
      default:
        return const SizedBox.shrink();
    }
  }

  void _toggleTheme(Brightness current) {
    widget.themeMode.value =
        current == Brightness.dark ? ThemeMode.light : ThemeMode.dark;
  }

  Future<void> _stop() async {
    widget.onEmergencyStop?.call();
    final outcome = await _dashboard.emergencyStop();
    if (!mounted) return;
    final c = context.dcc;
    final stopped = outcome.result?.stopped ?? false;
    final message = outcome.error ??
        (stopped
            ? 'STOP darurat berhasil: semua aktuator dihentikan.'
            : 'STOP darurat terkirim. Status stop belum dikonfirmasi.');
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          message,
          style: DccText.ui(outcome.error != null || !stopped ? c.warn : c.text,
              size: 12),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final brightness = Theme.of(context).brightness;
    return AnimatedBuilder(
      animation: _dashboard,
      builder: (context, _) => Scaffold(
        extendBody: true,
        body: Stack(
          children: [
            const _AmbientBackground(),
            SafeArea(
              bottom: false,
              child: Column(
                children: [
                  AppTopBar(
                    dark: brightness == Brightness.dark,
                    online: _dashboard.backendOnline,
                    dummy: AppConfig.dummyMode.value,
                    onToggleTheme: () => _toggleTheme(brightness),
                    onStop: _stop,
                  ),
                  Expanded(
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 180),
                      child: KeyedSubtree(
                          key: ValueKey(_page), child: _pageFor(_page)),
                    ),
                  ),
                ],
              ),
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: BottomDock(
                activeId: _page,
                onSelect: (id) => setState(() => _page = id),
                onOpenMenu: () => showMenuSheet(
                  context,
                  activeId: _page,
                  onSelect: (id) => setState(() => _page = id),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AmbientBackground extends StatelessWidget {
  const _AmbientBackground();

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    return IgnorePointer(
      child: Stack(
        children: [
          Positioned.fill(child: ColoredBox(color: c.bg)),
          Positioned(
            top: -60,
            right: -20,
            child: Container(
              width: 220,
              height: 220,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: withA(c.accent, 0.08),
              ),
            ),
          ),
          Positioned(
            top: 220,
            left: -80,
            child: Container(
              width: 220,
              height: 220,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: withA(c.action, 0.06),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
