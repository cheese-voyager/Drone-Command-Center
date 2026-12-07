import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/formatters.dart';
import '../../../data/models/drone_status.dart';
import '../../../shared/widgets/hud_panel.dart';
import '../../map/widgets/dcc_map.dart';
import '../providers/dashboard_provider.dart';
import '../widgets/painters.dart';

class DashboardPage extends StatelessWidget {
  const DashboardPage({super.key, required this.provider, this.onOpenMap});

  final DashboardProvider provider;
  final VoidCallback? onOpenMap;

  Future<void> _drop(BuildContext context) async {
    final c = context.dcc;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: c.raised,
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: BorderSide(color: c.border)),
        title: Text('Tebar benih?',
            style: DccText.ui(c.text, size: 17, weight: FontWeight.w700)),
        content: Text(
            'Perintah drop akan dikirim ke backend dan dijalankan oleh servo.',
            style: DccText.ui(c.textSecondary, size: 13)),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Batal')),
          FilledButton(
            style: FilledButton.styleFrom(
                backgroundColor: c.accent, foregroundColor: c.accentInk),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Tebar sekarang'),
          ),
        ],
      ),
    );
    if (ok != true || !context.mounted) return;
    final record = await provider.drop();
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          record == null
              ? provider.error ?? 'Gagal mengirim drop.'
              : 'Drop terkirim · ${record.thrust.round()}% · ${record.duration.toStringAsFixed(1)}s',
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final s = provider.status;
    final seedFraction =
        (s.seed.loaded > 0 ? s.seed.remaining / s.seed.loaded : 0.0)
            .clamp(0.0, 1.0)
            .toDouble();
    final batteryPercent = s.battery.remainingPercent > 0
        ? s.battery.remainingPercent
        : (s.power.remainingPercent ?? 0).toDouble();
    final gpsText = s.gpsFix == null
        ? 'GPS --'
        : 'GPS ${s.gpsFix}D · ${s.satellites ?? '-'}';
    final gpsOk = (s.gps.fixType ?? s.gpsFix ?? 0) >= 3;
    final hasWarning =
        !provider.backendOnline || !s.connected || s.health.hasAlerts;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 140),
      children: [
        if (hasWarning) ...[
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              if (!provider.backendOnline)
                const StatusPill('Backend offline', tone: PillTone.danger),
              if (!s.connected)
                const StatusPill('Pixhawk terputus', tone: PillTone.danger),
              if (s.health.hasAlerts)
                const StatusPill('Cek kesehatan', tone: PillTone.warn),
            ],
          ),
          const SizedBox(height: 10),
        ],
        _FlightHero(
          status: s,
          batteryPercent: batteryPercent,
          coordinate: formatCoordinate(s.lat, s.lon),
          gpsText: gpsText,
          gpsOk: gpsOk,
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
                child: _Kpi(
                    icon: Icons.terrain,
                    label: 'Ketinggian',
                    value: _value(s.nav.altRelM ?? s.alt),
                    unit: 'm')),
            const SizedBox(width: 10),
            Expanded(
                child: _Kpi(
                    icon: Icons.speed,
                    label: 'Kecepatan',
                    value: _value(s.nav.groundspeedMps ?? s.speed),
                    unit: 'm/s')),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
                child: _Kpi(
                    icon: Icons.explore_outlined,
                    label: 'Heading',
                    value: _angle(s.nav.headingDeg ?? s.yaw),
                    unit: '°')),
            const SizedBox(width: 10),
            Expanded(
                child: _Kpi(
                    icon: Icons.spa_outlined,
                    label: 'Benih',
                    value: '${s.seed.remaining}',
                    unit: '/ ${s.seed.loaded}')),
          ],
        ),
        const SizedBox(height: 10),
        HudPanel(
          padding: EdgeInsets.zero,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SizedBox(
                height: 146,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    DccMap(
                      status: s,
                      drops: provider.drops,
                      path: provider.samples,
                      showControls: false,
                      showLegend: false,
                      showStatus: false,
                      interactive: false,
                      height: 146,
                    ),
                    Positioned(
                      left: 10,
                      top: 10,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: withA(c.panel, 0.9),
                          border: Border.all(color: c.border),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(formatCoordinate(s.lat, s.lon),
                            style: DccText.mono(c.text, size: 10)),
                      ),
                    ),
                    if (onOpenMap != null)
                      Positioned(
                        right: 8,
                        top: 8,
                        child: Semantics(
                          button: true,
                          label: 'Buka peta',
                          child: Material(
                            color: withA(c.panel, 0.9),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(999),
                              side: BorderSide(color: c.border),
                            ),
                            clipBehavior: Clip.antiAlias,
                            child: InkWell(
                              onTap: onOpenMap,
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 9, vertical: 4),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(Icons.open_in_full,
                                        size: 11, color: c.textSecondary),
                                    const SizedBox(width: 4),
                                    Text('Peta',
                                        style: DccText.label(c.textSecondary,
                                            size: 9)),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              _SeedStrip(
                status: s,
                seedFraction: seedFraction,
                busy: provider.busy,
                onDrop: () => _drop(context),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        _DiagnosticsPanel(status: s),
        const SizedBox(height: 10),
        _AttitudeCard(status: s),
      ],
    );
  }
}

String _value(double? value) => value == null ? '--' : value.toStringAsFixed(1);

String _angle(double? value) =>
    value == null ? '--' : value.round().toString().padLeft(3, '0');

String _angleLabel(double? value) => value == null ? '--' : '${_angle(value)}°';

class _FlightHero extends StatelessWidget {
  const _FlightHero({
    required this.status,
    required this.batteryPercent,
    required this.coordinate,
    required this.gpsText,
    required this.gpsOk,
  });

  final DroneStatus status;
  final double batteryPercent;
  final String coordinate;
  final String gpsText;
  final bool gpsOk;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final percent = batteryPercent.clamp(0.0, 100.0).toDouble();
    final tone = percent < 25 ? c.danger : (percent < 50 ? c.warn : c.accent);
    final minutes = status.battery.estimatedMinutesLeft;
    final voltage = status.voltage;
    final current = status.current;
    return HudPanel(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          Row(
            children: [
              SizedBox(
                width: 78,
                height: 78,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    CustomPaint(
                        size: const Size.square(78),
                        painter: GaugePainter(
                            fraction: percent / 100,
                            track: c.border,
                            value: tone,
                            stroke: 8)),
                    Text('${percent.round()}%',
                        style: DccText.mono(c.text,
                            size: 16, weight: FontWeight.w700)),
                  ],
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            status.mode ?? 'Mode --',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: DccText.ui(c.text,
                                size: 18, weight: FontWeight.w700),
                          ),
                        ),
                        const SizedBox(width: 8),
                        StatusPill(
                          status.armed ? 'ARMED' : 'DISARMED',
                          tone: status.armed ? PillTone.danger : PillTone.info,
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(coordinate,
                        style: DccText.mono(c.textSecondary, size: 10)),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Container(
                          width: 5,
                          height: 5,
                          decoration: BoxDecoration(
                            color: gpsOk ? c.ok : c.warn,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 5),
                        Flexible(
                          child: Text(gpsText,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: DccText.ui(c.textMuted, size: 10)),
                        ),
                        if (status.battery.low) ...[
                          const SizedBox(width: 8),
                          Text('Baterai rendah',
                              style: DccText.ui(c.danger,
                                  size: 10, weight: FontWeight.w600)),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                  child: _HeroMetric(
                      label: 'Tegangan',
                      value: voltage == null
                          ? '--'
                          : '${voltage.toStringAsFixed(1)} V')),
              Expanded(
                  child: _HeroMetric(
                      label: 'Arus',
                      value: current == null
                          ? '--'
                          : '${current.toStringAsFixed(1)} A')),
              Expanded(
                  child: _HeroMetric(
                      label: 'Sisa',
                      value:
                          minutes == null ? '--' : '${minutes.round()} mnt')),
            ],
          ),
        ],
      ),
    );
  }
}

class _HeroMetric extends StatelessWidget {
  const _HeroMetric({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label,
            style: DccText.ui(c.textMuted, size: 10, weight: FontWeight.w500)),
        const SizedBox(height: 3),
        Text(value,
            style: DccText.mono(c.text, size: 14, weight: FontWeight.w700)),
      ],
    );
  }
}

class _Kpi extends StatelessWidget {
  const _Kpi(
      {required this.icon,
      required this.label,
      required this.value,
      required this.unit});

  final IconData icon;
  final String label;
  final String value;
  final String unit;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final hasValue = value != '--';
    return Semantics(
      label: hasValue ? '$label $value $unit' : '$label belum ada data',
      child: ExcludeSemantics(
        child: Container(
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 10),
          decoration: BoxDecoration(
            color: c.panel,
            border: Border.all(color: c.border),
            borderRadius: BorderRadius.circular(14),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(icon, size: 13, color: c.textMuted),
                  const SizedBox(width: 6),
                  Text(label,
                      style: DccText.ui(c.textSecondary,
                          size: 10, weight: FontWeight.w600)),
                ],
              ),
              const SizedBox(height: 8),
              SizedBox(
                height: 30,
                child: hasValue
                    ? Row(
                        crossAxisAlignment: CrossAxisAlignment.baseline,
                        textBaseline: TextBaseline.alphabetic,
                        children: [
                          Text(value,
                              style: DccText.mono(c.text,
                                  size: 24, weight: FontWeight.w600)),
                          const SizedBox(width: 4),
                          Text(unit,
                              style: DccText.mono(c.textSecondary, size: 11)),
                        ],
                      )
                    : Align(
                        alignment: Alignment.centerLeft,
                        child: Text('Belum ada data',
                            style: DccText.ui(c.textMuted, size: 10)),
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SeedStrip extends StatelessWidget {
  const _SeedStrip({
    required this.status,
    required this.seedFraction,
    required this.busy,
    required this.onDrop,
  });

  final DroneStatus status;
  final double seedFraction;
  final bool busy;
  final VoidCallback onDrop;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final empty = status.seed.remaining <= 0;
    final enabled = !busy && !empty;
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 4, 8, 6),
      decoration: BoxDecoration(
        color: withA(c.inset, 0.55),
        border: Border(top: BorderSide(color: c.border)),
      ),
      child: Row(
        children: [
          Icon(Icons.spa_outlined, size: 14, color: c.textSecondary),
          const SizedBox(width: 6),
          Text('${status.seed.remaining}',
              style: DccText.mono(c.accent, size: 15, weight: FontWeight.w700)),
          Text('/${status.seed.loaded}',
              style: DccText.mono(c.textSecondary, size: 10)),
          const SizedBox(width: 10),
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: LinearProgressIndicator(
                value: seedFraction,
                minHeight: 5,
                backgroundColor: c.inset,
                color: empty ? c.warn : c.accent,
              ),
            ),
          ),
          const SizedBox(width: 10),
          Text('${status.seed.dropped} ditebar',
              style: DccText.mono(c.textMuted, size: 9)),
          const SizedBox(width: 8),
          SizedBox(
            height: 30,
            child: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: c.accent,
                foregroundColor: c.accentInk,
                disabledBackgroundColor: c.inset,
                disabledForegroundColor: c.textMuted,
                padding: const EdgeInsets.symmetric(horizontal: 9),
                minimumSize: const Size(0, 30),
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(9)),
              ),
              onPressed: enabled ? onDrop : null,
              icon: const Icon(Icons.water_drop_outlined, size: 13),
              label: Text(
                'Tebar',
                style: DccText.ui(enabled ? c.accentInk : c.textMuted,
                    size: 10, weight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AttitudeCard extends StatelessWidget {
  const _AttitudeCard({required this.status});

  final DroneStatus status;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    String sign(double? v) => v == null
        ? '--'
        : '${v >= 0 ? '+' : '−'}${v.abs().toStringAsFixed(1)}°';
    return HudPanel(
      title: 'Sikap & posisi',
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              SizedBox(
                width: 72,
                height: 72,
                child: CustomPaint(
                    painter: HorizonPainter(
                        pitch: status.pitch ?? 0,
                        roll: status.roll ?? 0,
                        colors: c)),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(child: _Mini('Pitch', sign(status.pitch))),
                        const SizedBox(width: 10),
                        Expanded(child: _Mini('Roll', sign(status.roll))),
                      ],
                    ),
                    const SizedBox(height: 8),
                    _Mini('Yaw',
                        _angleLabel(status.nav.headingDeg ?? status.yaw)),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(child: _Mini('Latitude', formatLatitude(status.lat))),
              const SizedBox(width: 12),
              Expanded(child: _Mini('Longitude', formatLongitude(status.lon))),
            ],
          ),
        ],
      ),
    );
  }
}

class _DiagnosticsPanel extends StatelessWidget {
  const _DiagnosticsPanel({required this.status});

  final DroneStatus status;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    final ekf = status.health.ekfOk;
    final vib = status.health.vibrationZ;
    final rssi = status.link.rssi;
    final prearm = status.health.prearmOk;
    final txbuf = status.link.txbufPercent;
    final latest = status.messages.isEmpty ? null : status.messages.last;
    final apPercent = status.power.remainingPercent;
    final apEnergy = status.power.energyConsumedWh;
    final hasApPercent = apPercent != null && apPercent >= 0;
    final hasAp = hasApPercent || apEnergy != null;
    final hasMetrics = ekf != null || rssi != null || vib != null;
    final showPrearm = prearm == false;
    final showTx = txbuf != null && txbuf > 80;
    final hasIssue = (status.health.hasAlerts && latest != null) ||
        status.health.failsafe.isNotEmpty ||
        ekf == false ||
        (vib != null && vib > 2) ||
        (rssi != null && rssi < 30) ||
        showPrearm ||
        showTx;
    final showLatest = hasIssue && latest != null;
    final apText = [
      if (hasApPercent) '${apPercent.round()}%',
      if (apEnergy != null) '${apEnergy.toStringAsFixed(1)} Wh',
    ].join(' / ');

    if (!hasMetrics && !hasIssue && !hasAp) {
      return const SizedBox.shrink();
    }

    return HudPanel(
      title: 'Kesehatan & tautan',
      meta: status.power.source,
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (hasMetrics)
            Row(
              children: [
                if (ekf != null)
                  Expanded(
                    child: _DiagnosticMetric(
                      label: 'EKF',
                      value: ekf ? 'OK' : 'WARN',
                      color: ekf ? c.ok : c.warn,
                    ),
                  ),
                if (rssi != null) ...[
                  if (ekf != null) const SizedBox(width: 10),
                  Expanded(
                    child: _DiagnosticMetric(
                      label: 'RSSI',
                      value: '$rssi',
                      color: rssi < 30 ? c.warn : c.ok,
                    ),
                  ),
                ],
                if (vib != null) ...[
                  if (ekf != null || rssi != null) const SizedBox(width: 10),
                  Expanded(
                    child: _DiagnosticMetric(
                      label: 'VIB Z',
                      value: vib.toStringAsFixed(2),
                      color: vib > 2 ? c.warn : c.ok,
                    ),
                  ),
                ],
              ],
            ),
          if (hasMetrics && (showPrearm || showTx)) const SizedBox(height: 10),
          if (showPrearm || showTx)
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                if (showPrearm)
                  const StatusPill('Prearm gagal', tone: PillTone.warn),
                if (showTx)
                  StatusPill('TX ${txbuf.round()}%', tone: PillTone.warn),
              ],
            ),
          if (status.health.failsafe.isNotEmpty) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              decoration: BoxDecoration(
                color: withA(c.danger, 0.1),
                border: Border.all(color: withA(c.danger, 0.45)),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(status.health.failsafe.join(' A� '),
                  style: DccText.mono(c.danger, size: 10)),
            ),
          ],
          if (showLatest) ...[
            const SizedBox(height: 10),
            _Mini('Pesan terakhir', latest.text),
          ],
          if (hasAp) ...[
            const SizedBox(height: 10),
            _Mini('Baterai AP', apText),
          ],
        ],
      ),
    );
  }
}

class _DiagnosticMetric extends StatelessWidget {
  const _DiagnosticMetric(
      {required this.label, required this.value, required this.color});

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: c.inset,
        border: Border.all(color: c.border),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label,
              style: DccText.ui(c.textMuted, size: 9, weight: FontWeight.w600)),
          const SizedBox(height: 4),
          Text(value,
              style: DccText.mono(color, size: 14, weight: FontWeight.w700)),
        ],
      ),
    );
  }
}

class _Mini extends StatelessWidget {
  const _Mini(this.label, this.value);

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final c = context.dcc;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label,
            style: DccText.ui(c.textMuted, size: 9, weight: FontWeight.w500)),
        const SizedBox(height: 2),
        Text(value, style: DccText.mono(c.text, size: 12)),
      ],
    );
  }
}
