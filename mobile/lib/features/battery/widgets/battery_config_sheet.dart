import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../data/models/battery_info.dart';

/// Catatan lokal riwayat reset siklus baterai.
class BatteryCycleRecord {
  const BatteryCycleRecord({
    required this.timestamp,
    required this.cells,
    required this.capacityMah,
    required this.minSafePercent,
    required this.usedMahBeforeReset,
  });

  final DateTime timestamp;
  final int cells;
  final int capacityMah;
  final int minSafePercent;
  final int usedMahBeforeReset;

  String get formattedDate {
    String two(int v) => v.toString().padLeft(2, '0');
    const months = [
      'JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN',
      'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES',
    ];
    final m = months[(timestamp.month - 1).clamp(0, 11)];
    return '${two(timestamp.day)} $m ${timestamp.year} \u2022 ${two(timestamp.hour)}:${two(timestamp.minute)}';
  }
}

/// Fixed Bottom Bar (`#1A0A0D`, border `#4A181D`, radius `18px`, margin `12px`)
/// menampilkan ringkasan pack aktif & tombol `KONFIGURASI & SIKLUS ▲`.
class BatteryBottomBar extends StatelessWidget {
  const BatteryBottomBar({
    super.key,
    required this.cellCount,
    required this.capacityMah,
    required this.minSafePercent,
    required this.onOpenConfig,
  });

  final int cellCount;
  final int capacityMah;
  final int minSafePercent;
  final VoidCallback onOpenConfig;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 4, 12, 12),
        child: Container(
          padding: const EdgeInsets.fromLTRB(14, 7, 10, 11),
          decoration: BoxDecoration(
            color: AppColors.focalCardSurface,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: AppColors.focalCardBorder, width: 1),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 28,
                height: 2.5,
                decoration: BoxDecoration(
                  color: AppColors.focalCardBorder,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'PACK AKTIF: ${cellCount}S \u2022 $capacityMah mAh \u2022 BATAS $minSafePercent%',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.ui(
                        color: const Color(0xFFD4D4D8),
                        size: 10.5,
                        weight: FontWeight.w500,
                        tabularFigures: true,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Material(
                    color: AppColors.cardSurfaceSolid,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(9),
                      side: const BorderSide(
                        color: AppColors.controlBorder,
                        width: 1,
                      ),
                    ),
                    child: InkWell(
                      onTap: onOpenConfig,
                      borderRadius: BorderRadius.circular(9),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 7,
                        ),
                        child: Text(
                          'KONFIGURASI & SIKLUS \u25B2',
                          maxLines: 1,
                          style: AppTextStyles.mono(
                            color: AppColors.textPrimary,
                            size: 9.0,
                            weight: FontWeight.w600,
                            letterSpacing: 0.5,
                            height: 1.0,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Modal Bottom Sheet `KONFIGURASI & SIKLUS` dengan segmented tab
/// `KONFIGURASI PACK` | `RIWAYAT SIKLUS (LOKAL)`.
class BatteryConfigSheet extends StatefulWidget {
  const BatteryConfigSheet({
    super.key,
    required this.initialCapacityMah,
    required this.initialCells,
    required this.initialMinSafePercent,
    required this.cycles,
    required this.onSaveProfile,
  });

  final int initialCapacityMah;
  final int initialCells;
  final int initialMinSafePercent;
  final List<BatteryCycleRecord> cycles;
  final Future<String?> Function(BatterySetup setup) onSaveProfile;

  @override
  State<BatteryConfigSheet> createState() => _BatteryConfigSheetState();
}

class _BatteryConfigSheetState extends State<BatteryConfigSheet> {
  late final TextEditingController _capController;
  late int _cells;
  late int _minSafe;
  int _tab = 0; // 0 = KONFIGURASI PACK, 1 = RIWAYAT SIKLUS (LOKAL)
  bool _saving = false;
  String? _inlineError;

  @override
  void initState() {
    super.initState();
    _capController = TextEditingController(
      text: widget.initialCapacityMah.toString(),
    );
    _cells = widget.initialCells.clamp(3, 6);
    _minSafe = widget.initialMinSafePercent.clamp(10, 50);
  }

  @override
  void dispose() {
    _capController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final cap = int.tryParse(_capController.text.trim());
    if (cap == null || cap < 500 || cap > 50000) {
      setState(() => _inlineError = 'Kapasitas harus antara 500 - 50000 mAh.');
      return;
    }
    setState(() {
      _saving = true;
      _inlineError = null;
    });
    final err = await widget.onSaveProfile(
      BatterySetup(
        capacityMah: cap,
        cells: _cells,
        minSafePercent: _minSafe,
      ),
    );
    if (!mounted) return;
    setState(() => _saving = false);
    if (err != null) {
      setState(() => _inlineError = err);
      return;
    }
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    return Padding(
      padding: EdgeInsets.only(bottom: bottomInset),
      child: DraggableScrollableSheet(
        initialChildSize: 0.64,
        minChildSize: 0.42,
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
                  padding: const EdgeInsets.fromLTRB(16, 12, 12, 10),
                  child: Row(
                    children: [
                      Container(
                        width: 6,
                        height: 6,
                        decoration: const BoxDecoration(
                          color: AppColors.accentRed,
                          shape: BoxShape.circle,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'KONFIGURASI & SIKLUS',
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

                // Segmented Tab Switcher
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Container(
                    padding: const EdgeInsets.all(3),
                    decoration: BoxDecoration(
                      color: const Color(0xFF0C0C0C),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: AppColors.hairlineDivider,
                        width: 1,
                      ),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: _SheetTabBtn(
                            label: 'KONFIGURASI PACK',
                            active: _tab == 0,
                            onTap: () => setState(() => _tab = 0),
                          ),
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: _SheetTabBtn(
                            label: 'RIWAYAT SIKLUS (LOKAL)',
                            active: _tab == 1,
                            onTap: () => setState(() => _tab = 1),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),

                // Sheet Body
                Expanded(
                  child: ListView(
                    controller: scrollController,
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 20),
                    children: [
                      if (_tab == 0)
                        _buildConfigTab()
                      else
                        _buildCyclesTab(),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildConfigTab() {
    final currentCap = int.tryParse(_capController.text.trim());
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'KAPASITAS BATERAI (mAh)',
          style: AppTextStyles.mono(
            color: const Color(0xFF71717A),
            size: 9.5,
            weight: FontWeight.w600,
            letterSpacing: 0.8,
          ),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: _capController,
          keyboardType: TextInputType.number,
          onChanged: (_) => setState(() => _inlineError = null),
          style: AppTextStyles.ui(
            color: AppColors.textPrimary,
            size: 14,
            weight: FontWeight.w600,
            tabularFigures: true,
          ),
          decoration: InputDecoration(
            hintText: '5200',
            suffixText: 'mAh',
            suffixStyle: AppTextStyles.mono(
              color: AppColors.textSecondary,
              size: 11,
            ),
            filled: true,
            fillColor: const Color(0xFF0B0B0C),
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 12,
              vertical: 12,
            ),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: AppColors.controlBorder),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: AppColors.controlBorder),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: AppColors.accentRed),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            for (final preset in const [3300, 5200, 10000]) ...[
              Expanded(
                child: _PresetCapChip(
                  label: '$preset',
                  active: currentCap == preset,
                  onTap: () => setState(() {
                    _capController.text = '$preset';
                    _inlineError = null;
                  }),
                ),
              ),
              if (preset != 10000) const SizedBox(width: 8),
            ],
          ],
        ),
        const SizedBox(height: 16),

        // 2 stepper berdampingan: JUMLAH SEL (S) & BATAS AMAN (%)
        Row(
          children: [
            Expanded(
              child: _StepperCard(
                label: 'JUMLAH SEL (S)',
                valueText: '${_cells}S',
                minusTooltip: 'Kurangi sel',
                plusTooltip: 'Tambah sel',
                onMinus: () =>
                    setState(() => _cells = (_cells - 1).clamp(3, 6)),
                onPlus: () =>
                    setState(() => _cells = (_cells + 1).clamp(3, 6)),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _StepperCard(
                label: 'BATAS AMAN (%)',
                valueText: '$_minSafe%',
                minusTooltip: 'Kurangi batas aman',
                plusTooltip: 'Tambah batas aman',
                onMinus: () =>
                    setState(() => _minSafe = (_minSafe - 5).clamp(10, 50)),
                onPlus: () =>
                    setState(() => _minSafe = (_minSafe + 5).clamp(10, 50)),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),

        Text(
          'Menyimpan profil baru akan mereset mAh terpakai ke 0',
          style: AppTextStyles.ui(
            color: AppColors.textSecondary,
            size: 11,
            weight: FontWeight.w400,
          ),
        ),
        if (_inlineError != null) ...[
          const SizedBox(height: 8),
          Text(
            _inlineError!,
            style: AppTextStyles.ui(
              color: AppColors.statusWarning,
              size: 11,
              weight: FontWeight.w600,
            ),
          ),
        ],
        const SizedBox(height: 14),

        // Tombol penuh focal `#1A0A0D` border `#E52429`
        Material(
          color: AppColors.focalCardSurface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: AppColors.accentRed, width: 1),
          ),
          child: InkWell(
            onTap: _saving ? null : _submit,
            borderRadius: BorderRadius.circular(12),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 14),
              child: Center(
                child: Text(
                  _saving
                      ? 'MENYIMPAN...'
                      : '\u2713 SIMPAN & RESET SIKLUS',
                  style: AppTextStyles.mono(
                    color: AppColors.textPrimary,
                    size: 11.2,
                    weight: FontWeight.w700,
                    letterSpacing: 0.8,
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildCyclesTab() {
    if (widget.cycles.isEmpty) {
      return Container(
        padding: const EdgeInsets.symmetric(vertical: 28, horizontal: 14),
        decoration: BoxDecoration(
          color: const Color(0xFF0C0C0D),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppColors.hairlineDivider, width: 1),
        ),
        alignment: Alignment.center,
        child: Text(
          'BELUM ADA RIWAYAT SIKLUS LOKAL',
          textAlign: TextAlign.center,
          style: AppTextStyles.mono(
            color: AppColors.textMuted,
            size: 10.2,
            weight: FontWeight.w600,
            letterSpacing: 0.7,
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var i = 0; i < widget.cycles.length; i++) ...[
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        '${widget.cycles[i].cells}S \u2022 ${widget.cycles[i].capacityMah} mAh \u2022 RTL ${widget.cycles[i].minSafePercent}%',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTextStyles.ui(
                          color: AppColors.textPrimary,
                          size: 12,
                          weight: FontWeight.w600,
                          tabularFigures: true,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        widget.cycles[i].formattedDate,
                        style: AppTextStyles.mono(
                          color: AppColors.textSecondary,
                          size: 9.5,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  '${widget.cycles[i].usedMahBeforeReset} mAh',
                  style: AppTextStyles.mono(
                    color: AppColors.accentRed,
                    size: 10.5,
                    weight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
          if (i < widget.cycles.length - 1)
            const Divider(
              height: 1,
              thickness: 1,
              color: AppColors.hairlineDivider,
            ),
        ],
      ],
    );
  }
}

class _SheetTabBtn extends StatelessWidget {
  const _SheetTabBtn({
    required this.label,
    required this.active,
    required this.onTap,
  });

  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 140),
        padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 6),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: active ? AppColors.focalCardSurface : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: active ? AppColors.accentRed : Colors.transparent,
            width: 1,
          ),
        ),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            label,
            maxLines: 1,
            style: AppTextStyles.mono(
              color: active ? AppColors.textPrimary : AppColors.textSecondary,
              size: 9.8,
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

class _PresetCapChip extends StatelessWidget {
  const _PresetCapChip({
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
      color: active ? AppColors.focalCardSurface : const Color(0xFF0E0E0F),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(8),
        side: BorderSide(
          color: active ? AppColors.accentRed : AppColors.controlBorder,
          width: 1,
        ),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: Center(
            child: Text(
              label,
              style: AppTextStyles.mono(
                color: active ? AppColors.textPrimary : AppColors.textSecondary,
                size: 10.5,
                weight: active ? FontWeight.w700 : FontWeight.w500,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _StepperCard extends StatelessWidget {
  const _StepperCard({
    required this.label,
    required this.valueText,
    required this.minusTooltip,
    required this.plusTooltip,
    required this.onMinus,
    required this.onPlus,
  });

  final String label;
  final String valueText;
  final String minusTooltip;
  final String plusTooltip;
  final VoidCallback onMinus;
  final VoidCallback onPlus;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: const Color(0xFF0B0B0C),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.hairlineDivider, width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              label,
              maxLines: 1,
              style: AppTextStyles.mono(
                color: const Color(0xFF71717A),
                size: 9.0,
                weight: FontWeight.w600,
                letterSpacing: 0.6,
              ),
            ),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              _MiniStepBtn(
                icon: Icons.remove,
                tooltip: minusTooltip,
                onTap: onMinus,
              ),
              Expanded(
                child: Text(
                  valueText,
                  textAlign: TextAlign.center,
                  style: AppTextStyles.ui(
                    color: AppColors.textPrimary,
                    size: 14,
                    weight: FontWeight.w700,
                    tabularFigures: true,
                  ),
                ),
              ),
              _MiniStepBtn(
                icon: Icons.add,
                tooltip: plusTooltip,
                onTap: onPlus,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _MiniStepBtn extends StatelessWidget {
  const _MiniStepBtn({
    required this.icon,
    required this.tooltip,
    required this.onTap,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: Material(
        color: const Color(0xFF161618),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: AppColors.controlBorder, width: 1),
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(8),
          child: SizedBox(
            width: 30,
            height: 30,
            child: Icon(icon, size: 15, color: AppColors.textPrimary),
          ),
        ),
      ),
    );
  }
}
