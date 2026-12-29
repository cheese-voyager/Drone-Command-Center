import 'package:latlong2/latlong.dart';

enum WaypointStatus { completed, active, pending }

/// Satu titik waypoint pada misi penerbangan area ITENAS.
class MissionWaypoint {
  const MissionWaypoint({
    required this.id,
    required this.point,
    this.altM = 12.0,
    this.dropEnabled = true,
    this.status = WaypointStatus.pending,
  });

  final int id;
  final LatLng point;
  final double altM;
  final bool dropEnabled;
  final WaypointStatus status;

  String get code => 'WP-${id.toString().padLeft(2, '0')}';

  MissionWaypoint copyWith({
    int? id,
    LatLng? point,
    double? altM,
    bool? dropEnabled,
    WaypointStatus? status,
  }) {
    return MissionWaypoint(
      id: id ?? this.id,
      point: point ?? this.point,
      altM: altM ?? this.altM,
      dropEnabled: dropEnabled ?? this.dropEnabled,
      status: status ?? this.status,
    );
  }

  /// Rute default realistis di area ITENAS Bandung (`ROUTE #04`) dengan jarak
  /// antar titik yang rapi agar label `WP-01..WP-08` tidak saling bertumpuk.
  static List<MissionWaypoint> defaultItenasRoute() {
    const coords = <LatLng>[
      LatLng(-6.89764, 107.63530), // WP-01 (selatan-barat, terpisah dari Home H)
      LatLng(-6.89732, 107.63526), // WP-02 (barat)
      LatLng(-6.89702, 107.63554), // WP-03 (utara-barat)
      LatLng(-6.89704, 107.63598), // WP-04 (utara-timur — target aktif)
      LatLng(-6.89726, 107.63638), // WP-05 (timur)
      LatLng(-6.89762, 107.63636), // WP-06 (tenggara)
      LatLng(-6.89778, 107.63594), // WP-07 (selatan)
      LatLng(-6.89744, 107.63578), // WP-08 (tengah, jauh dari WP-04)
    ];
    return List<MissionWaypoint>.generate(coords.length, (i) {
      final status = i < 3
          ? WaypointStatus.completed
          : (i == 3 ? WaypointStatus.active : WaypointStatus.pending);
      return MissionWaypoint(
        id: i + 1,
        point: coords[i],
        altM: 12.0,
        dropEnabled: i != 0,
        status: status,
      );
    });
  }
}
