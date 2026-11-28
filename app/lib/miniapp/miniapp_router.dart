import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../features/owner/owner_routes.dart';
import 'boot_screen.dart';
import 'landing_screen.dart';
import 'telegram_bridge.dart';

/// Where the mini app starts when the browser's location says nothing (it
/// wins on the web, see [miniAppStartLocation]). Tests override it to open a
/// deep link or a launch fragment.
final miniAppInitialLocationProvider = Provider<String>((ref) => '/');

/// The location the router starts at: the browser's ([platformLocation],
/// the URL fragment on the web), else [requested]. Telegram opens the mini
/// app with its launch data as the fragment, which has no leading slash
/// (`tgWebAppData=...`); go_router cannot match such a location at all, so
/// anything not starting with `/` starts at sign-in. The redirect then keeps
/// only an exact owner location.
@visibleForTesting
String miniAppStartLocation(String requested, String platformLocation) {
  final location = platformLocation != '/' && platformLocation.isNotEmpty ? platformLocation : requested;
  return location.startsWith('/') ? location : '/';
}

/// Set by the boot screen once this launch signed in a venue owner. Only then
/// do the owner screens open: a session left from an earlier launch does not
/// count, since the person may no longer manage a venue.
final miniAppOwnerReadyProvider = StateProvider<bool>((ref) => false);

/// An owner screen's location and nothing more: `/owner`, `/owner/<venue>`,
/// `/owner/<venue>/settings` or `/owner/<venue>/dashboard`.
bool isOwnerLocation(String path) => _ownerLocation.hasMatch(path);
final _ownerLocation = RegExp(r'^/owner(/[A-Za-z0-9_-]+(/(settings|dashboard))?)?$');

/// Where a location goes: the owner screens wait for this launch's sign-in
/// (remembering the one asked for in `next`), and anything that is not an
/// owner screen, such as the launch parameters Telegram puts in the URL
/// fragment, starts at sign-in. Only an exact owner location is kept, never
/// anything else from the location.
String? miniAppRedirect(Uri location, {required bool ownerReady}) {
  final path = location.path;
  // The owner screens' back buttons fall back to the app's home.
  if (path == '/home') return '/owner';
  if (path == '/' || path == '/landing') return null;
  if (!isOwnerLocation(path)) return ownerReady ? '/owner' : '/';
  if (!ownerReady) return Uri(path: '/', queryParameters: {'next': path}).toString();
  return null;
}

/// Sign-in (`/`), the landing page and the owner screens, nothing else.
/// Telegram's back button shows whenever there is a screen to go back to.
final miniAppRouterProvider = Provider<GoRouter>((ref) {
  final bridge = ref.watch(telegramBridgeProvider);
  bool ownerReady() => ref.read(miniAppOwnerReadyProvider);

  final router = GoRouter(
    initialLocation: miniAppStartLocation(
      ref.watch(miniAppInitialLocationProvider),
      WidgetsBinding.instance.platformDispatcher.defaultRouteName,
    ),
    // The start location above already took the browser's into account.
    overridePlatformDefaultLocation: true,
    redirect: (context, state) => miniAppRedirect(state.uri, ownerReady: ownerReady()),
    // An owner link to a screen that does not exist. The location is never
    // shown: it may carry Telegram's launch data.
    onException: (context, state, router) => router.go(ownerReady() ? '/owner' : '/'),
    routes: [
      GoRoute(path: '/', builder: (context, state) => BootScreen(next: state.uri.queryParameters['next'])),
      GoRoute(
        path: '/landing',
        builder: (context, state) => LandingScreen(failed: state.uri.queryParameters['failed'] == '1'),
      ),
      ...ownerRoutes(),
    ],
  );

  // After the frame: whether there is a screen to go back to is known once the
  // navigator has rebuilt for the new location.
  var disposed = false;
  void syncBackButton() => WidgetsBinding.instance.addPostFrameCallback((_) {
    if (!disposed) bridge.setBackButtonVisible(router.canPop());
  });
  router.routerDelegate.addListener(syncBackButton);
  bridge.onBackButton(() {
    if (router.canPop()) router.pop();
  });
  ref.onDispose(() {
    disposed = true;
    router.routerDelegate.removeListener(syncBackButton);
    router.dispose();
  });
  return router;
});
