import 'package:flutter/material.dart';

import '../../core/config/app_config.dart';
import '../../core/constants/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../shared/widgets/app_top_bar.dart';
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
  bool _sidebarOpen = true;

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

  void _go(String id) => setState(() => _page = id);
  void _toggleSidebar() => setState(() => _sidebarOpen = !_sidebarOpen);

  Widget _pageFor(String id) {
    switch (id) {
      case 'dashboard':
        return DashboardPage(
          provider: _dashboard,
          onOpenMap: () => _go('map'),
          onOpenDrop: () => _go('drop'),
          onOpenWeather: () => _go('weather'),
          onOpenThruster: () => _go('thruster'),
          onOpenSettings: () => _go('settings'),
          onOpenMenu: _toggleSidebar,
          onStop: _stop,
          onOpenBattery: () => _go('battery'),
        );
      case 'map':
        return MapPage(
          provider: _dashboard,
          onNavigate: _go,
          onOpenSettings: () => _go('settings'),
        );
      case 'weather':
        return WeatherPage(provider: _dashboard, onOpenMenu: _toggleSidebar);
      case 'drop':
        return DropPage(
          provider: _dashboard,
          onNavigate: _go,
          onOpenSettings: () => _go('settings'),
        );
      case 'thruster':
        return ThrusterTestPage(
          provider: _dashboard,
          onBack: () => _go('dashboard'),
          onNavigate: _go,
          onOpenSettings: () => _go('settings'),
          onOpenMenu: _toggleSidebar,
        );
      case 'battery':
        return BatteryPage(
          provider: _dashboard,
          onBack: () => _go('dashboard'),
          onOpenSettings: () => _go('settings'),
          onOpenMenu: _toggleSidebar,
        );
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
    final isDashboard = _page == 'dashboard';
    final isThruster = _page == 'thruster';
    final isBattery = _page == 'battery';
    final isMap = _page == 'map';
    final isDrop = _page == 'drop';
    final isWeather = _page == 'weather';
    final hideChrome = isDashboard || isThruster || isBattery || isMap || isDrop || isWeather;
    return AnimatedBuilder(
      animation: _dashboard,
      builder: (context, _) => Scaffold(
        body: Stack(
          children: [
            if (!hideChrome) const _AmbientBackground(),
            SafeArea(
              bottom: false,
                child: Row(
                  children: [
                    if (!isMap && !isDrop)
                      AnimatedContainer(
                        duration: const Duration(milliseconds: 180),
                        curve: Curves.easeOut,
                        width: _sidebarOpen ? 72 : 0,
                        clipBehavior: Clip.hardEdge,
                        decoration: const BoxDecoration(),
                        child: OverflowBox(
                          alignment: Alignment.topLeft,
                          minWidth: 0,
                          maxWidth: 72,
                          child: _SideRail(
                            activeId: _page,
                            onSelect: _go,
                          ),
                        ),
                      ),
                    Expanded(
                      child: Column(
                        children: [
                          if (!hideChrome)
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
                  ],
                ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SideRail extends StatelessWidget {
  const _SideRail({required this.activeId, required this.onSelect});
  final String activeId;
  final ValueChanged<String> onSelect;

  static const _items = <_NavDef>[
    _NavDef('dashboard', 'Overview', Icons.grid_view_rounded),
    _NavDef('map', 'Map', Icons.map_outlined),
    _NavDef('drop', 'Drop', Icons.filter_alt_outlined),
    _NavDef('thruster', 'Thruster', Icons.cyclone_rounded),
    _NavDef('battery', 'Battery', Icons.battery_charging_full_rounded),
    _NavDef('weather', 'Cuaca', Icons.cloud_outlined),
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 72,
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(right: BorderSide(color: Color(0xFFE2E8F0))),
      ),
      child: Column(
        children: [
          const SizedBox(height: 12),
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [Color(0xFF0EA5E9), Color(0xFF6366F1)]),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(Icons.flight_takeoff_rounded, color: Colors.white, size: 20),
          ),
          const SizedBox(height: 16),
          for (final item in _items)
            _RailItem(
              def: item,
              active: item.id == activeId,
              onTap: () => onSelect(item.id),
            ),
          const Spacer(),
          _RailItem(
            def: const _NavDef('settings', 'Settings', Icons.settings_outlined),
            active: activeId == 'settings',
            onTap: () => onSelect('settings'),
          ),
          const SizedBox(height: 12),
        ],
      ),
    );
  }
}

class _NavDef {
  const _NavDef(this.id, this.label, this.icon);
  final String id;
  final String label;
  final IconData icon;
}

class _RailItem extends StatelessWidget {
  const _RailItem({required this.def, required this.active, required this.onTap});
  final _NavDef def;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    const activeA = Color(0xFF0EA5E9);
    const activeB = Color(0xFF6366F1);
    final fg = active ? activeB : const Color(0xFF64748B);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 10),
          decoration: BoxDecoration(
            color: active ? activeA.withValues(alpha: 0.10) : Colors.transparent,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: active ? activeB.withValues(alpha: 0.22) : Colors.transparent),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(def.icon, size: 22, color: fg),
              const SizedBox(height: 4),
              Text(
                def.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 9.5, fontWeight: active ? FontWeight.w700 : FontWeight.w500, color: fg),
              ),
            ],
          ),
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

