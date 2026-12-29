import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../dashboard/widgets/battery_cell_bar.dart';
import '../models/mission_waypoint.dart';

/// Strip telemetri melayang di bawah header `/map`:
/// 4 kolom (ALT | SPD | BAT | BENIH) dipisah hairline vertikal 1px.
class MapTelemetryStrip extends StatelessWidget {
  const MapTelemetryStrip({
    super.key,
    required this.altText,
    required this.spdText,
    required this.batText,
    required this.seedText,
  });

  final String altText;
  final String spdText;
  final String batText;
  final String seedText;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardSurfaceSolid.withValues(alpha: 0.90),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      child: IntrinsicHeight(
        child: Row(
          children: [
            Expanded(child: _StripMetric(label: 'ALT', value: altText)),
            const VerticalDivider(
              width: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
            Expanded(child: _StripMetric(label: 'SPD', value: spdText)),
            const VerticalDivider(
              width: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
            Expanded(child: _StripMetric(label: 'BAT', value: batText)),
            const VerticalDivider(
              width: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
            Expanded(child: _StripMetric(label: 'BENIH', value: seedText)),
          ],
        ),
      ),
    );
  }
}

class _StripMetric extends StatelessWidget {
  const _StripMetric({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            maxLines: 1,
            style: AppTextStyles.ui(
              color: const Color(0xFF71717A),
              size: 9.5,
              weight: FontWeight.w500,
              letterSpacing: 0.7,
              height: 1.0,
            ),
          ),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              maxLines: 1,
              style: AppTextStyles.ui(
                color: AppColors.textPrimary,
                size: 13,
                weight: FontWeight.w600,
                height: 1.1,
                tabularFigures: true,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Rail kontrol vertikal sisi kanan `/map` (kotak 38×38px `#121212`, border hairline).
class MapControlRail extends StatelessWidget {
  const MapControlRail({
    super.key,
    required this.satelliteMode,
    required this.editMode,
    required this.onToggleLayer,
    required this.onToggleEdit,
    required this.onZoomIn,
    required this.onZoomOut,
    required this.onRecenter,
  });

  final bool satelliteMode;
  final bool editMode;
  final VoidCallback onToggleLayer;
  final VoidCallback onToggleEdit;
  final VoidCallback onZoomIn;
  final VoidCallback onZoomOut;
  final VoidCallback onRecenter;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        _RailButton(
          icon: satelliteMode ? Icons.satellite_alt_rounded : Icons.layers_outlined,
          tooltip: satelliteMode ? 'Mode Monokrom Gelap' : 'Mode Satelit',
          active: satelliteMode,
          onTap: onToggleLayer,
        ),
        const SizedBox(height: 6),
        _RailButton(
          icon: editMode ? Icons.edit_location_alt_rounded : Icons.edit_outlined,
          tooltip: editMode ? 'Matikan Mode Edit Waypoint' : 'Mode Edit Waypoint',
          active: editMode,
          onTap: onToggleEdit,
        ),
        const SizedBox(height: 10),
        _RailButton(
          icon: Icons.add,
          tooltip: 'Perbesar Peta',
          onTap: onZoomIn,
        ),
        const SizedBox(height: 6),
        _RailButton(
          icon: Icons.remove,
          tooltip: 'Perkecil Peta',
          onTap: onZoomOut,
        ),
        const SizedBox(height: 6),
        _RailButton(
          icon: Icons.my_location_rounded,
          tooltip: '1x Fokus UAV \u2022 2x Fit Rute',
          onTap: onRecenter,
        ),
      ],
    );
  }
}

class _RailButton extends StatelessWidget {
  const _RailButton({
    required this.icon,
    required this.tooltip,
    required this.onTap,
    this.active = false,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback onTap;
  final bool active;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: Material(
        color: active
            ? AppColors.focalCardSurface
            : AppColors.cardSurfaceSolid.withValues(alpha: 0.92),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: BorderSide(
            color: active ? AppColors.accentRed : AppColors.controlBorder,
            width: 1,
          ),
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(10),
          child: SizedBox(
            width: 38,
            height: 38,
            child: Icon(
              icon,
              size: 18,
              color: active ? AppColors.accentRed : AppColors.textPrimary,
            ),
          ),
        ),
      ),
    );
  }
}

/// Legenda mini kiri bawah di atas Tactical Command Dock.
class MapTacticalLegend extends StatelessWidget {
  const MapTacticalLegend({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 7),
      decoration: BoxDecoration(
        color: AppColors.cardSurfaceSolid.withValues(alpha: 0.88),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.controlBorder, width: 1),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _LegendItem(
            leading: Text(
              '---',
              style: AppTextStyles.mono(
                color: AppColors.accentRed,
                size: 8.5,
                weight: FontWeight.w700,
                letterSpacing: 0,
                height: 1.0,
              ),
            ),
            label: 'JALUR',
          ),
          const SizedBox(height: 4),
          _LegendItem(
            leading: Container(
              width: 6,
              height: 6,
              margin: const EdgeInsets.symmetric(horizontal: 4),
              decoration: const BoxDecoration(
                color: AppColors.statusSafe,
                shape: BoxShape.circle,
              ),
            ),
            label: 'SELESAI',
          ),
          const SizedBox(height: 4),
          _LegendItem(
            leading: Container(
              width: 6,
              height: 6,
              margin: const EdgeInsets.symmetric(horizontal: 4),
              decoration: const BoxDecoration(
                color: AppColors.accentRed,
                shape: BoxShape.circle,
              ),
            ),
            label: 'TARGET',
          ),
          const SizedBox(height: 4),
          _LegendItem(
            leading: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 3),
              child: Text(
                '\u25B2',
                style: AppTextStyles.mono(
                  color: AppColors.textPrimary,
                  size: 7.5,
                  height: 1.0,
                ),
              ),
            ),
            label: 'UAV',
          ),
        ],
      ),
    );
  }
}

class _LegendItem extends StatelessWidget {
  const _LegendItem({required this.leading, required this.label});

  final Widget leading;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        leading,
        const SizedBox(width: 6),
        Text(
          label,
          style: AppTextStyles.mono(
            color: AppColors.textSecondary,
            size: 8.5,
            height: 1.0,
          ),
        ),
      ],
    );
  }
}

/// Tactical Command Dock menempel bawah pada halaman `/map` (zona jempol).
class MapCommandDock extends StatefulWidget {
  const MapCommandDock({
    super.key,
    required this.routeLabel,
    required this.currentWp,
    required this.totalWp,
    required this.nextWpCode,
    required this.distanceMeters,
    required this.missionRunning,
    required this.dropBusy,
    required this.onOpenWaypoints,
    required this.onToggleMission,
    required this.onDropConfirmed,
    required this.onStop,
  });

  final String routeLabel;
  final int currentWp;
  final int totalWp;
  final String nextWpCode;
  final int distanceMeters;
  final bool missionRunning;
  final bool dropBusy;
  final VoidCallback onOpenWaypoints;
  final VoidCallback onToggleMission;
  final VoidCallback onDropConfirmed;
  final VoidCallback onStop;

  @override
  State<MapCommandDock> createState() => _MapCommandDockState();
}

class _MapCommandDockState extends State<MapCommandDock>
    with SingleTickerProviderStateMixin {
  late final AnimationController _holdController;
  bool _triggered = false;

  @override
  void initState() {
    super.initState();
    _holdController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..addStatusListener((status) {
        if (status == AnimationStatus.completed && !_triggered) {
          _triggered = true;
          widget.onDropConfirmed();
          _holdController.reset();
        }
      });
  }

  @override
  void dispose() {
    _holdController.dispose();
    super.dispose();
  }

  void _startHold() {
    if (widget.dropBusy) return;
    _triggered = false;
    _holdController.forward(from: 0);
  }

  void _cancelHold() {
    if (_holdController.isAnimating) {
      _holdController.reset();
    }
  }

  @override
  Widget build(BuildContext context) {
    final progress = widget.totalWp > 0
        ? (widget.currentWp / widget.totalWp).clamp(0.0, 1.0)
        : 0.0;

    return Container(
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 14),
      decoration: BoxDecoration(
        color: AppColors.cardSurfaceSolid.withValues(alpha: 0.94),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Baris Info Misi
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      '${widget.routeLabel} \u2022 WP ${widget.currentWp}/${widget.totalWp}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.mono(
                        color: const Color(0xFF71717A),
                        size: 10,
                        weight: FontWeight.w500,
                        letterSpacing: 0.7,
                        height: 1.1,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '\u2192 ${widget.nextWpCode} \u2022 ${widget.distanceMeters}m',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.ui(
                        color: AppColors.textPrimary,
                        size: 14,
                        weight: FontWeight.w600,
                        height: 1.1,
                        tabularFigures: true,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Material(
                color: const Color(0xFF181818),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(999),
                  side: const BorderSide(color: AppColors.controlBorder, width: 1),
                ),
                child: InkWell(
                  onTap: widget.onOpenWaypoints,
                  borderRadius: BorderRadius.circular(999),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
                    child: Text(
                      'DAFTAR WP \u25B2',
                      style: AppTextStyles.mono(
                        color: AppColors.textPrimary,
                        size: 9.8,
                        weight: FontWeight.w600,
                        letterSpacing: 0.6,
                        height: 1.0,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Progress Bar solid 3px
          SolidThinBar(
            fraction: progress,
            height: 3,
            activeColor: AppColors.accentRed,
            trackColor: AppColors.trackInactive,
            radius: 2,
          ),
          const SizedBox(height: 12),

          // Baris 3 Tombol Aksi Sejajar (proporsi nyaman jempol 3 : 4 : 3)
          SizedBox(
            height: 48,
            child: Row(
              children: [
                // 1. MULAI / JEDA (flex 3)
                Expanded(
                  flex: 3,
                  child: Material(
                    color: const Color(0xFF1A1A1A),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                      side: const BorderSide(
                        color: AppColors.controlBorder,
                        width: 1,
                      ),
                    ),
                    child: InkWell(
                      onTap: widget.onToggleMission,
                      borderRadius: BorderRadius.circular(12),
                      child: Center(
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 8),
                            child: Text(
                              widget.missionRunning
                                  ? '\u23F8 JEDA'
                                  : '\u25B6 MULAI',
                              maxLines: 1,
                              style: AppTextStyles.ui(
                                color: AppColors.textPrimary,
                                size: 12,
                                weight: FontWeight.w600,
                                letterSpacing: 0.5,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),

                // 2. DROP (TAHAN 1.5s) dengan animasi fill merah di dalam tombol (flex 4)
                Expanded(
                  flex: 4,
                  child: GestureDetector(
                    onTapDown: (_) => _startHold(),
                    onTapUp: (_) => _cancelHold(),
                    onTapCancel: _cancelHold,
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Container(
                        decoration: BoxDecoration(
                          color: AppColors.focalCardSurface,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: AppColors.focalCardBorder,
                            width: 1,
                          ),
                        ),
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            AnimatedBuilder(
                              animation: _holdController,
                              builder: (context, _) {
                                if (_holdController.value <= 0) {
                                  return const SizedBox.shrink();
                                }
                                return FractionallySizedBox(
                                  alignment: Alignment.centerLeft,
                                  widthFactor: _holdController.value.clamp(0.0, 1.0),
                                  child: ColoredBox(
                                    color: AppColors.accentRed.withValues(alpha: 0.55),
                                  ),
                                );
                              },
                            ),
                            Center(
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: Text(
                                      widget.dropBusy
                                          ? 'MENGIRIM...'
                                          : '\u25BC DROP',
                                      maxLines: 1,
                                      style: AppTextStyles.ui(
                                        color: AppColors.textPrimary,
                                        size: 12,
                                        weight: FontWeight.w700,
                                        letterSpacing: 0.5,
                                        height: 1.05,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    'TAHAN 1.5s',
                                    maxLines: 1,
                                    style: AppTextStyles.mono(
                                      color: AppColors.textSecondary,
                                      size: 8.5,
                                      weight: FontWeight.w500,
                                      letterSpacing: 0.5,
                                      height: 1.0,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),

                // 3. STOP (merah flat matte, tanpa neon shadow — flex 3)
                Expanded(
                  flex: 3,
                  child: Material(
                    color: AppColors.accentRed,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: InkWell(
                      onTap: widget.onStop,
                      borderRadius: BorderRadius.circular(12),
                      child: Center(
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 8),
                            child: Text(
                              '\u25A0 STOP',
                              maxLines: 1,
                              style: AppTextStyles.ui(
                                color: Colors.white,
                                size: 12,
                                weight: FontWeight.w700,
                                letterSpacing: 0.5,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Bottom sheet daftar waypoint (`DAFTAR WP ▲`): daftar WP-01..N, toggle drop per titik,
/// tombol `+ TAMBAH`, `UPLOAD`, dan `HAPUS`.
class WaypointListSheet extends StatefulWidget {
  const WaypointListSheet({
    super.key,
    required this.waypoints,
    required this.onToggleDrop,
    required this.onAddWaypoint,
    required this.onDeleteWaypoint,
    required this.onClearWaypoints,
    required this.onUploadWaypoints,
  });

  final List<MissionWaypoint> waypoints;
  final ValueChanged<int> onToggleDrop;
  final VoidCallback onAddWaypoint;
  final ValueChanged<int> onDeleteWaypoint;
  final VoidCallback onClearWaypoints;
  final VoidCallback onUploadWaypoints;

  @override
  State<WaypointListSheet> createState() => _WaypointListSheetState();
}

class _WaypointListSheetState extends State<WaypointListSheet> {
  @override
  Widget build(BuildContext context) {
    return DraggableScrollableSheet(
      initialChildSize: 0.58,
      minChildSize: 0.36,
      maxChildSize: 0.88,
      expand: false,
      builder: (context, scrollController) {
        return Container(
          decoration: const BoxDecoration(
            color: AppColors.cardSurfaceSolid,
            borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
            border: Border(
              top: BorderSide(color: AppColors.controlBorder, width: 1),
              left: BorderSide(color: AppColors.controlBorder, width: 1),
              right: BorderSide(color: AppColors.controlBorder, width: 1),
            ),
          ),
          child: Column(
            children: [
              const SizedBox(height: 10),
              Container(
                width: 36,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.trackInactive,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
                child: Row(
                  children: [
                    Container(
                      width: 7,
                      height: 7,
                      decoration: const BoxDecoration(
                        color: AppColors.accentRed,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'DAFTAR WAYPOINT (${widget.waypoints.length})',
                        style: AppTextStyles.sectionHeader(),
                      ),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(
                        Icons.close_rounded,
                        size: 18,
                        color: AppColors.textSecondary,
                      ),
                      tooltip: 'Tutup',
                    ),
                  ],
                ),
              ),
              const Divider(
                height: 1,
                thickness: 1,
                color: AppColors.hairlineDivider,
              ),
              Expanded(
                child: widget.waypoints.isEmpty
                    ? Center(
                        child: Text(
                          'Belum ada waypoint. Tekan + TAMBAH atau tap peta di mode edit.',
                          textAlign: TextAlign.center,
                          style: AppTextStyles.mono(
                            color: AppColors.textSecondary,
                            size: 11,
                          ),
                        ),
                      )
                    : ListView.separated(
                        controller: scrollController,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 8,
                        ),
                        itemCount: widget.waypoints.length,
                        separatorBuilder: (_, __) => const Divider(
                          height: 1,
                          thickness: 1,
                          color: AppColors.hairlineDivider,
                        ),
                        itemBuilder: (context, index) {
                          final wp = widget.waypoints[index];
                          final statusColor = switch (wp.status) {
                            WaypointStatus.completed => AppColors.statusSafe,
                            WaypointStatus.active => AppColors.accentRed,
                            WaypointStatus.pending => AppColors.textMuted,
                          };
                          final statusText = switch (wp.status) {
                            WaypointStatus.completed => 'SELESAI',
                            WaypointStatus.active => 'TARGET',
                            WaypointStatus.pending => 'MENUNGGU',
                          };
                          return Padding(
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            child: Row(
                              children: [
                                Container(
                                  width: 8,
                                  height: 8,
                                  decoration: BoxDecoration(
                                    color: statusColor,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          Text(
                                            wp.code,
                                            style: AppTextStyles.ui(
                                              color: AppColors.textPrimary,
                                              size: 12.5,
                                              weight: FontWeight.w600,
                                              tabularFigures: true,
                                            ),
                                          ),
                                          const SizedBox(width: 8),
                                          Text(
                                            statusText,
                                            style: AppTextStyles.mono(
                                              color: statusColor,
                                              size: 9,
                                              weight: FontWeight.w600,
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        '${wp.point.latitude.toStringAsFixed(5)}, ${wp.point.longitude.toStringAsFixed(5)} \u2022 ${wp.altM.toStringAsFixed(0)}m',
                                        style: AppTextStyles.mono(
                                          color: const Color(0xFF71717A),
                                          size: 9.8,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                InkWell(
                                  onTap: () {
                                    widget.onToggleDrop(index);
                                    setState(() {});
                                  },
                                  borderRadius: BorderRadius.circular(999),
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 4,
                                    ),
                                    decoration: BoxDecoration(
                                      color: wp.dropEnabled
                                          ? AppColors.focalCardSurface
                                          : const Color(0xFF181818),
                                      borderRadius: BorderRadius.circular(999),
                                      border: Border.all(
                                        color: wp.dropEnabled
                                            ? AppColors.accentRed
                                            : AppColors.trackInactive,
                                        width: 1,
                                      ),
                                    ),
                                    child: Text(
                                      wp.dropEnabled ? 'DROP ON' : 'PASS',
                                      style: AppTextStyles.mono(
                                        color: wp.dropEnabled
                                            ? AppColors.textPrimary
                                            : AppColors.textMuted,
                                        size: 8.8,
                                        weight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 4),
                                IconButton(
                                  onPressed: () {
                                    widget.onDeleteWaypoint(index);
                                    setState(() {});
                                  },
                                  icon: const Icon(
                                    Icons.delete_outline_rounded,
                                    size: 16,
                                    color: AppColors.textMuted,
                                  ),
                                  tooltip: 'Hapus titik',
                                  constraints: const BoxConstraints.tightFor(
                                    width: 30,
                                    height: 30,
                                  ),
                                  padding: EdgeInsets.zero,
                                ),
                              ],
                            ),
                          );
                        },
                      ),
              ),
              const Divider(
                height: 1,
                thickness: 1,
                color: AppColors.hairlineDivider,
              ),
              SafeArea(
                top: false,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                  child: Row(
                    children: [
                      Expanded(
                        child: _SheetActionButton(
                          label: '+ TAMBAH',
                          onTap: () {
                            widget.onAddWaypoint();
                            setState(() {});
                          },
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _SheetActionButton(
                          label: 'UPLOAD',
                          primary: true,
                          onTap: () {
                            widget.onUploadWaypoints();
                            Navigator.of(context).pop();
                          },
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _SheetActionButton(
                          label: 'HAPUS',
                          destructive: true,
                          onTap: () {
                            widget.onClearWaypoints();
                            setState(() {});
                          },
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _SheetActionButton extends StatelessWidget {
  const _SheetActionButton({
    required this.label,
    required this.onTap,
    this.primary = false,
    this.destructive = false,
  });

  final String label;
  final VoidCallback onTap;
  final bool primary;
  final bool destructive;

  @override
  Widget build(BuildContext context) {
    final bg = primary
        ? AppColors.accentRed
        : (destructive ? AppColors.focalCardSurface : const Color(0xFF1A1A1A));
    final border = primary
        ? AppColors.accentRed
        : (destructive ? AppColors.focalCardBorder : AppColors.controlBorder);
    final fg = destructive ? AppColors.accentRed : AppColors.textPrimary;

    return Material(
      color: bg,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10),
        side: BorderSide(color: border, width: 1),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: SizedBox(
          height: 40,
          child: Center(
            child: Text(
              label,
              style: AppTextStyles.mono(
                color: fg,
                size: 10.5,
                weight: FontWeight.w700,
                letterSpacing: 0.6,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
