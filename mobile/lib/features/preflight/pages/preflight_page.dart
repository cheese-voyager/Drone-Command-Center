import 'dart:ui';

import 'package:flutter/material.dart';

import '../../../data/models/drone_status.dart';
import '../../../data/models/mqtt_info.dart';
import '../../../data/repositories/drone_repository.dart';
import '../../dashboard/providers/dashboard_provider.dart';
import '../../shell/app_shell.dart';
import '../preflight_colors.dart';
import '../widgets/drone_hero.dart';

class PreflightPage extends StatefulWidget {
  const PreflightPage({super.key, required this.themeMode, this.provider});

  final ValueNotifier<ThemeMode> themeMode;
  final DashboardProvider? provider;

  @override
  State<PreflightPage> createState() => _PreflightPageState();
}

class _PreflightPageState extends State<PreflightPage> {
  DroneRepository? _ownedRepository;
  late final Future<_PreflightData> _future;

  DroneRepository get _repository => _ownedRepository ??= DroneRepository();

  @override
  void initState() {
    super.initState();
    _future = _load();
  }

  Future<_PreflightData> _load() async {
    if (widget.provider != null) {
      final p = widget.provider!;
      if (p.loading) {
        await Future<void>.delayed(const Duration(milliseconds: 800));
      }
      return _PreflightData(
        status: p.status,
        mqtt: p.mqtt,
        backendOnline: p.backendOnline,
        error: p.error,
      );
    }
    try {
      final status = await _repository.status().timeout(const Duration(seconds: 4));
      MqttInfo? mqtt;
      try {
        mqtt = await _repository.mqtt().timeout(const Duration(seconds: 3));
      } catch (_) {}
      return _PreflightData(status: status, mqtt: mqtt, backendOnline: true);
    } catch (e) {
      return _PreflightData(status: DroneStatus.empty, mqtt: null, backendOnline: false, error: '$e');
    }
  }

  @override
  void dispose() {
    _ownedRepository?.close();
    super.dispose();
  }

  void _launch() {
    final provider = widget.provider ?? DashboardProvider(repository: _repository);
    _ownedRepository = null; // ownership dipindahkan ke provider/shell
    Navigator.of(context).pushReplacement(
      PageRouteBuilder<void>(
        transitionDuration: const Duration(milliseconds: 420),
        pageBuilder: (context, animation, secondary) =>
            AppShell(themeMode: widget.themeMode, provider: provider),
        transitionsBuilder: (context, animation, secondary, child) {
          final curved = CurvedAnimation(parent: animation, curve: Curves.easeOutCubic);
          return FadeTransition(
            opacity: curved,
            child: SlideTransition(
              position: Tween<Offset>(begin: const Offset(0, 0.04), end: Offset.zero).animate(curved),
              child: child,
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PreflightColors.bg,
      body: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(
            'assets/images/bg-biru.jpeg',
            fit: BoxFit.cover,
            errorBuilder: (context, error, stack) => const SizedBox.shrink(),
          ),
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Color(0x00FFFFFF),
                  Color(0x00FFFFFF),
                  Color(0xA6FFFFFF),
                ],
                stops: [0.0, 0.55, 1.0],
              ),
            ),
          ),
          SafeArea(
            child: FutureBuilder<_PreflightData>(
              future: _future,
              builder: (context, snapshot) {
                final data = snapshot.data;
                final loading = snapshot.connectionState != ConnectionState.done;
                return Padding(
                  padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _TopHeader(data: data, loading: loading),
                      const SizedBox(height: 18),
                      Expanded(
                        child: Center(
                          child: ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 420),
                            child: LayoutBuilder(
                              builder: (context, constraints) {
                                return FittedBox(
                                  fit: BoxFit.scaleDown,
                                  alignment: Alignment.center,
                                  child: SizedBox(
                                    width: constraints.maxWidth,
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        _HeroSection(data: data),
                                        const SizedBox(height: 18),
                                        _MissionTitle(),
                                        const SizedBox(height: 18),
                                        _TelemetryRow(data: data, loading: loading),
                                      ],
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 420),
                          child: _SlideToLaunch(onLaunched: _launch),
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _PreflightData {
  const _PreflightData({
    required this.status,
    required this.mqtt,
    required this.backendOnline,
    this.error,
  });

  final DroneStatus status;
  final MqttInfo? mqtt;
  final bool backendOnline;
  final String? error;
}

class _TopHeader extends StatelessWidget {
  const _TopHeader({required this.data, required this.loading});

  final _PreflightData? data;
  final bool loading;

  @override
  Widget build(BuildContext context) {
    final backendOk = data?.backendOnline ?? false;
    final mqttOk = data?.mqtt?.connected ?? false;
    final gpsLabel = _gpsLabel(data?.status.gpsFix);
    final statusParts = <_StatusPart>[
      _StatusPart('MQTT', mqttOk),
      _StatusPart('Backend', backendOk),
      _StatusPart(gpsLabel, (data?.status.gpsFix ?? 0) >= 2),
    ];

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: const Color(0xFFE2E8F0)),
                boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.04), blurRadius: 6, offset: const Offset(0, 2))],
              ),
              child: const Icon(Icons.close, color: Color(0xFF0F172A), size: 20),
            ),
            const SizedBox(width: 10),
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'DroneX',
                  style: TextStyle(
                    color: Color(0xFF0F172A),
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    height: 1.0,
                    letterSpacing: -0.2,
                  ),
                ),
                SizedBox(height: 2),
                Text(
                  'Command Center',
                  style: TextStyle(
                    color: Color(0xFF64748B),
                    fontSize: 10.5,
                    fontWeight: FontWeight.w500,
                    height: 1.1,
                  ),
                ),
              ],
            ),
          ],
        ),
        const Spacer(),
        Flexible(
          child: Align(
            alignment: Alignment.topRight,
            child: _GlassPill(
              child: loading && data == null
                  ? const SizedBox(
                      width: 14,
                      height: 14,
                      child: CircularProgressIndicator(strokeWidth: 1.6, color: PreflightColors.mint),
                    )
                  : Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        for (var i = 0; i < statusParts.length; i++) ...[
                          _Dot(ok: statusParts[i].ok),
                          Text(
                            statusParts[i].label,
                            style: const TextStyle(
                              color: Color(0xFF0F172A),
                              fontSize: 9.5,
                              fontWeight: FontWeight.w600,
                              letterSpacing: 0.1,
                            ),
                          ),
                          if (i < statusParts.length - 1)
                            Text('â€¢', style: TextStyle(color: Colors.white.withValues(alpha: 0.18), fontSize: 9)),
                        ],
                      ],
                    ),
            ),
          ),
        ),
      ],
    );
  }

  static String _gpsLabel(int? fix) {
    switch (fix) {
      case null:
      case 0:
      case 1:
        return 'No GPS';
      case 2:
        return 'GPS 2D Fix';
      default:
        return 'GPS 3D Fix';
    }
  }
}

class _StatusPart {
  const _StatusPart(this.label, this.ok);
  final String label;
  final bool ok;
}

class _Dot extends StatelessWidget {
  const _Dot({required this.ok});
  final bool ok;

  @override
  Widget build(BuildContext context) {
    final color = ok ? PreflightColors.emerald : PreflightColors.amber;
    return Container(
      width: 6,
      height: 6,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: color,
        boxShadow: [BoxShadow(color: color.withValues(alpha: 0.8), blurRadius: 6)],
      ),
    );
  }
}

class _GlassPill extends StatelessWidget {
  const _GlassPill({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(999),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.82),
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: child,
        ),
      ),
    );
  }
}

class _HeroSection extends StatelessWidget {
  const _HeroSection({required this.data});
  final _PreflightData? data;

  @override
  Widget build(BuildContext context) {
    final armed = data?.status.armed ?? false;
    return SizedBox(
      height: 290,
      child: Stack(
        alignment: Alignment.center,
        children: [
          // glow bawah drone
          Positioned(
            bottom: 16,
            child: Container(
              width: 300,
              height: 76,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(999),
                boxShadow: [
                  BoxShadow(color: PreflightColors.mint.withValues(alpha: 0.18), blurRadius: 60, spreadRadius: 8),
                  BoxShadow(color: PreflightColors.mintSoft.withValues(alpha: 0.12), blurRadius: 30, spreadRadius: 2),
                ],
              ),
            ),
          ),
          const Positioned(top: 8, child: DroneHero(size: 340)),
          Positioned(
            top: 0,
            right: 8,
            child: _ArmedBadge(armed: armed),
          ),
        ],
      ),
    );
  }
}

class _ArmedBadge extends StatelessWidget {
  const _ArmedBadge({required this.armed});
  final bool armed;

  @override
  Widget build(BuildContext context) {
    final color = armed ? const Color(0xFF10B981) : const Color(0xFFEA580C);
    final border = armed ? const Color(0xFFA7F3D0) : const Color(0xFFFED7AA);
    final label = armed ? 'ARMED' : 'DISARMED';
    return ClipRRect(
      borderRadius: BorderRadius.circular(999),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 8, sigmaY: 8),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.95),
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: border),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 6,
                height: 6,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: color,
                  boxShadow: [BoxShadow(color: color.withValues(alpha: 0.7), blurRadius: 6)],
                ),
              ),
              const SizedBox(width: 7),
              Text(
                label,
                style: TextStyle(
                  color: color,
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.8,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MissionTitle extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return const Column(
      children: [
        Text(
          'Drone Command',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: Color(0xFF64748B),
            fontSize: 16,
            fontWeight: FontWeight.w500,
            letterSpacing: 0.1,
          ),
        ),
        SizedBox(height: 6),
        Text(
          'Ready for Launch',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: Color(0xFF0F172A),
            fontSize: 38,
            fontWeight: FontWeight.w700,
            height: 1.05,
            letterSpacing: -0.8,
          ),
        ),
        SizedBox(height: 10),
        Text(
          'Mission: Seeding & Climate Survey (ITENAS)',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: Color(0xFF475569),
            fontSize: 12.5,
            fontWeight: FontWeight.w500,
            letterSpacing: 0.1,
          ),
        ),
      ],
    );
  }
}

class _TelemetryRow extends StatelessWidget {
  const _TelemetryRow({required this.data, required this.loading});
  final _PreflightData? data;
  final bool loading;

  @override
  Widget build(BuildContext context) {
    final s = data?.status;
    final pct = s?.battery.remainingPercent;
    final mins = s?.battery.estimatedMinutesLeft;
    final sats = s?.satellites ?? s?.gps.satellitesVisible;
    final fix = s?.gpsFix;
    final gpsOk = (fix ?? 0) >= 2;
    final mqttOk = data?.mqtt?.connected ?? false;
    final backendOk = data?.backendOnline ?? false;
    final signalStrong = backendOk && mqttOk;

    final batteryValue = pct != null ? '${pct.round()}%' : '--';
    final batterySub = pct != null
        ? '${pct.round()}%${mins != null ? ' / ${mins.round()} min' : ''}'
        : (loading ? 'Memuat...' : 'Tidak ada data');

    final satValue = sats != null ? '$sats Sats' : '--';
    final satSub = _gpsLabel(fix);

    final signalValue = signalStrong ? 'Strong' : (backendOk || mqttOk ? 'Partial' : 'No Link');
    final signalSub = mqttOk ? 'MQTT OK' : (backendOk ? 'Backend OK' : 'Menunggu link');

    return Row(
      children: [
        Expanded(
          child: _TelemetryCard(
            icon: Icons.battery_charging_full_rounded,
            iconColor: const Color(0xFF0EA5E9),
            value: batteryValue,
            sub: batterySub,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _TelemetryCard(
            icon: Icons.satellite_alt_rounded,
            iconColor: const Color(0xFF0EA5E9),
            value: satValue,
            sub: satSub,
            valueColor: gpsOk ? PreflightColors.text : PreflightColors.textMuted,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _TelemetryCard(
            icon: Icons.wifi_rounded,
            iconColor: const Color(0xFF0EA5E9),
            value: signalValue,
            sub: signalSub,
            trailingDot: signalStrong,
          ),
        ),
      ],
    );
  }

  static String _gpsLabel(int? fix) {
    switch (fix) {
      case null:
      case 0:
      case 1:
        return 'No GPS Fix';
      case 2:
        return 'GPS 2D Fix';
      default:
        return 'GPS 3D Fix';
    }
  }
}

class _TelemetryCard extends StatelessWidget {
  const _TelemetryCard({
    required this.icon,
    required this.iconColor,
    required this.value,
    required this.sub,
    this.valueColor,
    this.trailingDot = false,
  });

  final IconData icon;
  final Color iconColor;
  final String value;
  final String sub;
  final Color? valueColor;
  final bool trailingDot;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
        child: Container(
          padding: const EdgeInsets.fromLTRB(12, 12, 10, 12),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.78),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFFE2E8F0)),
            boxShadow: [
              BoxShadow(color: const Color(0xFF64748B).withValues(alpha: 0.10), blurRadius: 18, offset: const Offset(0, 6)),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(icon, size: 16, color: iconColor),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Row(
                      children: [
                        Flexible(
                          child: Text(
                            value,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: valueColor ?? const Color(0xFF0F172A),
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        if (trailingDot) ...[
                          const SizedBox(width: 4),
                          Container(
                            width: 6,
                            height: 6,
                            decoration: const BoxDecoration(shape: BoxShape.circle, color: PreflightColors.emerald),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                sub,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Color(0xFF64748B),
                  fontSize: 10,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SlideToLaunch extends StatefulWidget {
  const _SlideToLaunch({required this.onLaunched});
  final VoidCallback onLaunched;

  @override
  State<_SlideToLaunch> createState() => _SlideToLaunchState();
}

class _SlideToLaunchState extends State<_SlideToLaunch> with SingleTickerProviderStateMixin {
  double _drag = 0; // 0..1
  bool _launched = false;
  late final AnimationController _resetController;
  late Animation<double> _resetAnim;

  static const double _thumbSize = 54;
  static const double _horizontalPad = 6;

  @override
  void initState() {
    super.initState();
    _resetController = AnimationController(vsync: this, duration: const Duration(milliseconds: 220));
    _resetAnim = AlwaysStoppedAnimation(_drag);
    _resetController.addListener(() {
      setState(() => _drag = _resetAnim.value);
    });
  }

  @override
  void dispose() {
    _resetController.dispose();
    super.dispose();
  }

  void _onDragUpdate(DragUpdateDetails details, double maxTravel) {
    if (_launched || maxTravel <= 0) return;
    setState(() {
      _drag = (_drag + details.delta.dx / maxTravel).clamp(0.0, 1.0);
    });
  }

  void _onDragEnd(double maxTravel) {
    if (_launched) return;
    if (_drag >= 0.92) {
      setState(() {
        _drag = 1.0;
        _launched = true;
      });
      widget.onLaunched();
      return;
    }
    _animateBack();
  }

  void _animateBack() {
    _resetAnim = Tween<double>(begin: _drag, end: 0).animate(
      CurvedAnimation(parent: _resetController, curve: Curves.easeOutCubic),
    );
    _resetController
      ..value = 0
      ..forward();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth;
            final maxTravel = width - _horizontalPad * 2 - _thumbSize;
            final left = _horizontalPad + maxTravel * _drag;
            final progressWidth = left + _thumbSize / 2;

            return Container(
              height: 68,
              decoration: BoxDecoration(
                color: const Color(0xFFFFFFFF),
                borderRadius: BorderRadius.circular(999),
                border: Border.all(color: const Color(0xFFE2E8F0)),
                boxShadow: [
                  BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 12, offset: const Offset(0, 4)),
                ],
              ),
              child: Stack(
                children: [
                  Positioned.fill(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(999),
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: Container(
                          width: progressWidth.clamp(0.0, width),
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: [
                                PreflightColors.mint.withValues(alpha: 0.14),
                                PreflightColors.mintSoft.withValues(alpha: 0.06),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  Positioned.fill(
                    child: Row(
                      children: [
                        const SizedBox(width: _thumbSize + 18),
                        const Expanded(
                          child: Text(
                            'Launch Mission',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: Color(0xFF0F172A),
                              fontSize: 17,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.1,
                            ),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.only(right: 18),
                          child: Text(
                            '>>>',
                            style: TextStyle(
                              color: Color(0xFF94A3B8),
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              letterSpacing: 2,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Positioned(
                    left: left,
                    top: (68 - _thumbSize) / 2,
                    child: GestureDetector(
                      onHorizontalDragUpdate: (d) => _onDragUpdate(d, maxTravel),
                      onHorizontalDragEnd: (_) => _onDragEnd(maxTravel),
                      child: Container(
                        width: _thumbSize,
                        height: _thumbSize,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: PreflightColors.accent,
                          boxShadow: [
                            BoxShadow(color: const Color(0xFF6366F1).withValues(alpha: 0.35), blurRadius: 16, spreadRadius: 1),
                          ],
                        ),
                        child: Icon(
                          _launched ? Icons.flight_takeoff_rounded : Icons.rocket_launch_rounded,
                          color: Colors.white,
                          size: 24,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        ),
        const SizedBox(height: 12),
        Text(
          'Slide to launch drone and enter mission control',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: Color(0xFF64748B),
            fontSize: 11.5,
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }
}














