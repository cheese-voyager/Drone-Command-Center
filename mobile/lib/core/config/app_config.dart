import 'package:flutter/foundation.dart';

class AppConfig {
  const AppConfig._();

  static const String _envBackendUrl =
      String.fromEnvironment('DCC_BACKEND_URL', defaultValue: '');

  static String get defaultBackendUrl {
    if (_envBackendUrl.isNotEmpty) return _envBackendUrl;
    if (kIsWeb) {
      final page = Uri.base;
      final host = (page.host.isEmpty || page.host == 'localhost')
          ? '127.0.0.1'
          : page.host;
      return 'http://$host:8000';
    }
    if (defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:8000';
    }
    return 'http://127.0.0.1:8000';
  }

  static final ValueNotifier<String> backendUrl =
      ValueNotifier<String>(defaultBackendUrl);

  static final ValueNotifier<bool> dummyMode = ValueNotifier<bool>(
    const bool.fromEnvironment('DCC_DUMMY', defaultValue: false),
  );

  static Uri uri(String path) {
    final base = backendUrl.value.trim().replaceAll(RegExp(r'/+$'), '');
    return Uri.parse('$base$path');
  }
}
