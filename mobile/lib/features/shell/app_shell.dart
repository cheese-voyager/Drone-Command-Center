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
  HistoryTab _historyTab = HistoryTab.missions;
  bool _sidebarOpen = false;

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

  void _go(String id, {HistoryTab? historyTab}) => setState(() {
        _page = id;
        if (historyTab != null) {
          _historyTab = historyTab;
        } else if (id == 'history') {
          _historyTab = HistoryTab.missions;
        }
        _sidebarOpen = false;
      });
  void _toggleSidebar() => setState(() => _sidebarOpen = !_sidebarOpen);
  void _closeSidebar() => setState(() => _sidebarOpen = false);

  Widget _pageFor(String id) {
    switch (id) {
      case 'dashboard':
        return DashboardPage(
          provider: _dashboard,
          onOpenMap: () => _go('map'),
          onOpenDrop: () => _go('drop'),
          onOpenHistory: () => _go('history', historyTab: HistoryTab.dropLogs),
          onOpenWeather: () => _go('weather'),
          onOpenThruster: () => _go('thruster'),
          onOpenSettings: () => _go('settings'),
          onOpenMenu: _toggleSidebar,
          onOpenBattery: () => _go('battery'),
        );
      case 'map':
        return MapPage(
          provider: _dashboard,
          onNavigate: _go,
          onOpenSettings: () => _go('settings'),
          onOpenMenu: _toggleSidebar,
        );
      case 'weather':
        return WeatherPage(provider: _dashboard, onOpenMenu: _toggleSidebar);
      case 'drop':
        return DropPage(
          provider: _dashboard,
          onNavigate: _go,
          onOpenSettings: () => _go('settings'),
          onOpenMenu: _toggleSidebar,
          onOpenHistory: () => _go('history', historyTab: HistoryTab.dropLogs),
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
        return HistoryPage(
          provider: _dashboard,
          onOpenMenu: _toggleSidebar,
          initialTab: _historyTab,
        );
      case 'video':
        return VideoPage(provider: _dashboard);
      case 'settings':
        return SettingsPage(provider: _dashboard, onOpenMenu: _toggleSidebar);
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
    final isHistory = _page == 'history';
    final hideChrome =
        isDashboard || isThruster || isBattery || isMap || isDrop || isWeather || isHistory;
    final bodyContent = Column(
      children: [
        if (!hideChrome)
          AppTopBar(
            dark: brightness == Brightness.dark,
            online: _dashboard.backendOnline,
            dummy: AppConfig.dummyMode.value,
            onToggleTheme: () => _toggleTheme(brightness),
            onStop: _stop,
            onOpenMenu: _toggleSidebar,
          ),
        Expanded(
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 180),
            child: KeyedSubtree(
                key: ValueKey(_page), child: _pageFor(_page)),
          ),
        ),
      ],
    );
    return AnimatedBuilder(
      animation: _dashboard,
      builder: (context, _) => Scaffold(
        body: Stack(
          children: [
            if (!hideChrome) const _AmbientBackground(),
            if (isMap)
              bodyContent
            else
              SafeArea(
                bottom: false,
                child: bodyContent,
              ),
            if (_sidebarOpen)
              Positioned.fill(
                child: GestureDetector(
                  onTap: _closeSidebar,
                  behavior: HitTestBehavior.opaque,
                  child: ColoredBox(color: Colors.black.withValues(alpha: 0.28)),
                ),
              ),
            AnimatedPositioned(
              duration: const Duration(milliseconds: 220),
              curve: Curves.easeOutCubic,
              top: 0,
              bottom: 0,
              left: _sidebarOpen ? 0 : -280,
              child: SafeArea(
                bottom: false,
                child: _SideDrawer(
                  activeId: _page,
                  onSelect: _go,
                  onClose: _closeSidebar,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SideDrawer extends StatelessWidget {
  const _SideDrawer({required this.activeId, required this.onSelect, required this.onClose});
  final String activeId;
  final ValueChanged<String> onSelect;
  final VoidCallback onClose;

  static const _items = <_NavDef>[
    _NavDef('dashboard', 'Overview', Icons.grid_view_rounded),
    _NavDef('map', 'Map', Icons.map_outlined),
    _NavDef('history', 'Riwayat Penerbangan', Icons.history_rounded),
    _NavDef('drop', 'Drop', Icons.filter_alt_outlined),
    _NavDef('thruster', 'Thruster', Icons.cyclone_rounded),
    _NavDef('battery', 'Battery', Icons.battery_charging_full_rounded),
    _NavDef('weather', 'Cuaca', Icons.cloud_outlined),
  ];

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.drawerSurface,
      elevation: 0,
      child: Container(
        width: 252,
        decoration: const BoxDecoration(
          color: AppColors.drawerSurface,
          border: Border(right: BorderSide(color: AppColors.hairlineDivider, width: 1)),
        ),
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 10, 14),
              child: Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: AppColors.liveBadgeSurface,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: AppColors.focalCardBorder, width: 1),
                    ),
                    child: const Icon(Icons.radar_rounded, color: AppColors.accentRed, size: 18),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'ASTRA VERSA',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTextStyles.dotDisplay(
                            color: AppColors.textPrimary,
                            size: 14,
                            weight: 700,
                            letterSpacing: 0.9,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'DRN-01 \u2022 ITENAS',
                          style: AppTextStyles.mono(
                            color: AppColors.textMuted,
                            size: 9,
                            letterSpacing: 0.6,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: onClose,
                    icon: const Icon(Icons.close_rounded, color: AppColors.textSecondary, size: 19),
                    tooltip: 'Tutup menu',
                  ),
                ],
              ),
            ),
            const Divider(height: 1, thickness: 1, color: AppColors.hairlineDivider),
            const SizedBox(height: 8),
            for (final item in _items)
              _DrawerItem(
                def: item,
                active: item.id == activeId,
                onTap: () => onSelect(item.id),
              ),
            const Spacer(),
            const Divider(height: 1, thickness: 1, color: AppColors.hairlineDivider),
            const SizedBox(height: 6),
            _DrawerItem(
              def: const _NavDef('settings', 'Settings', Icons.settings_outlined),
              active: activeId == 'settings',
              onTap: () => onSelect('settings'),
            ),
            const SizedBox(height: 10),
          ],
        ),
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

class _DrawerItem extends StatelessWidget {
  const _DrawerItem({required this.def, required this.active, required this.onTap});
  final _NavDef def;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final fg = active ? AppColors.textPrimary : AppColors.textSecondary;
    final iconColor = active ? AppColors.accentRed : AppColors.textSecondary;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
          decoration: BoxDecoration(
            color: active ? AppColors.focalCardSurface : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: active ? AppColors.focalCardBorder : Colors.transparent,
              width: 1,
            ),
          ),
          child: Row(
            children: [
              Icon(def.icon, size: 18, color: iconColor),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  def.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.mono(
                    color: fg,
                    size: 12,
                    weight: active ? FontWeight.w700 : FontWeight.w500,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
              if (active)
                Container(
                  width: 5,
                  height: 5,
                  decoration: const BoxDecoration(
                    color: AppColors.accentRed,
                    shape: BoxShape.circle,
                  ),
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
