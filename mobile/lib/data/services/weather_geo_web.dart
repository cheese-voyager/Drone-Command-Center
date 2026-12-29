import 'dart:async';
import 'dart:js_interop';

@JS('navigator.geolocation')
external _JsGeolocation? get _jsGeolocation;

extension type _JsGeolocation(JSObject _) implements JSObject {
  external void getCurrentPosition(
    JSFunction successCallback,
    JSFunction errorCallback,
    JSObject options,
  );
}

extension type _JsPosition(JSObject _) implements JSObject {
  external _JsCoords get coords;
}

extension type _JsCoords(JSObject _) implements JSObject {
  external JSNumber get latitude;
  external JSNumber get longitude;
}

/// Membaca koordinat GPS browser secara aman via `navigator.geolocation`.
/// Jika izin ditolak / timeout / tidak didukung, mengembalikan `null` tanpa crash.
Future<(double, double)?> getBrowserGeolocation({
  Duration timeout = const Duration(seconds: 3),
}) async {
  final geo = _jsGeolocation;
  if (geo == null) return null;

  final completer = Completer<(double, double)?>();

  void finish((double, double)? value) {
    if (!completer.isCompleted) completer.complete(value);
  }

  try {
    final onSuccess = ((JSObject pos) {
      try {
        final p = pos as _JsPosition;
        final lat = p.coords.latitude.toDartDouble;
        final lon = p.coords.longitude.toDartDouble;
        if (lat.isFinite &&
            lon.isFinite &&
            (lat.abs() > 1e-6 || lon.abs() > 1e-6)) {
          finish((lat, lon));
        } else {
          finish(null);
        }
      } catch (_) {
        finish(null);
      }
    }).toJS;

    final onError = ((JSAny? _) {
      finish(null);
    }).toJS;

    final options = <String, Object>{
      'enableHighAccuracy': false,
      'timeout': timeout.inMilliseconds,
      'maximumAge': 300000,
    }.jsify()! as JSObject;

    geo.getCurrentPosition(onSuccess, onError, options);
  } catch (_) {
    finish(null);
  }

  return completer.future.timeout(timeout, onTimeout: () => null);
}
