import 'telegram_bridge.dart';

/// Outside the web (tests on the VM): not in Telegram.
TelegramBridge createTelegramBridge() => const NoTelegramBridge();

/// Not running in Telegram: no launch data, nothing to tell.
class NoTelegramBridge implements TelegramBridge {
  const NoTelegramBridge();

  @override
  String get initData => '';
  @override
  String? get languageCode => null;
  @override
  void ready() {}
  @override
  void expand() {}
  @override
  void setBackButtonVisible(bool visible) {}
  @override
  void onBackButton(void Function() callback) {}
}
