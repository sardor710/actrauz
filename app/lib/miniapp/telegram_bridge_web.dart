import 'dart:js_interop';
import 'dart:js_interop_unsafe';

import 'telegram_bridge.dart';
import 'telegram_bridge_stub.dart';

/// On the web: `window.Telegram.WebApp` (telegram-web-app.js, which
/// tool/build_owner_panel.cmd adds to the owner panel build only; the shared
/// web/index.html does not load it). Without it (`flutter run`, or a browser
/// where the script did not load) the mini app behaves as outside Telegram.
TelegramBridge createTelegramBridge() {
  final telegram = globalContext.getProperty<JSObject?>('Telegram'.toJS);
  final webApp = telegram?.getProperty<JSObject?>('WebApp'.toJS);
  return webApp == null ? const NoTelegramBridge() : _WebTelegramBridge(webApp as _WebApp);
}

class _WebTelegramBridge implements TelegramBridge {
  _WebTelegramBridge(this._app);

  final _WebApp _app;

  @override
  String get initData => _app.initData ?? '';

  @override
  String? get languageCode => _app.initDataUnsafe?.user?.languageCode;

  @override
  void ready() => _app.ready();

  @override
  void expand() => _app.expand();

  @override
  void setBackButtonVisible(bool visible) {
    final button = _app.backButton;
    if (button == null) return;
    visible ? button.show() : button.hide();
  }

  @override
  void onBackButton(void Function() callback) => _app.backButton?.onClick(callback.toJS);
}

extension type _WebApp(JSObject _) implements JSObject {
  external String? get initData;
  external _InitDataUnsafe? get initDataUnsafe;
  external void ready();
  external void expand();
  @JS('BackButton')
  external _BackButton? get backButton;
}

extension type _InitDataUnsafe(JSObject _) implements JSObject {
  external _WebAppUser? get user;
}

extension type _WebAppUser(JSObject _) implements JSObject {
  @JS('language_code')
  external String? get languageCode;
}

extension type _BackButton(JSObject _) implements JSObject {
  external void show();
  external void hide();
  external void onClick(JSFunction callback);
}
