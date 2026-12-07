import 'dart:ui';

import 'package:flutter/material.dart';

import '../../core/constants/app_colors.dart';
import '../../core/theme/app_theme.dart';

class NavItemDef {
  const NavItemDef({required this.id, required this.label, required this.icon});
  final String id;
  final String label;
  final IconData icon;
}

const kAllNavItems = <NavItemDef>[
  NavItemDef(id: 'dashboard', label: 'Dashboard', icon: Icons.space_dashboard_rounded),
  NavItemDef(id: 'map', label: 'Peta', icon: Icons.map_outlined),
  NavItemDef(id: 'weather', label: 'Cuaca', icon: Icons.cloud_outlined),
  NavItemDef(id: 'drop', label: 'Drop', icon: Icons.grain_rounded),
  NavItemDef(id: 'thruster', label: 'Thruster', icon: Icons.air_rounded),
  NavItemDef(id: 'battery', label: 'Baterai', icon: Icons.battery_charging_full_rounded),
  NavItemDef(id: 'seed', label: 'Benih', icon: Icons.spa_outlined),
  NavItemDef(id: 'history', label: 'Riwayat', icon: Icons.history_rounded),
  NavItemDef(id: 'video', label: 'Kamera', icon: Icons.videocam_outlined),
  NavItemDef(id: 'settings', label: 'Setelan', icon: Icons.tune_rounded),
];

const kDockItems = <NavItemDef>[
  NavItemDef(id: 'dashboard', label: 'Dashboard', icon: Icons.space_dashboard_rounded),
  NavItemDef(id: 'map', label: 'Peta', icon: Icons.map_outlined),
  NavItemDef(id: 'drop', label: 'Drop', icon: Icons.grain_rounded),
  NavItemDef(id: 'video', label: 'Kamera', icon: Icons.videocam_outlined),
  NavItemDef(id: 'menu', label: 'Menu', icon: Icons.grid_view_rounded),
];

class BottomDock extends StatelessWidget {
  const BottomDock({
    super.key,
    required this.activeId,
    required this.onSelect,
    required this.onOpenMenu,
  });

  final String activeId;
  final ValueChanged<String> onSelect;
  final VoidCallback onOpenMenu;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final bottom = MediaQuery.of(context).padding.bottom;
    return Padding(
      padding: EdgeInsets.fromLTRB(16, 0, 16, bottom > 0 ? bottom : 12),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
            decoration: BoxDecoration(
              color: c.panel,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: c.border),
              boxShadow: [BoxShadow(color: c.shadow, blurRadius: 24, offset: const Offset(0, 8))],
            ),
            child: Row(
              children: [
                for (final item in kDockItems)
                  Expanded(
                    child: _DockButton(
                      item: item,
                      active: item.id == 'menu' ? false : item.id == activeId,
                      onTap: () => item.id == 'menu' ? onOpenMenu() : onSelect(item.id),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _DockButton extends StatelessWidget {
  const _DockButton({required this.item, required this.active, required this.onTap});
  final NavItemDef item;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final fg = active ? c.accent : c.textSecondary;
    return Semantics(
      button: true,
      selected: active,
      label: item.label,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: active ? withA(c.accent, 0.12) : Colors.transparent,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(item.icon, size: 22, color: fg),
              const SizedBox(height: 4),
              Text(
                item.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: DccText.ui(fg, size: 10, weight: active ? FontWeight.w700 : FontWeight.w500),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

Future<void> showMenuSheet(
  BuildContext context, {
  required String activeId,
  required ValueChanged<String> onSelect,
}) {
  final c = context.dcc;
  return showModalBottomSheet<void>(
    context: context,
    backgroundColor: Colors.transparent,
    isScrollControlled: true,
    builder: (ctx) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(24),
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
            child: Container(
              padding: EdgeInsets.fromLTRB(16, 10, 16, 16 + MediaQuery.of(ctx).padding.bottom),
              decoration: BoxDecoration(
                color: c.raised,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: c.border),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(width: 40, height: 4, decoration: BoxDecoration(color: c.borderStrong, borderRadius: BorderRadius.circular(999))),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Text('Menu', style: DccText.ui(c.text, size: 16, weight: FontWeight.w700)),
                      const Spacer(),
                      Text('10 modul', style: DccText.mono(c.textMuted, size: 10)),
                    ],
                  ),
                  const SizedBox(height: 14),
                  GridView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: kAllNavItems.length,
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 4,
                      mainAxisSpacing: 10,
                      crossAxisSpacing: 10,
                      childAspectRatio: 0.9,
                    ),
                    itemBuilder: (context, i) {
                      final item = kAllNavItems[i];
                      final active = item.id == activeId;
                      final fg = active ? c.accent : c.text;
                      return InkWell(
                        borderRadius: BorderRadius.circular(16),
                        onTap: () {
                          Navigator.of(ctx).pop();
                          onSelect(item.id);
                        },
                        child: Container(
                          decoration: BoxDecoration(
                            color: active ? withA(c.accent, 0.12) : c.inset,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: active ? withA(c.accent, 0.35) : c.border),
                          ),
                          padding: const EdgeInsets.all(8),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(item.icon, color: fg, size: 22),
                              const SizedBox(height: 8),
                              Text(
                                item.label,
                                textAlign: TextAlign.center,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: DccText.ui(fg, size: 10, weight: active ? FontWeight.w700 : FontWeight.w500),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    },
  );
}
