import '../models/drone_status.dart';

/// Ringkasan metrik baterai terhitung dari telemetri (mendukung 6S & 4S LiPo,
/// termasuk fallback dari tegangan bila coulomb counter / remaining_percent = 0).
class ResolvedBatteryMetrics {
  const ResolvedBatteryMetrics({
    required this.cellCount,
    required this.percent,
    required this.remainingMah,
    required this.capacityMah,
    required this.voltage,
    required this.current,
    required this.powerW,
    required this.estimatedMinutes,
    required this.low,
  });

  final int cellCount;
  final double percent;
  final int remainingMah;
  final int capacityMah;
  final double voltage;
  final double current;
  final double powerW;
  final double estimatedMinutes;
  final bool low;

  String get title => 'BATERAI (${cellCount}S LIPO)';

  factory ResolvedBatteryMetrics.fromStatus(DroneStatus s) {
    final validCells =
        s.power.cellVoltagesV.where((v) => v > 2.5 && v < 4.5).toList();
    final capMah = s.battery.capacityMah > 0 ? s.battery.capacityMah : 10000;
    final rawVoltage = s.voltage;
    final current = (s.current != null && s.current! > 0)
        ? s.current!
        : (s.battery.avgCurrent > 0 ? s.battery.avgCurrent : 25.0);

    // Deteksi 6S vs 4S LiPo dari jumlah sel, tegangan (> 17.5V = 6S), atau kapasitas.
    final int cellCount;
    if (validCells.length == 6 || validCells.length == 4) {
      cellCount = validCells.length;
    } else if (rawVoltage != null && rawVoltage > 17.5) {
      cellCount = 6;
    } else if (rawVoltage != null && rawVoltage > 10.0) {
      cellCount = 4;
    } else {
      cellCount = capMah >= 8000 ? 6 : 4;
    }

    // Rentang voltase LiPo standar: 6S = 19.8V–25.2V, 4S = 13.2V–16.8V (3.3V–4.2V/sel).
    final minV = cellCount * 3.3;
    final maxV = cellCount * 4.2;
    final voltage = (rawVoltage != null && rawVoltage > 0)
        ? rawVoltage
        : (cellCount == 6 ? 24.5 : 15.4);

    // Hitung persentase SoC: prioritaskan telemetri > 0, lalu turunkan dari voltase
    // agar tidak menampilkan 0% saat tegangan terbaca sehat (mis. 21.9V pada 6S).
    final double percent;
    if (s.battery.remainingPercent > 0) {
      percent = s.battery.remainingPercent.clamp(0.0, 100.0);
    } else if (s.power.remainingPercent != null && s.power.remainingPercent! > 0) {
      percent = s.power.remainingPercent!.clamp(0.0, 100.0);
    } else if (rawVoltage != null && rawVoltage > 0) {
      percent =
          (((rawVoltage - minV) / (maxV - minV)) * 100.0).clamp(0.0, 100.0);
    } else if (validCells.length >= cellCount) {
      final avgCell =
          validCells.take(cellCount).reduce((a, b) => a + b) / cellCount;
      percent = (((avgCell - 3.3) / 0.9) * 100.0).clamp(0.0, 100.0);
    } else {
      percent = 88.0;
    }

    final remMah = s.battery.remainingMah > 0
        ? s.battery.remainingMah.round()
        : (capMah * percent / 100.0).round();

    final double estMinutes;
    if (s.battery.estimatedMinutesLeft != null &&
        s.battery.estimatedMinutesLeft! > 0) {
      estMinutes = s.battery.estimatedMinutesLeft!;
    } else if (remMah > 0 && current > 0.5) {
      estMinutes = ((remMah / 1000.0) / current) * 60.0;
    } else {
      estMinutes = 32.0;
    }

    return ResolvedBatteryMetrics(
      cellCount: cellCount,
      percent: percent,
      remainingMah: remMah,
      capacityMah: capMah,
      voltage: voltage,
      current: current,
      powerW: voltage * current,
      estimatedMinutes: estMinutes,
      low: s.battery.low || percent <= 20.0,
    );
  }
}
