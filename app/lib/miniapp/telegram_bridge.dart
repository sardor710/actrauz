import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'telegram_bridge_stub.dart' if (dart.library.js_interop) 'telegram_bridge_web.dart' as platform;

/// What the owner mini app needs from Telegram's `window.Telegram.WebApp`.
/// Outside Telegram (a plain browser, tests) it does nothing and [initData]
/// is empty.
///
/// [initData] is a credential: it is only ever sent in the sign-in request
/// body, never logged, stored or put in a URL.
abstract class TelegramBridge {
  /// The signed launch data; '' outside Telegram.
  String get initData;

  /// The Telegram user's language (`initDataUnsafe.user.language_code`).
  String? get languageCode;

  /// Tells Telegram the app has loaded.
  void ready();

  /// Opens the mini app to full height.
  void expand();

  void setBackButtonVisible(bool visible);

  /// Called when the user presses Telegram's back button.
  void onBackButton(void Function() callback);
}

TelegramBridge createTelegramBridge() => platform.createTelegramBridge();

/// Overridden in `main_owner_bot.dart` with the bridge it readied, and in tests.
final telegramBridgeProvider = Provider<TelegramBridge>((ref) => createTelegramBridge());
