import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../../core/network/api_exception.dart';

class ApiClient {
  ApiClient({this.timeout = const Duration(seconds: 3), http.Client? client})
      : _client = client ?? http.Client();

  final Duration timeout;
  final http.Client _client;

  Future<dynamic> getJson(Uri uri) async {
    try {
      final response = await _client
          .get(uri, headers: const {'Accept': 'application/json'}).timeout(timeout);
      return _decode(response);
    } on ApiException {
      rethrow;
    } on TimeoutException {
      throw const ApiException(
          'Backend tidak merespons (timeout). Periksa IP dan port 8000.');
    } on http.ClientException catch (e) {
      throw ApiException('Tidak bisa menjangkau backend: ${e.message}');
    } catch (e) {
      throw ApiException('Gagal memanggil backend: $e');
    }
  }

  Future<dynamic> postJson(Uri uri, [Object? body]) async {
    try {
      final headers = <String, String>{'Accept': 'application/json'};
      Object? payload;
      if (body != null) {
        headers['Content-Type'] = 'application/json';
        payload = jsonEncode(body);
      }
      final response =
          await _client.post(uri, headers: headers, body: payload).timeout(timeout);
      return _decode(response);
    } on ApiException {
      rethrow;
    } on TimeoutException {
      throw const ApiException(
          'Backend tidak merespons (timeout). Periksa IP dan port 8000.');
    } on http.ClientException catch (e) {
      throw ApiException('Tidak bisa menjangkau backend: ${e.message}');
    } catch (e) {
      throw ApiException('Gagal memanggil backend: $e');
    }
  }

  void close() => _client.close();

  dynamic _decode(http.Response response) {
    final text = response.body;
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw ApiException(
        'Backend ${response.statusCode}: ${text.isEmpty ? 'gagal' : text}',
        statusCode: response.statusCode,
      );
    }
    if (text.isEmpty) return null;
    return jsonDecode(text);
  }
}
