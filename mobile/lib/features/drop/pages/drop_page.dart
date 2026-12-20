import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart' hide Path;

import '../../../../data/services/telemetry_history.dart';
import '../../dashboard/dashboard_colors.dart';
import '../../dashboard/providers/dashboard_provider.dart';

class DropPage extends StatefulWidget {
  const DropPage({super.key, required this.provider, this.onNavigate, this.onOpenSettings});

  final DashboardProvider provider;
  final ValueChanged<String>? onNavigate;
  final VoidCallback? onOpenSettings;

  @override
  State<DropPage> createState() => _DropPageState();
}

class _DropPageState extends State<DropPage> {
  bool _isSidebarOpen = true;
  bool _holdingDrop = false;
  double _holdProgress = 0;
  bool _dropBusy = false;
  int _tab = 1; // 0 peta, 1 grafik, 2 riwayat
  bool _chamberTransparent = false;


  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.provider,
      builder: (context, _) {
        final p = widget.provider;
        final s = p.status;
        final seed = s.seed;
        final cfg = p.dropConfig;
        final drops = p.drops.reversed.toList();
        final remaining = seed.remaining;
        final loaded = seed.loaded <= 0 ? 100 : seed.loaded;
        final dropped = seed.dropped;
        final armed = s.armed;
        final mode = (s.mode == null || s.mode!.isEmpty) ? 'GUIDED' : s.mode!;
        final distanceM = _distanceMeters(p.samples);
        final validPoints = drops.where((d) => d.lat != null && d.lon != null).length;
        final progress = (remaining / loaded).clamp(0.0, 1.0).toDouble();

        return ColoredBox(
          color: DashboardLightColors.bg,
          child: SafeArea(
            child: Row(
              children: [
                AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  curve: Curves.easeOut,
                  width: _isSidebarOpen ? 72 : 0,
                  clipBehavior: Clip.hardEdge,
                  decoration: const BoxDecoration(),
                  child: OverflowBox(
                    alignment: Alignment.topLeft,
                    minWidth: 0,
                    maxWidth: 72,
                    child: _DropSidebar(
                      active: 'drop',
                      onSelect: (id) {
                        if (id == 'drop') return;
                        widget.onNavigate?.call(id);
                      },
                      onSettings: () => (widget.onOpenSettings ?? widget.onNavigate)?.call('settings'),
                    ),
                  ),
                ),
                Expanded(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(14, 10, 14, 14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _Header(
                          armed: armed,
                          remaining: remaining,
                          loaded: loaded,
                          mode: mode,
                          sidebarOpen: _isSidebarOpen,
                          onToggleSidebar: () => setState(() => _isSidebarOpen = !_isSidebarOpen),
                          onRefill: () => _openRefillSheet(context),
                          onExport: () => _export(context, drops.length, distanceM),
                        ),
                        const SizedBox(height: 12),
                        _HeroCard(
                          remaining: remaining,
                          loaded: loaded,
                          progress: progress,
                          thrust: cfg.thrustPercent,
                          duration: cfg.durationS,
                          weightG: (remaining * 2.5).round(),
                          transparent: _chamberTransparent,
                          onToggleChamber: (v) => setState(() => _chamberTransparent = v),
                        ),
                        const SizedBox(height: 12),
                        _ActionBar(
                          holding: _holdingDrop,
                          progress: _holdProgress,
                          busy: _dropBusy,
                          onHoldStart: _startHold,
                          onHoldEnd: _cancelHold,
                          onStop: _stop,
                        ),
                        const SizedBox(height: 12),
                        _MetricGrid(
                          dropped: dropped,
                          distanceM: distanceM,
                          validPoints: validPoints,
                          armed: armed,
                        ),
                        const SizedBox(height: 12),
                        _BottomTabs(
                          tab: _tab,
                          onTab: (i) => setState(() => _tab = i),
                          provider: p,
                          drops: drops,
                          onOpenMap: () => widget.onNavigate?.call('map'),
                          mode: mode,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  void _export(BuildContext context, int drops, double distanceM) {
    _snack(context, 'Ringkasan: $drops drop \u2022 ${(distanceM).toStringAsFixed(0)} m');
  }

  void _snack(BuildContext context, String msg, {bool warn = false}) { if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg), backgroundColor: warn ? DashboardLightColors.warn : null, duration: const Duration(seconds: 2)));
  }

  void _startHold(LongPressStartDetails _) {
    if (_dropBusy) return;
    setState(() { _holdingDrop = true; _holdProgress = 0; });
    _tickHold();
  }

  void _tickHold() async {
    const steps = 15;
    for (var i = 1; i <= steps; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 100));
      if (!mounted || !_holdingDrop || _dropBusy) return;
      setState(() => _holdProgress = i / steps);
    }
    if (!mounted || !_holdingDrop || _dropBusy) return;
    setState(() { _holdingDrop = false; _holdProgress = 0; _dropBusy = true; });
    final rec = await widget.provider.drop();
    if (!mounted) return;
    setState(() => _dropBusy = false);
    _snack(context, rec != null ? 'Drop berhasil dikirim.' : (widget.provider.error ?? 'Drop gagal.'), warn: rec == null);
  }

  void _cancelHold(LongPressEndDetails _) {
    if (_dropBusy) return;
    setState(() { _holdingDrop = false; _holdProgress = 0; });
  }

  Future<void> _stop() async {
    final res = await widget.provider.emergencyStop();
    if (!mounted) return;
    _snack(context, res.error ?? (res.result?.stopped == true ? 'STOP terkirim.' : 'STOP dikirim.'), warn: res.error != null);
  }

  Future<void> _openRefillSheet(BuildContext context) async {
    final p = widget.provider;
    final seedController = TextEditingController(text: p.status.seed.loaded > 0 ? p.status.seed.loaded.toString() : '100');
    double thrust = p.dropConfig.thrustPercent.clamp(0, 100).toDouble();
    double duration = p.dropConfig.durationS.clamp(0.2, 10).toDouble();
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(builder: (ctx, setSheet) {
          Future<void> load() async {
            final n = int.tryParse(seedController.text.trim());
            if (n == null || n <= 0) {
              _snack(context, 'Jumlah benih tidak valid.', warn: true);
              return;
            }
            final err = await p.loadSeed(n);
            if (!mounted) return;
            if (err != null) { _snack(context, err, warn: true); return; }
            Navigator.of(ctx).pop();
            _snack(context, 'Benih dimuat: $n butir.');
          }
          Future<void> saveCfg() async {
            final err = await p.configureDrop(thrustPercent: thrust, durationS: duration);
            if (!mounted) return;
            if (err != null) { _snack(context, err, warn: true); return; }
            Navigator.of(ctx).pop();
            _snack(context, 'Setelan dropper disimpan.');
          }
          void add(int v) {
            final cur = int.tryParse(seedController.text.trim()) ?? 0;
            setSheet(() => seedController.text = (cur + v).toString());
          }
          return Padding(
            padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom),
            child: Container(
              decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 18),
              child: SingleChildScrollView(
                child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Center(child: Container(width: 36, height: 4, decoration: BoxDecoration(color: const Color(0xFFE2E8F0), borderRadius: BorderRadius.circular(4)))),
                  const SizedBox(height: 12),
                  const Text('Isi Ulang & Setelan Dropper', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: DashboardLightColors.text)),
                  const SizedBox(height: 14),
                  const Text('JUMLAH BENIH', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: DashboardLightColors.textMuted, letterSpacing: 0.8)),
                  const SizedBox(height: 8),
                  TextField(
                    controller: seedController,
                    keyboardType: TextInputType.number,
                    decoration: InputDecoration(
                      hintText: 'Contoh: 100',
                      filled: true,
                      fillColor: DashboardLightColors.cardAlt,
                      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(spacing: 8, runSpacing: 8, children: [
                    for (final v in [50, 100, 250])
                      OutlinedButton(onPressed: () => add(v), style: OutlinedButton.styleFrom(foregroundColor: DashboardLightColors.indigo, side: const BorderSide(color: Color(0xFFD7DDF2)), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10))), child: Text('+$v')),
                  ]),
                  const SizedBox(height: 10),
                  SizedBox(width: double.infinity, height: 44, child: DecoratedBox(
                    decoration: BoxDecoration(gradient: DashboardLightColors.accent, borderRadius: BorderRadius.circular(12)),
                    child: FilledButton(onPressed: load, style: FilledButton.styleFrom(backgroundColor: Colors.transparent, shadowColor: Colors.transparent, foregroundColor: Colors.white, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))), child: const Text('Muat Benih', style: TextStyle(fontWeight: FontWeight.w800))),
                  )),
                  const SizedBox(height: 16),
                  const Divider(height: 1),
                  const SizedBox(height: 14),
                  Row(children: [
                    const Expanded(child: Text('Thrust Dropper', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: DashboardLightColors.text))),
                    Text('${thrust.round()}%', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: DashboardLightColors.indigo)),
                  ]),
                  Slider(value: thrust, min: 0, max: 100, divisions: 20, activeColor: DashboardLightColors.indigo, label: '${thrust.round()}%', onChanged: (v) => setSheet(() => thrust = v)),
                  Row(children: [
                    const Expanded(child: Text('Durasi Buka', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: DashboardLightColors.text))),
                    _StepBtn(icon: Icons.remove, onTap: () => setSheet(() => duration = (duration - 0.1).clamp(0.2, 10.0))),
                    Padding(padding: const EdgeInsets.symmetric(horizontal: 10), child: Text('${duration.toStringAsFixed(1)} s', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: DashboardLightColors.text))),
                    _StepBtn(icon: Icons.add, onTap: () => setSheet(() => duration = (duration + 0.1).clamp(0.2, 10.0))),
                  ]),
                  const SizedBox(height: 14),
                  SizedBox(width: double.infinity, height: 44, child: OutlinedButton(onPressed: saveCfg, style: OutlinedButton.styleFrom(foregroundColor: DashboardLightColors.indigo, side: const BorderSide(color: DashboardLightColors.indigo), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))), child: const Text('Simpan Setelan', style: TextStyle(fontWeight: FontWeight.w800)))),
                ]),
              ),
            ),
          );
        });
      },
    );
    seedController.dispose();
  }
}

double _distanceMeters(List<TelemetrySample> path) {
  final pts = path.where((p) => p.lat != null && p.lon != null).toList();
  if (pts.length < 2) return 177;
  const calc = Distance();
  double m = 0;
  for (var i = 1; i < pts.length; i++) {
    m += calc(LatLng(pts[i - 1].lat!, pts[i - 1].lon!), LatLng(pts[i].lat!, pts[i].lon!));
  }
  return m < 1 ? 177 : m;
}
class _Header extends StatelessWidget {
  const _Header({required this.armed, required this.remaining, required this.loaded, required this.mode, required this.sidebarOpen, required this.onToggleSidebar, required this.onRefill, required this.onExport});
  final bool armed; final int remaining; final int loaded; final String mode; final bool sidebarOpen;
  final VoidCallback onToggleSidebar; final VoidCallback onRefill; final VoidCallback onExport;

  @override
  Widget build(BuildContext context) {
    final statusColor = armed ? DashboardLightColors.ok : DashboardLightColors.warn;
    final statusLabel = armed ? 'ARMED' : 'DISARMED';
    final stock = '$remaining/$loaded butir \u2022 ${remaining > 0 ? "TERISI" : "KOSONG"}';
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _CircleBtn(icon: sidebarOpen ? Icons.chevron_left_rounded : Icons.menu_rounded, onTap: onToggleSidebar),
        const SizedBox(width: 10),
        const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Penaburan Benih', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: DashboardLightColors.text, letterSpacing: -0.2)),
          Text('Kontrol Hopper & Rotary Chamber', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
        ])),
        const SizedBox(width: 8),
        _OutlineBtn(icon: Icons.refresh_rounded, label: 'Isi Ulang', onTap: onRefill),
        const SizedBox(width: 8),
        _OutlineBtn(icon: Icons.upload_rounded, label: 'Ekspor', onTap: onExport, compact: true),
      ]),
      const SizedBox(height: 8),
      Wrap(spacing: 6, runSpacing: 6, children: [
        _Pill(icon: Icons.circle, iconSize: 8, iconColor: statusColor, label: '\u2022 $statusLabel'),
        _Pill(icon: Icons.inventory_2_outlined, iconColor: DashboardLightColors.indigo, label: stock),
        _Pill(icon: Icons.near_me_outlined, iconColor: DashboardLightColors.sky, label: mode),
      ]),
    ]);
  }
}

class _CircleBtn extends StatelessWidget {
  const _CircleBtn({required this.icon, required this.onTap});
  final IconData icon; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      shape: const CircleBorder(side: BorderSide(color: Color(0xFFE2E8F0))),
      child: InkWell(customBorder: const CircleBorder(), onTap: onTap, child: SizedBox(width: 36, height: 36, child: Icon(icon, size: 18, color: DashboardLightColors.text))),
    );
  }
}

class _OutlineBtn extends StatelessWidget {
  const _OutlineBtn({required this.icon, required this.label, required this.onTap, this.compact = false});
  final IconData icon; final String label; final VoidCallback onTap; final bool compact;
  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: compact ? 10 : 12, vertical: 8),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(10), border: Border.all(color: const Color(0xFFE2E8F0))),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 15, color: DashboardLightColors.text),
          const SizedBox(width: 6),
          Text(label, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
        ]),
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.icon, required this.label, this.iconColor, this.iconSize = 13});
  final IconData icon; final String label; final Color? iconColor; final double iconSize;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(999), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: iconSize, color: iconColor ?? DashboardLightColors.textMuted),
        const SizedBox(width: 6),
        Text(label, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
      ]),
    );
  }
}
class _HeroCard extends StatelessWidget {
  const _HeroCard({required this.remaining, required this.loaded, required this.progress, required this.thrust, required this.duration, required this.weightG, required this.transparent, required this.onToggleChamber});
  final int remaining; final int loaded; final double progress; final double thrust; final double duration; final int weightG; final bool transparent; final ValueChanged<bool> onToggleChamber;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE2E8F0))),
      padding: const EdgeInsets.all(14),
      child: LayoutBuilder(builder: (context, c) {
        final narrow = c.maxWidth < 620;
        final gauge = Column(mainAxisSize: MainAxisSize.min, children: [
          SizedBox(
            width: 170, height: 170,
            child: CustomPaint(
              painter: _GaugePainter(progress: progress),
              child: Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
                Text('$remaining', style: const TextStyle(fontSize: 40, fontWeight: FontWeight.w900, color: DashboardLightColors.text, height: 1)),
                const SizedBox(height: 4),
                Text('of $loaded benih', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: DashboardLightColors.textMuted)),
              ])),
            ),
          ),
          const SizedBox(height: 10),
          Wrap(alignment: WrapAlignment.center, spacing: 8, runSpacing: 8, children: [
            _MiniChip(label: 'Thrust: ${thrust.round()}%'),
            _MiniChip(label: 'Buka: ${duration.toStringAsFixed(1)}s'),
            _MiniChip(label: 'Bobot: ${weightG}g'),
          ]),
        ]);

        final chamber = Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.center, children: [
          Container(
            height: 170,
            width: double.infinity,
            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFE8EEF6))),
            clipBehavior: Clip.antiAlias,
            child: CustomPaint(painter: _ChamberPainter(transparent: transparent), child: const SizedBox.expand()),
          ),
          const SizedBox(height: 10),
          _SegmentedToggle(transparent: transparent, onChanged: onToggleChamber),
          const SizedBox(height: 6),
          const Text('Mekanisme Rotary Chamber', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.textMuted)),
        ]);

        if (narrow) {
          return Column(children: [gauge, const SizedBox(height: 14), chamber]);
        }
        return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(child: gauge),
          const SizedBox(width: 14),
          Expanded(child: chamber),
        ]);
      }),
    );
  }
}

class _MiniChip extends StatelessWidget {
  const _MiniChip({required this.label});
  final String label;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(color: const Color(0xFFF6FAFE), borderRadius: BorderRadius.circular(999), border: Border.all(color: const Color(0xFFDCE8F6))),
      child: Text(label, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
    );
  }
}

class _SegmentedToggle extends StatelessWidget {
  const _SegmentedToggle({required this.transparent, required this.onChanged});
  final bool transparent; final ValueChanged<bool> onChanged;
  @override
  Widget build(BuildContext context) {
    Widget item(String label, bool active, VoidCallback onTap) => Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 7),
          alignment: Alignment.center,
          decoration: BoxDecoration(color: active ? Colors.white : Colors.transparent, borderRadius: BorderRadius.circular(8), boxShadow: active ? [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 4)] : null),
          child: Text(label, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: active ? DashboardLightColors.indigo : DashboardLightColors.textMuted)),
        ),
      ),
    );
    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(color: const Color(0xFFF1F5F9), borderRadius: BorderRadius.circular(10)),
      child: Row(children: [
        item('Transparan', transparent, () => onChanged(true)),
        item('Tertutup', !transparent, () => onChanged(false)),
      ]),
    );
  }
}

class _GaugePainter extends CustomPainter {
  _GaugePainter({required this.progress});
  final double progress;
  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = math.min(size.width, size.height) / 2 - 10;
    const start = -math.pi * 1.2;
    const sweep = math.pi * 1.4;
    final bg = Paint()..color = const Color(0xFFE8EEF6)..style = PaintingStyle.stroke..strokeWidth = 14..strokeCap = StrokeCap.round;
    canvas.drawArc(Rect.fromCircle(center: center, radius: radius), start, sweep, false, bg);
    final rect = Rect.fromCircle(center: center, radius: radius);
    final fg = Paint()
      ..shader = const SweepGradient(colors: [Color(0xFF0EA5E9), Color(0xFF6366F1)], startAngle: 0, endAngle: math.pi * 2).createShader(rect)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 14
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(rect, start, sweep * progress, false, fg);
    final dotAngle = start + sweep * progress;
    final dot = Offset(center.dx + math.cos(dotAngle) * radius, center.dy + math.sin(dotAngle) * radius);
    canvas.drawCircle(dot, 5, Paint()..color = Colors.white);
    canvas.drawCircle(dot, 5, Paint()..color = const Color(0xFF6366F1)..style = PaintingStyle.stroke..strokeWidth = 2);
  }
  @override
  bool shouldRepaint(covariant _GaugePainter old) => old.progress != progress;
}

class _ChamberPainter extends CustomPainter {
  _ChamberPainter({required this.transparent});
  final bool transparent;
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width; final h = size.height;
    final bodyPaint = Paint()..color = transparent ? const Color(0x334F7DF0) : const Color(0xFFCBD5E1);
    final stroke = Paint()..color = const Color(0xFF64748B)..style = PaintingStyle.stroke..strokeWidth = 1.4;
    final accent = Paint()..color = const Color(0xFF6366F1)..style = PaintingStyle.stroke..strokeWidth = 1.4;
    final fillAccent = Paint()..color = const Color(0x1A6366F1);

    // hopper top
    final hopper = Path()..moveTo(w*0.35,h*0.08)..lineTo(w*0.65,h*0.08)..lineTo(w*0.58,h*0.35)..lineTo(w*0.42,h*0.35)..close();
    canvas.drawPath(hopper, bodyPaint); canvas.drawPath(hopper, stroke);
    // neck
    final neck = Rect.fromLTWH(w*0.45, h*0.35, w*0.10, h*0.10);
    canvas.drawRect(neck, bodyPaint); canvas.drawRect(neck, stroke);
    // chamber body
    final chamber = RRect.fromRectAndRadius(Rect.fromLTWH(w*0.28, h*0.45, w*0.44, h*0.34), const Radius.circular(10));
    canvas.drawRRect(chamber, bodyPaint); canvas.drawRRect(chamber, stroke);
    if (transparent) { canvas.drawRRect(chamber.deflate(6), fillAccent); canvas.drawRRect(chamber.deflate(6), accent); }
    // rotary wheel inside
    final c = Offset(w*0.5, h*0.62);
    canvas.drawCircle(c, w*0.11, Paint()..color = transparent ? const Color(0x226366F1) : const Color(0xFF94A3B8));
    canvas.drawCircle(c, w*0.11, accent);
    for (var i = 0; i < 6; i++) {
      final a = (math.pi*2/6)*i;
      canvas.drawLine(c, Offset(c.dx + math.cos(a)*w*0.11, c.dy + math.sin(a)*w*0.11), accent);
    }
    canvas.drawCircle(c, w*0.025, Paint()..color = const Color(0xFF6366F1));
    // outlet
    final out = Path()..moveTo(w*0.45,h*0.79)..lineTo(w*0.55,h*0.79)..lineTo(w*0.53,h*0.92)..lineTo(w*0.47,h*0.92)..close();
    canvas.drawPath(out, bodyPaint); canvas.drawPath(out, stroke);
    // seed dots
    final dot = Paint()..color = const Color(0xFF10B981);
    for (final off in [Offset(w*0.47,h*0.20), Offset(w*0.53,h*0.18), Offset(w*0.50,h*0.26)]) { canvas.drawCircle(off, 3, dot); }
    // labels
    void label(String t, Offset o) {
      final tp = TextPainter(text: TextSpan(text: t, style: const TextStyle(fontSize: 8, color: Color(0xFF64748B), fontWeight: FontWeight.w600)), textDirection: TextDirection.ltr)..layout();
      tp.paint(canvas, o);
    }
    label('Hopper', Offset(w*0.67, h*0.14));
    label('Rotary', Offset(w*0.67, h*0.58));
    label('Outlet', Offset(w*0.56, h*0.84));
  }
  @override
  bool shouldRepaint(covariant _ChamberPainter old) => old.transparent != transparent;
}
class _StepBtn extends StatelessWidget {
  const _StepBtn({required this.icon, required this.onTap});
  final IconData icon; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFFF8FAFC),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8), side: const BorderSide(color: Color(0xFFE2E8F0))),
      child: InkWell(onTap: onTap, borderRadius: BorderRadius.circular(8), child: SizedBox(width: 30, height: 30, child: Icon(icon, size: 16, color: DashboardLightColors.text))),
    );
  }
}

class _ActionBar extends StatelessWidget {
  const _ActionBar({required this.holding, required this.progress, required this.busy, required this.onHoldStart, required this.onHoldEnd, required this.onStop});
  final bool holding; final double progress; final bool busy;
  final GestureLongPressStartCallback onHoldStart; final GestureLongPressEndCallback onHoldEnd; final VoidCallback onStop;
  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 48,
      child: Row(children: [
        Expanded(
          child: GestureDetector(
            onLongPressStart: onHoldStart,
            onLongPressEnd: onHoldEnd,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: Stack(fit: StackFit.expand, children: [
                Container(decoration: const BoxDecoration(gradient: DashboardLightColors.accent)),
                if (holding || progress > 0)
                  FractionallySizedBox(alignment: Alignment.centerLeft, widthFactor: progress.clamp(0, 1), child: Container(color: Colors.white.withValues(alpha: 0.22))),
                Center(child: Row(mainAxisSize: MainAxisSize.min, children: [
                  Icon(busy ? Icons.hourglass_top_rounded : Icons.touch_app_rounded, color: Colors.white, size: 18),
                  const SizedBox(width: 8),
                  Flexible(child: Text(busy ? 'MENGIRIM DROP...' : 'TAHAN 1.5s UNTUK DROP', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: Colors.white, letterSpacing: 0.3))),
                ])),
              ]),
            ),
          ),
        ),
        const SizedBox(width: 10),
        Material(
          color: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: DashboardLightColors.danger.withValues(alpha: 0.35))),
          child: InkWell(
            onTap: onStop,
            borderRadius: BorderRadius.circular(12),
            child: SizedBox(width: 52, height: 48, child: Icon(Icons.stop_rounded, color: DashboardLightColors.danger, size: 24)),
          ),
        ),
      ]),
    );
  }
}

class _MetricGrid extends StatelessWidget {
  const _MetricGrid({required this.dropped, required this.distanceM, required this.validPoints, required this.armed});
  final int dropped; final double distanceM; final int validPoints; final bool armed;
  @override
  Widget build(BuildContext context) {
    final cards = [
      _MetricData(icon: Icons.grain_rounded, label: 'Dropped', value: '$dropped butir', color: DashboardLightColors.indigo),
      _MetricData(icon: Icons.route_rounded, label: 'Jarak Misi', value: '${distanceM.toStringAsFixed(0)} m', color: DashboardLightColors.sky),
      _MetricData(icon: Icons.place_rounded, label: 'Titik Valid', value: '$validPoints titik', color: DashboardLightColors.ok),
      _MetricData(icon: Icons.power_settings_new_rounded, label: 'Status Dropper', value: armed ? 'ARMED' : 'DISARMED', color: armed ? DashboardLightColors.ok : DashboardLightColors.warn),
    ];
    return LayoutBuilder(builder: (context, c) {
      final narrow = c.maxWidth < 520;
      if (narrow) {
        return GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: cards.length,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2, mainAxisSpacing: 10, crossAxisSpacing: 10, childAspectRatio: 1.55),
          itemBuilder: (context, i) => _MetricCard(data: cards[i]),
        );
      }
      return Row(children: [
        for (var i = 0; i < cards.length; i++) Expanded(child: Padding(padding: EdgeInsets.only(right: i == 3 ? 0 : 10), child: _MetricCard(data: cards[i]))),
      ]);
    });
  }
}

class _MetricData {
  const _MetricData({required this.icon, required this.label, required this.value, required this.color});
  final IconData icon; final String label; final String value; final Color color;
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({required this.data});
  final _MetricData data;
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFE2E8F0))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
        Container(width: 30, height: 30, decoration: BoxDecoration(color: data.color.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(8)), child: Icon(data.icon, size: 16, color: data.color)),
        const SizedBox(height: 10),
        Text(data.label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600, color: DashboardLightColors.textMuted)),
        const SizedBox(height: 4),
        Text(data.value, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: data.label == 'Status Dropper' ? data.color : DashboardLightColors.text)),
      ]),
    );
  }
}
class _BottomTabs extends StatelessWidget {
  const _BottomTabs({required this.tab, required this.onTab, required this.provider, required this.drops, required this.onOpenMap, required this.mode});
  final int tab; final ValueChanged<int> onTab; final DashboardProvider provider; final List drops; final VoidCallback onOpenMap; final String mode;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE2E8F0))),
      padding: const EdgeInsets.all(12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(color: const Color(0xFFF1F5F9), borderRadius: BorderRadius.circular(10)),
          child: Row(children: [
            _SegTab(label: 'Peta Misi', active: tab == 0, onTap: () => onTab(0)),
            _SegTab(label: 'Grafik Sebaran', active: tab == 1, onTap: () => onTab(1)),
            _SegTab(label: 'Riwayat', active: tab == 2, onTap: () => onTab(2)),
          ]),
        ),
        const SizedBox(height: 12),
        IndexedStack(index: tab, children: [
          _MapPreview(provider: provider, onOpen: onOpenMap),
          _SpreadChart(drops: drops),
          _DropHistory(drops: drops),
        ]),
        const SizedBox(height: 10),
        Text('ITENAS Bandung Area \u2022 Mode: $mode', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: DashboardLightColors.textMuted)),
      ]),
    );
  }
}

class _SegTab extends StatelessWidget {
  const _SegTab({required this.label, required this.active, required this.onTap});
  final String label; final bool active; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 9),
          alignment: Alignment.center,
          decoration: BoxDecoration(color: active ? Colors.white : Colors.transparent, borderRadius: BorderRadius.circular(8), boxShadow: active ? [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 4)] : null),
          child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11, fontWeight: active ? FontWeight.w800 : FontWeight.w600, color: active ? DashboardLightColors.indigo : DashboardLightColors.textMuted)),
        ),
      ),
    );
  }
}

class _MapPreview extends StatelessWidget {
  const _MapPreview({required this.provider, required this.onOpen});
  final DashboardProvider provider; final VoidCallback onOpen;
  @override
  Widget build(BuildContext context) {
    final s = provider.status;
    final center = (s.lat != null && s.lon != null) ? LatLng(s.lat!, s.lon!) : const LatLng(-6.89757, 107.63671);
    final markers = provider.drops.where((d) => d.lat != null && d.lon != null).take(30).map((d) => Marker(
      point: LatLng(d.lat!, d.lon!),
      width: 10, height: 10,
      child: Container(decoration: BoxDecoration(color: DashboardLightColors.ok, shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 1.5))),
    )).toList();
    return InkWell(
      onTap: onOpen,
      borderRadius: BorderRadius.circular(12),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: SizedBox(
          height: 180,
          child: Stack(children: [
            IgnorePointer(
              child: FlutterMap(
                options: MapOptions(initialCenter: center, initialZoom: 16, interactionOptions: const InteractionOptions(flags: InteractiveFlag.none)),
                children: [
                  TileLayer(urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', userAgentPackageName: 'com.dronex.command_center'),
                  MarkerLayer(markers: [
                    Marker(point: center, width: 18, height: 18, child: Container(decoration: BoxDecoration(color: DashboardLightColors.indigo, shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 2)))),
                    ...markers,
                  ]),
                ],
              ),
            ),
            Positioned(right: 10, bottom: 10, child: Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6), decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.92), borderRadius: BorderRadius.circular(8), border: Border.all(color: const Color(0xFFE2E8F0))), child: const Text('Buka peta', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.indigo)))),
          ]),
        ),
      ),
    );
  }
}

class _SpreadChart extends StatelessWidget {
  const _SpreadChart({required this.drops});
  final List drops;
  @override
  Widget build(BuildContext context) {
    final values = <double>[];
    for (var i = 0; i < drops.length; i++) {
      values.add((drops.length - i).toDouble());
    }
    final series = values.isEmpty ? [2.0, 4.0, 5.0, 7.0, 9.0, 12.0, 14.0, 16.0, 18.0, 21.0] : values.reversed.take(20).toList();
    return Container(
      height: 180,
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(8, 10, 8, 6),
      decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFEAF0F7))),
      child: CustomPaint(painter: _SpreadPainter(values: series), child: const SizedBox.expand()),
    );
  }
}

class _SpreadPainter extends CustomPainter {
  _SpreadPainter({required this.values});
  final List<double> values;
  @override
  void paint(Canvas canvas, Size size) {
    final maxV = values.reduce(math.max);
    final minV = values.reduce(math.min);
    final span = (maxV - minV).abs() < 0.1 ? 1.0 : (maxV - minV);
    final path = Path();
    for (var i = 0; i < values.length; i++) {
      final x = size.width * i / (values.length - 1);
      final y = size.height - ((values[i] - minV) / span) * (size.height - 18) - 8;
      if (i == 0) { path.moveTo(x, y); } else { path.lineTo(x, y); }
    }
    final fill = Path.from(path)..lineTo(size.width, size.height)..lineTo(0, size.height)..close();
    final rect = Offset.zero & size;
    canvas.drawPath(fill, Paint()..shader = const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x443B82F6), Color(0x003B82F6)]).createShader(rect));
    canvas.drawPath(path, Paint()..shader = const LinearGradient(colors: [DashboardLightColors.sky, DashboardLightColors.indigo]).createShader(rect)..style = PaintingStyle.stroke..strokeWidth = 2.6..strokeCap = StrokeCap.round);
    final grid = Paint()..color = const Color(0xFFE2E8F0)..strokeWidth = 1;
    for (var i = 0; i < 4; i++) {
      final y = size.height * i / 3;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), grid);
    }
  }
  @override
  bool shouldRepaint(covariant _SpreadPainter old) => old.values != values;
}

class _DropHistory extends StatelessWidget {
  const _DropHistory({required this.drops});
  final List drops;
  @override
  Widget build(BuildContext context) {
    if (drops.isEmpty) {
      return const Padding(padding: EdgeInsets.symmetric(vertical: 18), child: Text('Belum ada riwayat drop.', style: TextStyle(color: DashboardLightColors.textMuted)));
    }
    final items = drops.take(30).toList();
    return SizedBox(
      height: 220,
      child: ListView.builder(
        itemCount: items.length,
        itemBuilder: (context, i) {
          final d = items[i];
          final n = drops.length - i;
          final dt = DateTime.fromMillisecondsSinceEpoch(((d.time as num).toDouble() * 1000).round());
          String two(int v) => v.toString().padLeft(2, '0');
          final time = '${two(dt.hour)}:${two(dt.minute)}:${two(dt.second)}';
          final coord = (d.lat == null || d.lon == null) ? '-' : '${(d.lat as double).toStringAsFixed(5)}, ${(d.lon as double).toStringAsFixed(5)}';
          return Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
            decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0xFFF1F5F9)))),
            child: Row(children: [
              SizedBox(width: 52, child: Text('Drop $n', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: DashboardLightColors.text))),
              SizedBox(width: 60, child: Text(time, style: const TextStyle(fontSize: 10.5, color: DashboardLightColors.textMuted, fontWeight: FontWeight.w600))),
              Expanded(child: Text(coord, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 10.5, color: DashboardLightColors.textMuted))),
              const SizedBox(width: 8),
              const Text('1 butir', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: DashboardLightColors.text)),
              const SizedBox(width: 8),
              Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4), decoration: BoxDecoration(color: const Color(0xFFECFDF5), borderRadius: BorderRadius.circular(999)), child: const Text('SUKSES', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w800, color: DashboardLightColors.ok))),
            ]),
          );
        },
      ),
    );
  }
}

class _DropSidebar extends StatelessWidget {
  const _DropSidebar({required this.active, required this.onSelect, required this.onSettings});
  final String active; final ValueChanged<String> onSelect; final VoidCallback onSettings;
  static const _items = <(String, String, IconData)>[
    ('dashboard', 'Overview', Icons.grid_view_rounded),
    ('map', 'Map', Icons.map_outlined),
    ('drop', 'Drop', Icons.filter_alt_outlined),
    ('thruster', 'Thruster', Icons.cyclone_rounded),
    ('battery', 'Battery', Icons.battery_charging_full_rounded),
  ];
  @override
  Widget build(BuildContext context) {
    return Container(
      width: 72,
      decoration: const BoxDecoration(color: Color(0xFFF8FAFC), border: Border(right: BorderSide(color: Color(0xFFE2E8F0)))),
      child: Column(children: [
        const SizedBox(height: 12),
        Container(width: 40, height: 40, decoration: BoxDecoration(gradient: DashboardLightColors.accent, borderRadius: BorderRadius.circular(12)), child: const Icon(Icons.flight_takeoff_rounded, color: Colors.white, size: 20)),
        const SizedBox(height: 18),
        for (final item in _items)
          _SideItem(label: item.$2, icon: item.$3, active: active == item.$1, onTap: () => onSelect(item.$1)),
        const Spacer(),
        _SideItem(label: 'Settings', icon: Icons.settings_outlined, active: false, onTap: onSettings),
        const SizedBox(height: 12),
      ]),
    );
  }
}

class _SideItem extends StatelessWidget {
  const _SideItem({required this.label, required this.icon, required this.active, required this.onTap});
  final String label; final IconData icon; final bool active; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final fg = active ? DashboardLightColors.indigo : const Color(0xFF64748B);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 4),
          decoration: BoxDecoration(color: active ? DashboardLightColors.sky.withValues(alpha: 0.10) : Colors.transparent, borderRadius: BorderRadius.circular(14), border: Border.all(color: active ? DashboardLightColors.indigo.withValues(alpha: 0.25) : Colors.transparent)),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Icon(icon, size: 22, color: fg),
            const SizedBox(height: 4),
            Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 10, fontWeight: active ? FontWeight.w700 : FontWeight.w500, color: fg)),
          ]),
        ),
      ),
    );
  }
}




