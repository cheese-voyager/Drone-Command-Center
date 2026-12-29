/// Stub non-web untuk browser geolocation (aman di Android/VM tanpa dart:io).
Future<(double, double)?> getBrowserGeolocation({
  Duration timeout = const Duration(seconds: 3),
}) async {
  return null;
}
