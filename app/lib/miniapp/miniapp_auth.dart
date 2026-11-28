import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../core/languages.dart';
import '../state/providers.dart';
import 'telegram_bridge.dart';

/// Who opened the owner mini app.
sealed class MiniAppSignIn {}

/// A venue owner, now signed in with a backend session.
class MiniAppOwner extends MiniAppSignIn {
  MiniAppOwner({required this.language, this.fullName});

  /// One of [kLanguageCodes].
  final String language;
  final String? fullName;
}

/// Anyone else: shown the landing page.
class MiniAppVisitor extends MiniAppSignIn {
  MiniAppVisitor({required this.language});

  /// One of [kLanguageCodes].
  final String language;
}

/// The launch data was missing or rejected. Carries no detail: nothing about
/// the launch data may end up in a message or a log.
class MiniAppSignInFailed implements Exception {
  const MiniAppSignInFailed();

  @override
  String toString() => 'MiniAppSignInFailed';
}

/// A supported language code, else Russian (product spec §3).
String _language(Object? code) => kLanguageCodes.contains(code) ? code as String : 'ru';

/// Reads a `telegram-webapp-login` answer. Status `owner` (with its one-time
/// hash), `visitor`, or `invalid` for anything else.
@visibleForTesting
({String status, String? tokenHash, String language, String? fullName}) readWebAppLogin(Object? data) {
  const invalid = (status: 'invalid', tokenHash: null, language: 'ru', fullName: null);
  if (data is! Map) return invalid;
  final language = _language(data['language']);
  switch (data['status']) {
    case 'owner':
      final hash = data['token_hash'];
      if (hash is! String || hash.isEmpty) return invalid;
      final name = data['full_name'];
      return (
        status: 'owner',
        tokenHash: hash,
        language: language,
        fullName: name is String && name.trim().isNotEmpty ? name.trim() : null,
      );
    case 'visitor':
      return (status: 'visitor', tokenHash: null, language: language, fullName: null);
    default:
      return invalid;
  }
}

/// Signs in whoever opened the mini app with Telegram's launch data: calls
/// `telegram-webapp-login`, and for an owner turns the one-time hash into a
/// session exactly as the app's Telegram sign-in does. Fails with
/// [MiniAppSignInFailed] when the launch data is missing or rejected.
///
/// The sample backend has no Telegram check: everyone is the demo owner, in
/// the Telegram language or Russian.
final miniAppSignInProvider = FutureProvider<MiniAppSignIn>((ref) async {
  final bridge = ref.watch(telegramBridgeProvider);
  if (!ref.watch(backendEnabledProvider)) return MiniAppOwner(language: _language(bridge.languageCode));

  final initData = bridge.initData;
  if (initData.isEmpty) throw const MiniAppSignInFailed();
  final client = ref.watch(supabaseClientProvider);
  final FunctionResponse response;
  try {
    response = await client.functions.invoke('telegram-webapp-login', body: {'init_data': initData});
  } on FunctionException {
    throw const MiniAppSignInFailed();
  }
  final login = readWebAppLogin(response.data);
  switch (login.status) {
    case 'owner':
      await client.auth.verifyOTP(type: OtpType.magiclink, tokenHash: login.tokenHash!);
      return MiniAppOwner(language: login.language, fullName: login.fullName);
    case 'visitor':
      return MiniAppVisitor(language: login.language);
    default:
      throw const MiniAppSignInFailed();
  }
});
