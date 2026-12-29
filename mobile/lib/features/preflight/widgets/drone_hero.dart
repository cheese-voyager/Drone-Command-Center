import 'package:flutter/material.dart';

/// Hero drone image (aset) dengan fallback aman.
class DroneHero extends StatelessWidget {
  const DroneHero({super.key, this.size = 260, this.assetPath = 'assets/images/operator-drone.png'});

  final double size;
  final String assetPath;

  @override
  Widget build(BuildContext context) {
    final width = size;
    final height = size * 0.78;
    return SizedBox(
      width: width,
      height: height,
      child: Image.asset(
        assetPath,
        fit: BoxFit.contain,
        filterQuality: FilterQuality.high,
        errorBuilder: (context, error, stack) => Icon(
          Icons.flight_takeoff_rounded,
          size: width * 0.35,
          color: Colors.white70,
        ),
      ),
    );
  }
}
