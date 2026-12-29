import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:pdf/pdf.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/export/report_exporter.dart';
import '../../../core/theme/app_theme.dart';
import '../../../shared/widgets/ambient_crimson_background.dart';
import '../../../shared/widgets/dotwave_header.dart';
import '../../dashboard/providers/dashboard_provider.dart';
import '../models/flight_mission_record.dart';
import '../widgets/history_painters.dart';

enum HistoryTab { missions, dropLogs }

enum _HistoryFilter { all, completed, cancelled, test }

/// Halaman `RIWAYAT PENERBANGAN` (`/history`) — Dotwave / Nothing OS (Dark Theme)
/// dengan Segmented Tab `MISI | LOG DROP`, koordinat drop yang bisa disalin,
/// dan sinkronisasi angka Hero terhadap list misi.
class HistoryPage extends StatefulWidget {
  const HistoryPage({
    super.key,
    required this.provider,
    this.onOpenMenu,
    this.initialTab = HistoryTab.missions,
  });

  final DashboardProvider provider;
  final VoidCallback? onOpenMenu;
  final HistoryTab initialTab;

  @override
  State<HistoryPage> createState() => _HistoryPageState();
}

class _HistoryPageState extends State<HistoryPage> {
  late HistoryTab _tab;
  _HistoryFilter _filter = _HistoryFilter.all;
  bool _exporting = false;

  @override
  void initState() {
    super.initState();
    _tab = widget.initialTab;
  }

  @override
  void didUpdateWidget(covariant HistoryPage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialTab != widget.initialTab) {
      _tab = widget.initialTab;
    }
  }

  Future<void> _copyCoord(MissionDropLogEntry entry) async {
    await Clipboard.setData(ClipboardData(text: entry.copyableCoord));
    if (!mounted) return;
    _snack('Koordinat disalin: ${entry.copyableCoord}');
  }

  Future<void> _exportMissionPdf(FlightMissionRecord mission) async {
    setState(() => _exporting = true);
    try {
      await ReportExporter.pdf(
        fileName: 'misi-${mission.id}',
        title: 'Laporan ${mission.fullTitle}',
        subtitle: '${mission.formattedDate} - ${mission.metadataLine}',
        paragraphs: [
          'Jarak tempuh: ${mission.distanceKm.toStringAsFixed(2)} km',
          'Jumlah benih drop: ${mission.dropCount} drop',
          'Durasi terbang: ${mission.formattedDuration}',
          'Ketinggian maksimal: ${mission.maxAltM.toStringAsFixed(1)} m',
        ],
        bars: [
          ReportBar('Jarak (km)', mission.distanceKm, color: PdfColors.red),
          ReportBar('Drop', mission.dropCount.toDouble(), color: PdfColors.green),
        ],
        headers: const ['Waypoint', 'Waktu', 'Latitude', 'Longitude', 'Status'],
        rows: mission.dropLogs.isNotEmpty
            ? mission.dropLogs
                .map((d) => [
                      d.waypointCode,
                      d.clock,
                      d.lat.toStringAsFixed(6),
                      d.lon.toStringAsFixed(6),
                      d.ok ? 'OK' : 'GAGAL',
                    ])
                .toList()
            : List<List<String>>.generate(
                mission.routePoints.length,
                (i) => [
                  'WP-${(i + 1).toString().padLeft(2, '0')}',
                  '-',
                  mission.routePoints[i].latitude.toStringAsFixed(6),
                  mission.routePoints[i].longitude.toStringAsFixed(6),
                  'OK',
                ],
              ),
      );
      if (mounted) _snack('PDF ${mission.missionCode} siap dibagikan.');
    } catch (e) {
      if (mounted) _snack('Gagal mengekspor PDF: $e', warn: true);
    } finally {
      if (mounted) setState(() => _exporting = false);
    }
  }

  Future<void> _exportMissionCsv(FlightMissionRecord mission) async {
    setState(() => _exporting = true);
    try {
      await ReportExporter.csv(
        fileName: 'misi-${mission.id}',
        headers: const ['Waypoint', 'Waktu', 'Latitude', 'Longitude', 'Status'],
        rows: mission.dropLogs.isNotEmpty
            ? mission.dropLogs
                .map((d) => [
                      d.waypointCode,
                      d.clock,
                      d.lat.toStringAsFixed(6),
                      d.lon.toStringAsFixed(6),
                      d.ok ? 'OK' : 'GAGAL',
                    ])
                .toList()
            : List<List<String>>.generate(
                mission.routePoints.length,
                (i) => [
                  'WP-${(i + 1).toString().padLeft(2, '0')}',
                  '-',
                  mission.routePoints[i].latitude.toStringAsFixed(6),
                  mission.routePoints[i].longitude.toStringAsFixed(6),
                  'OK',
                ],
              ),
      );
      if (mounted) _snack('CSV ${mission.missionCode} siap dibagikan.');
    } catch (e) {
      if (mounted) _snack('Gagal mengekspor CSV: $e', warn: true);
    } finally {
      if (mounted) setState(() => _exporting = false);
    }
  }

  void _snack(String msg, {bool warn = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          backgroundColor:
              warn ? AppColors.focalCardSurface : AppColors.cardSurfaceSolid,
          content: Text(
            msg,
            style: AppTextStyles.mono(
              color: warn ? AppColors.accentRed : AppColors.textPrimary,
              size: 11,
            ),
          ),
          duration: const Duration(seconds: 2),
        ),
      );
  }

  void _openMissionDetail(FlightMissionRecord mission) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _MissionDetailSheet(
        mission: mission,
        exporting: _exporting,
        onCopyDrop: _copyCoord,
        onExportPdf: () {
          Navigator.of(ctx).pop();
          _exportMissionPdf(mission);
        },
        onExportCsv: () {
          Navigator.of(ctx).pop();
          _exportMissionCsv(mission);
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.provider,
      builder: (context, _) {
        final p = widget.provider;
        final connected = p.backendOnline || p.status.connected;
        final built = FlightHistoryBuilder.build(
          samples: p.samples,
          drops: p.drops,
        );
        final allRecords = built.records;
        final allDropLogs = built.dropLogs;
        final stats = built.stats;

        final countAll = allRecords.length;
        final countCompleted =
            allRecords.where((r) => r.status == MissionStatus.completed).length;
        final countCancelled =
            allRecords.where((r) => r.status == MissionStatus.cancelled).length;
        final countTest =
            allRecords.where((r) => r.status == MissionStatus.test).length;

        final visibleMissions = switch (_filter) {
          _HistoryFilter.all => allRecords,
          _HistoryFilter.completed => allRecords
              .where((r) => r.status == MissionStatus.completed)
              .toList(),
          _HistoryFilter.cancelled => allRecords
              .where((r) => r.status == MissionStatus.cancelled)
              .toList(),
          _HistoryFilter.test =>
            allRecords.where((r) => r.status == MissionStatus.test).toList(),
        };

        return AmbientCrimsonBackground(
          child: SafeArea(
            bottom: false,
            child: Column(
              children: [
                // A. Sticky Header (seragam dengan Overview, tanpa ikon Settings)
                DotwaveHeader(
                  title: 'RIWAYAT PENERBANGAN',
                  subtitle: 'ASTRA VERSA \u2022 DRN-01 \u2022 ITENAS',
                  ready: connected || !p.loading,
                  onMenu: widget.onOpenMenu,
                ),

                // Scrollable Body
                Expanded(
                  child: ListView(
                    padding: EdgeInsets.fromLTRB(
                      16,
                      14,
                      16,
                      MediaQuery.of(context).padding.bottom + 24,
                    ),
                    children: [
                      // B. Kartu Hero IKHTISAR PENERBANGAN • TOTAL (dinamis dari list misi)
                      _HistorySummaryHeroCard(stats: stats),
                      const SizedBox(height: 12),

                      // Segmented Tab Switcher (MISI | LOG DROP)
                      _HistorySegmentedTabs(
                        activeTab: _tab,
                        missionCount: countAll,
                        dropLogCount: allDropLogs.length,
                        onSelect: (next) => setState(() => _tab = next),
                      ),
                      const SizedBox(height: 14),

                      if (_tab == HistoryTab.missions) ...[
                        // C. Filter Chips Horizontal
                        SingleChildScrollView(
                          scrollDirection: Axis.horizontal,
                          child: Row(
                            children: [
                              _FilterChip(
                                label: 'SEMUA ($countAll)',
                                active: _filter == _HistoryFilter.all,
                                onTap: () => setState(
                                  () => _filter = _HistoryFilter.all,
                                ),
                              ),
                              const SizedBox(width: 8),
                              _FilterChip(
                                label: 'SELESAI ($countCompleted)',
                                active: _filter == _HistoryFilter.completed,
                                onTap: () => setState(
                                  () => _filter = _HistoryFilter.completed,
                                ),
                              ),
                              const SizedBox(width: 8),
                              _FilterChip(
                                label: 'BATAL ($countCancelled)',
                                active: _filter == _HistoryFilter.cancelled,
                                onTap: () => setState(
                                  () => _filter = _HistoryFilter.cancelled,
                                ),
                              ),
                              const SizedBox(width: 8),
                              _FilterChip(
                                label: 'UJI COBA ($countTest)',
                                active: _filter == _HistoryFilter.test,
                                onTap: () => setState(
                                  () => _filter = _HistoryFilter.test,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),

                        // D. Daftar Kartu Misi Penerbangan
                        if (visibleMissions.isEmpty)
                          const _EmptyBox(text: 'Belum ada misi pada filter ini.')
                        else
                          for (var i = 0; i < visibleMissions.length; i++) ...[
                            _MissionCard(
                              mission: visibleMissions[i],
                              onTap: () => _openMissionDetail(visibleMissions[i]),
                            ),
                            if (i < visibleMissions.length - 1)
                              const SizedBox(height: 10),
                          ],
                      ] else ...[
                        // Tab LOG DROP: Daftar lengkap titik drop + koordinat (tap untuk copy)
                        if (allDropLogs.isEmpty)
                          const _EmptyBox(text: 'Belum ada catatan pelepasan benih.')
                        else
                          Container(
                            decoration: BoxDecoration(
                              color: AppColors.cardSurfaceSolid,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: AppColors.cardBorder,
                                width: 1,
                              ),
                            ),
                            clipBehavior: Clip.antiAlias,
                            child: Column(
                              children: [
                                for (var i = 0; i < allDropLogs.length; i++) ...[
                                  _DropCoordTile(
                                    entry: allDropLogs[i],
                                    onTap: () => _copyCoord(allDropLogs[i]),
                                  ),
                                  if (i < allDropLogs.length - 1)
                                    const Divider(
                                      height: 1,
                                      thickness: 1,
                                      color: AppColors.hairlineDivider,
                                    ),
                                ],
                              ],
                            ),
                          ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _EmptyBox extends StatelessWidget {
  const _EmptyBox({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.cardSurface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      child: Text(
        text,
        textAlign: TextAlign.center,
        style: AppTextStyles.mono(color: AppColors.textSecondary, size: 11),
      ),
    );
  }
}

// ============================================================================
// Segmented Tab Switcher (MISI | LOG DROP)
// ============================================================================
class _HistorySegmentedTabs extends StatelessWidget {
  const _HistorySegmentedTabs({
    required this.activeTab,
    required this.missionCount,
    required this.dropLogCount,
    required this.onSelect,
  });

  final HistoryTab activeTab;
  final int missionCount;
  final int dropLogCount;
  final ValueChanged<HistoryTab> onSelect;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: AppColors.cardSurfaceSolid,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      child: Row(
        children: [
          Expanded(
            child: _SegmentButton(
              label: 'MISI ($missionCount)',
              active: activeTab == HistoryTab.missions,
              onTap: () => onSelect(HistoryTab.missions),
            ),
          ),
          const SizedBox(width: 4),
          Expanded(
            child: _SegmentButton(
              label: 'LOG DROP ($dropLogCount)',
              active: activeTab == HistoryTab.dropLogs,
              onTap: () => onSelect(HistoryTab.dropLogs),
            ),
          ),
        ],
      ),
    );
  }
}

class _SegmentButton extends StatelessWidget {
  const _SegmentButton({
    required this.label,
    required this.active,
    required this.onTap,
  });

  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: active ? AppColors.focalCardSurface : Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(9),
        side: BorderSide(
          color: active ? AppColors.accentRed : Colors.transparent,
          width: 1,
        ),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(9),
        child: SizedBox(
          height: 36,
          child: Center(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: AppTextStyles.mono(
                color: active ? AppColors.textPrimary : AppColors.textSecondary,
                size: 10.5,
                weight: active ? FontWeight.w700 : FontWeight.w500,
                letterSpacing: 0.7,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ============================================================================
// Item Log Koordinat Drop (Tab LOG DROP & Detail Misi Sheet)
// ============================================================================
class _DropCoordTile extends StatelessWidget {
  const _DropCoordTile({
    required this.entry,
    required this.onTap,
    this.showMissionCode = true,
  });

  final MissionDropLogEntry entry;
  final VoidCallback onTap;
  final bool showMissionCode;

  @override
  Widget build(BuildContext context) {
    final leftHeader = showMissionCode
        ? '[ #${entry.number} ] ${entry.waypointCode} \u2022 ${entry.missionCode}'
        : '[ #${entry.number} ] ${entry.waypointCode}';

    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    leftHeader,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.mono(
                      color: AppColors.textPrimary,
                      size: 11,
                      weight: FontWeight.w600,
                      letterSpacing: 0.3,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  entry.clock,
                  style: AppTextStyles.mono(
                    color: AppColors.textSecondary,
                    size: 10.5,
                    letterSpacing: 0.3,
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  entry.ok ? 'OK' : 'ERR',
                  style: AppTextStyles.mono(
                    color: entry.ok ? AppColors.statusSafe : AppColors.accentRed,
                    size: 10.5,
                    weight: FontWeight.w700,
                    letterSpacing: 0.5,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 5),
            Row(
              children: [
                Expanded(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Text(
                      entry.formattedCoord,
                      maxLines: 1,
                      style: AppTextStyles.mono(
                        color: AppColors.textSecondary,
                        size: 10.2,
                        letterSpacing: 0.25,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                const Icon(
                  Icons.copy_rounded,
                  size: 13,
                  color: AppColors.textMuted,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ============================================================================
// B. Kartu Hero IKHTISAR PENERBANGAN • TOTAL
// ============================================================================
class _HistorySummaryHeroCard extends StatelessWidget {
  const _HistorySummaryHeroCard({required this.stats});

  final HistoryAggregateStats stats;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
      decoration: BoxDecoration(
        color: AppColors.cardSurface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.cardBorder, width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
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
                  'IKHTISAR PENERBANGAN \u2022 TOTAL',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.mono(
                    color: AppColors.textSecondary,
                    size: 10.5,
                    weight: FontWeight.w600,
                    letterSpacing: 1.3,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          IntrinsicHeight(
            child: Row(
              children: [
                Expanded(
                  child: _HeroStatCol(
                    value: '${stats.totalFlights}',
                    label: 'PENERBANGAN',
                  ),
                ),
                const VerticalDivider(
                  width: 1,
                  thickness: 1,
                  color: AppColors.hairlineDivider,
                ),
                Expanded(
                  child: _HeroStatCol(
                    value: '${stats.totalDistanceKm.toStringAsFixed(2)} km',
                    label: 'TOTAL JARAK',
                  ),
                ),
                const VerticalDivider(
                  width: 1,
                  thickness: 1,
                  color: AppColors.hairlineDivider,
                ),
                Expanded(
                  child: _HeroStatCol(
                    value: '${stats.totalDrops}',
                    label: 'BENIH DROP',
                  ),
                ),
                const VerticalDivider(
                  width: 1,
                  thickness: 1,
                  color: AppColors.hairlineDivider,
                ),
                Expanded(
                  child: _HeroStatCol(
                    value: '${stats.totalHours.toStringAsFixed(1)} h',
                    label: 'JAM TERBANG',
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          const Divider(
            height: 1,
            thickness: 1,
            color: AppColors.hairlineDivider,
          ),
          const SizedBox(height: 12),
          WeeklyActivityChart(counts: stats.weeklyActivity, height: 58),
        ],
      ),
    );
  }
}

class _HeroStatCol extends StatelessWidget {
  const _HeroStatCol({required this.value, required this.label});

  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              maxLines: 1,
              style: AppTextStyles.ui(
                color: AppColors.textPrimary,
                size: 16,
                weight: FontWeight.w600,
                height: 1.1,
                tabularFigures: true,
              ),
            ),
          ),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              maxLines: 1,
              style: AppTextStyles.ui(
                color: const Color(0xFF71717A),
                size: 8.5,
                weight: FontWeight.w500,
                letterSpacing: 0.5,
                height: 1.0,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ============================================================================
// C. Filter Chips Horizontal
// ============================================================================
class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.active,
    required this.onTap,
  });

  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: active ? AppColors.focalCardSurface : AppColors.cardSurfaceSolid,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(999),
        side: BorderSide(
          color: active ? AppColors.accentRed : AppColors.trackInactive,
          width: 1,
        ),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
          child: Text(
            label,
            style: AppTextStyles.mono(
              color: active ? AppColors.textPrimary : AppColors.textSecondary,
              size: 10,
              weight: active ? FontWeight.w700 : FontWeight.w500,
              letterSpacing: 0.6,
              height: 1.0,
            ),
          ),
        ),
      ),
    );
  }
}

// ============================================================================
// D. Kartu Misi Penerbangan
// ============================================================================
class _MissionCard extends StatelessWidget {
  const _MissionCard({required this.mission, required this.onTap});

  final FlightMissionRecord mission;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final (statusLabel, statusColor) = switch (mission.status) {
      MissionStatus.completed => ('SELESAI', AppColors.statusSafe),
      MissionStatus.cancelled => ('BATAL', AppColors.accentRed),
      MissionStatus.test => ('UJI COBA', AppColors.statusWarning),
    };

    return Material(
      color: AppColors.cardSurfaceSolid,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: AppColors.cardBorder, width: 1),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      mission.fullTitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.ui(
                        color: AppColors.textPrimary,
                        size: 13.5,
                        weight: FontWeight.w600,
                        letterSpacing: 0.2,
                        height: 1.15,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  _MissionStatusPill(label: statusLabel, color: statusColor),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                mission.formattedDate,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTextStyles.ui(
                  color: const Color(0xFF71717A),
                  size: 11,
                  weight: FontWeight.w500,
                  height: 1.2,
                  tabularFigures: true,
                ),
              ),
              const SizedBox(height: 12),
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Expanded(
                    child: Row(
                      children: [
                        Expanded(
                          child: _MissionMetric(
                            value: '${mission.distanceKm.toStringAsFixed(2)} km',
                            label: 'JARAK',
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _MissionMetric(
                            value: '${mission.dropCount} DROP',
                            label: 'BENIH',
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _MissionMetric(
                            value: mission.formattedDuration,
                            label: 'DURASI',
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  MiniRoutePreview(
                    routePoints: mission.routePoints,
                    dropPoints: mission.dropPoints,
                    size: 64,
                    radius: 10,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const Divider(
                height: 1,
                thickness: 1,
                color: AppColors.hairlineDivider,
              ),
              const SizedBox(height: 9),
              Text(
                mission.metadataLine,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTextStyles.ui(
                  color: const Color(0xFF71717A),
                  size: 11,
                  weight: FontWeight.w500,
                  height: 1.15,
                  tabularFigures: true,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MissionStatusPill extends StatelessWidget {
  const _MissionStatusPill({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
      decoration: BoxDecoration(
        color: const Color(0xFF0E0E0E),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withValues(alpha: 0.35), width: 1),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 5,
            height: 5,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          const SizedBox(width: 5),
          Text(
            label,
            style: AppTextStyles.mono(
              color: color,
              size: 8.8,
              weight: FontWeight.w700,
              letterSpacing: 0.5,
              height: 1.0,
            ),
          ),
        ],
      ),
    );
  }
}

class _MissionMetric extends StatelessWidget {
  const _MissionMetric({required this.value, required this.label});

  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: Text(
            value,
            maxLines: 1,
            style: AppTextStyles.ui(
              color: AppColors.textPrimary,
              size: 13,
              weight: FontWeight.w600,
              height: 1.15,
              tabularFigures: true,
            ),
          ),
        ),
        const SizedBox(height: 3),
        Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: AppTextStyles.ui(
            color: const Color(0xFF71717A),
            size: 9.5,
            weight: FontWeight.w500,
            letterSpacing: 0.6,
            height: 1.0,
          ),
        ),
      ],
    );
  }
}

// ============================================================================
// Bottom Sheet Ringkasan Detail Misi + Daftar Titik Drop & Koordinat + Ekspor
// ============================================================================
class _MissionDetailSheet extends StatelessWidget {
  const _MissionDetailSheet({
    required this.mission,
    required this.exporting,
    required this.onCopyDrop,
    required this.onExportPdf,
    required this.onExportCsv,
  });

  final FlightMissionRecord mission;
  final bool exporting;
  final ValueChanged<MissionDropLogEntry> onCopyDrop;
  final VoidCallback onExportPdf;
  final VoidCallback onExportCsv;

  @override
  Widget build(BuildContext context) {
    final (statusLabel, statusColor) = switch (mission.status) {
      MissionStatus.completed => ('SELESAI', AppColors.statusSafe),
      MissionStatus.cancelled => ('BATAL', AppColors.accentRed),
      MissionStatus.test => ('UJI COBA', AppColors.statusWarning),
    };

    return DraggableScrollableSheet(
      initialChildSize: 0.68,
      minChildSize: 0.45,
      maxChildSize: 0.90,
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
          child: SafeArea(
            top: false,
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
                Expanded(
                  child: ListView(
                    controller: scrollController,
                    padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  mission.fullTitle,
                                  style: AppTextStyles.ui(
                                    color: AppColors.textPrimary,
                                    size: 15,
                                    weight: FontWeight.w700,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  mission.formattedDate,
                                  style: AppTextStyles.ui(
                                    color: const Color(0xFF71717A),
                                    size: 11,
                                    tabularFigures: true,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          _MissionStatusPill(
                            label: statusLabel,
                            color: statusColor,
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          MiniRoutePreview(
                            routePoints: mission.routePoints,
                            dropPoints: mission.dropPoints,
                            size: 112,
                            radius: 12,
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _DetailKV(
                                  label: 'JARAK TEMPUH',
                                  value:
                                      '${mission.distanceKm.toStringAsFixed(2)} km',
                                ),
                                const SizedBox(height: 6),
                                _DetailKV(
                                  label: 'BENIH DROP',
                                  value: '${mission.dropCount} DROP',
                                ),
                                const SizedBox(height: 6),
                                _DetailKV(
                                  label: 'DURASI',
                                  value: mission.formattedDuration,
                                ),
                                const SizedBox(height: 6),
                                _DetailKV(
                                  label: 'ALT MAKS',
                                  value: '${mission.maxAltM.toStringAsFixed(1)} m',
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Text(
                        mission.metadataLine,
                        style: AppTextStyles.ui(
                          color: AppColors.textSecondary,
                          size: 11.5,
                          tabularFigures: true,
                        ),
                      ),
                      const SizedBox(height: 14),
                      const Divider(
                        height: 1,
                        thickness: 1,
                        color: AppColors.hairlineDivider,
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'TITIK DROP & KOORDINAT (${mission.dropLogs.length})',
                        style: AppTextStyles.sectionHeader(),
                      ),
                      const SizedBox(height: 8),
                      if (mission.dropLogs.isEmpty)
                        Text(
                          'Belum ada log koordinat drop untuk misi ini.',
                          style: AppTextStyles.mono(
                            color: AppColors.textSecondary,
                            size: 10.5,
                          ),
                        )
                      else
                        Container(
                          decoration: BoxDecoration(
                            color: const Color(0xFF0C0C0C),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: AppColors.cardBorder,
                              width: 1,
                            ),
                          ),
                          clipBehavior: Clip.antiAlias,
                          child: Column(
                            children: [
                              for (var i = 0;
                                  i < mission.dropLogs.length;
                                  i++) ...[
                                _DropCoordTile(
                                  entry: mission.dropLogs[i],
                                  showMissionCode: false,
                                  onTap: () => onCopyDrop(mission.dropLogs[i]),
                                ),
                                if (i < mission.dropLogs.length - 1)
                                  const Divider(
                                    height: 1,
                                    thickness: 1,
                                    color: AppColors.hairlineDivider,
                                  ),
                              ],
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
                const Divider(
                  height: 1,
                  thickness: 1,
                  color: AppColors.hairlineDivider,
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                  child: Row(
                    children: [
                      Expanded(
                        child: _DetailActionBtn(
                          icon: Icons.picture_as_pdf_outlined,
                          label: 'EKSPOR PDF',
                          onTap: exporting ? null : onExportPdf,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _DetailActionBtn(
                          icon: Icons.table_chart_outlined,
                          label: 'EKSPOR CSV',
                          onTap: exporting ? null : onExportCsv,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _DetailKV extends StatelessWidget {
  const _DetailKV({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: AppTextStyles.mono(
              color: const Color(0xFF71717A),
              size: 9.5,
            ),
          ),
        ),
        Text(
          value,
          style: AppTextStyles.ui(
            color: AppColors.textPrimary,
            size: 12,
            weight: FontWeight.w600,
            tabularFigures: true,
          ),
        ),
      ],
    );
  }
}

class _DetailActionBtn extends StatelessWidget {
  const _DetailActionBtn({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFF1A1A1A),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10),
        side: const BorderSide(color: AppColors.controlBorder, width: 1),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: SizedBox(
          height: 42,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 15, color: AppColors.textPrimary),
              const SizedBox(width: 6),
              Text(
                label,
                style: AppTextStyles.mono(
                  color: AppColors.textPrimary,
                  size: 10.5,
                  weight: FontWeight.w600,
                  letterSpacing: 0.5,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
