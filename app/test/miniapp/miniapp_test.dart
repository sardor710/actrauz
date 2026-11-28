import 'dart:async';

import 'package:actra/features/owner/owner_calendar_screen.dart';
import 'package:actra/features/owner/owner_dashboard_screen.dart';
import 'package:actra/features/owner/owner_venues_screen.dart';
import 'package:actra/l10n/gen/app_localizations.dart';
import 'package:actra/miniapp/boot_screen.dart';
import 'package:actra/miniapp/landing_screen.dart';
import 'package:actra/miniapp/miniapp_app.dart';
import 'package:actra/miniapp/miniapp_auth.dart';
import 'package:actra/miniapp/miniapp_router.dart';
import 'package:actra/miniapp/telegram_bridge.dart';
import 'package:actra/state/providers.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// What Telegram puts in the URL fragment when it opens the mini app: no
/// leading slash, the launch data percent-encoded.
const _telegramLaunchFragment =
    r'tgWebAppData=query_id%3DAAH...%26user%3D%257B%2522id%2522%253A1%257D%26auth_date%3D1%26hash%3Dabc'
    r'&tgWebAppVersion=8.0&tgWebAppPlatform=android'
    r'&tgWebAppThemeParams=%7B%22bg_color%22%3A%22%23ffffff%22%7D';

/// Sunday 22 Nov 2026, 10:00 in Tashkent (UTC+5).
final _sundayMorning = DateTime.utc(2026, 11, 22, 5, 0);

/// Records what the mini app asks of Telegram.
class FakeTelegramBridge implements TelegramBridge {
  FakeTelegramBridge({this.initData = '', this.languageCode});

  @override
  final String initData;
  @override
  final String? languageCode;

  final backButtonVisible = <bool>[];
  void Function()? backCallback;
  int readyCalls = 0;
  int expandCalls = 0;

  @override
  void ready() => readyCalls++;
  @override
  void expand() => expandCalls++;
  @override
  void setBackButtonVisible(bool visible) => backButtonVisible.add(visible);
  @override
  void onBackButton(void Function() callback) => backCallback = callback;
}

/// [signIn] replaces the sign-in; null keeps the real one (sample backend).
Future<FakeTelegramBridge> pumpMiniApp(
  WidgetTester tester, {
  Future<MiniAppSignIn> Function()? signIn,
  String initialLocation = '/',
  FakeTelegramBridge? bridge,
  Map<String, Object> prefs = const {},
}) async {
  SharedPreferences.setMockInitialValues(prefs);
  final sharedPrefs = await SharedPreferences.getInstance();
  await initializeDateFormatting();
  tester.view.physicalSize = const Size(900, 3400);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.reset);
  final fake = bridge ?? FakeTelegramBridge(initData: 'query_id=x', languageCode: 'en');

  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        sharedPrefsProvider.overrideWithValue(sharedPrefs),
        clockProvider.overrideWithValue(() => _sundayMorning),
        telegramBridgeProvider.overrideWithValue(fake),
        miniAppInitialLocationProvider.overrideWithValue(initialLocation),
        if (signIn != null) miniAppSignInProvider.overrideWith((ref) => signIn()),
      ],
      child: const OwnerMiniApp(),
    ),
  );
  await tester.pumpAndSettle();
  return fake;
}

void main() {
  final uz = lookupAppLocalizations(const Locale('uz'));
  final en = lookupAppLocalizations(const Locale('en'));

  testWidgets('owner sign-in lands on the owner venues list', (tester) async {
    await pumpMiniApp(tester, signIn: () async => MiniAppOwner(language: 'en', fullName: 'Rustam'));

    expect(find.byType(OwnerVenuesScreen), findsOneWidget);
    expect(find.text('Lochin Padel Club'), findsOneWidget);
    expect(find.byType(LandingScreen), findsNothing);
  });

  testWidgets('visitor lands on the landing page in the visitor\'s language', (tester) async {
    await pumpMiniApp(tester, signIn: () async => MiniAppVisitor(language: 'uz'));

    expect(find.byType(LandingScreen), findsOneWidget);
    expect(find.text(uz.miniLandingTitle), findsOneWidget);
    expect(find.text(uz.miniLandingPitch), findsOneWidget);
    expect(find.text(uz.miniLandingSoon), findsOneWidget);
    expect(find.text(uz.miniLandingOwners), findsOneWidget);
    expect(find.text(uz.miniSignInFailed), findsNothing);
  });

  testWidgets('invalid sign-in shows the landing page with the failure line', (tester) async {
    await pumpMiniApp(tester, signIn: () async => throw const MiniAppSignInFailed());

    expect(find.byType(LandingScreen), findsOneWidget);
    expect(find.text(en.miniLandingTitle), findsOneWidget);
    expect(find.text(en.miniSignInFailed), findsOneWidget);
  });

  testWidgets('try again after a failed sign-in signs in afresh', (tester) async {
    var calls = 0;
    await pumpMiniApp(
      tester,
      signIn: () async {
        calls++;
        if (calls == 1) throw const MiniAppSignInFailed();
        return MiniAppOwner(language: 'en');
      },
    );
    expect(find.text(en.miniSignInFailed), findsOneWidget);

    await tester.tap(find.text(en.tryAgain));
    await tester.pumpAndSettle();

    expect(calls, 2);
    expect(find.byType(OwnerVenuesScreen), findsOneWidget);
  });

  testWidgets('deep link /owner/v1/dashboard opens after sign-in', (tester) async {
    // The real sign-in on the sample backend: the demo owner, who manages v1.
    await pumpMiniApp(tester, initialLocation: '/owner/v1/dashboard');

    expect(find.byType(OwnerDashboardScreen), findsOneWidget);
  });

  testWidgets('a visitor cannot open an owner screen by link', (tester) async {
    await pumpMiniApp(
      tester,
      signIn: () async => MiniAppVisitor(language: 'en'),
      initialLocation: '/owner/v1/dashboard',
    );

    expect(find.byType(LandingScreen), findsOneWidget);
    expect(find.byType(OwnerDashboardScreen), findsNothing);
  });

  testWidgets('a session from an earlier launch does not open owner screens for a visitor', (tester) async {
    await pumpMiniApp(
      tester,
      prefs: {'lang': 'ru', 'city': 'tashkent', 'user_name': 'Old'},
      signIn: () async => MiniAppVisitor(language: 'uz'),
      initialLocation: '/owner/v1/dashboard',
    );

    expect(find.byType(LandingScreen), findsOneWidget);
    expect(find.text(uz.miniLandingTitle), findsOneWidget);
    expect(find.byType(OwnerDashboardScreen), findsNothing);
  });

  testWidgets('a visitor keeps no signed-in name from an earlier launch', (tester) async {
    await pumpMiniApp(
      tester,
      prefs: {'lang': 'ru', 'city': 'tashkent', 'user_name': 'Old'},
      signIn: () async => MiniAppVisitor(language: 'uz'),
    );

    expect(find.byType(LandingScreen), findsOneWidget);
    final container = ProviderScope.containerOf(tester.element(find.byType(LandingScreen)));
    expect(container.read(sessionProvider).userName, isNull);
    expect((await SharedPreferences.getInstance()).containsKey('user_name'), isFalse);
  });

  testWidgets('a failed sign-in keeps no signed-in name from an earlier launch', (tester) async {
    await pumpMiniApp(
      tester,
      prefs: {'lang': 'ru', 'city': 'tashkent', 'user_name': 'Old'},
      signIn: () async => throw const MiniAppSignInFailed(),
    );

    expect(find.text(en.miniSignInFailed), findsOneWidget);
    final container = ProviderScope.containerOf(tester.element(find.byType(LandingScreen)));
    expect(container.read(sessionProvider).userName, isNull);
    expect((await SharedPreferences.getInstance()).containsKey('user_name'), isFalse);
  });

  testWidgets('/home redirects to /owner', (tester) async {
    await pumpMiniApp(tester, signIn: () async => MiniAppOwner(language: 'en'), initialLocation: '/home');

    expect(find.byType(OwnerVenuesScreen), findsOneWidget);
  });

  testWidgets('an unknown location (Telegram launch parameters) starts at sign-in', (tester) async {
    await pumpMiniApp(
      tester,
      signIn: () async => MiniAppOwner(language: 'en'),
      initialLocation: '/tgWebAppData=secret&tgWebAppVersion=8.0',
    );

    expect(find.byType(OwnerVenuesScreen), findsOneWidget);
    expect(find.textContaining('secret'), findsNothing);
  });

  testWidgets('a real Telegram launch fragment (no slash, percent-encoded) ends on the owner list', (tester) async {
    await pumpMiniApp(tester, initialLocation: _telegramLaunchFragment);

    expect(find.byType(OwnerVenuesScreen), findsOneWidget);
    expect(find.text('Lochin Padel Club'), findsOneWidget);
    expect(find.textContaining('tgWebApp'), findsNothing);
    expect(find.textContaining('query_id'), findsNothing);
  });

  testWidgets('the launch fragment as the browser\'s location (the web path) ends on the owner list', (tester) async {
    tester.platformDispatcher.defaultRouteNameTestValue = _telegramLaunchFragment;
    addTearDown(tester.platformDispatcher.clearDefaultRouteNameTestValue);
    await pumpMiniApp(tester);

    expect(find.byType(OwnerVenuesScreen), findsOneWidget);
    expect(find.textContaining('tgWebApp'), findsNothing);
  });

  testWidgets('Telegram back button pops from calendar to venues', (tester) async {
    final bridge = await pumpMiniApp(tester, signIn: () async => MiniAppOwner(language: 'en'));
    expect(bridge.backButtonVisible.last, isFalse);

    await tester.tap(find.text('Lochin Padel Club'));
    await tester.pumpAndSettle();
    expect(find.byType(OwnerCalendarScreen), findsOneWidget);
    expect(bridge.backButtonVisible.last, isTrue);

    bridge.backCallback!();
    await tester.pumpAndSettle();
    expect(find.byType(OwnerVenuesScreen), findsOneWidget);
    expect(find.byType(OwnerCalendarScreen), findsNothing);
    expect(bridge.backButtonVisible.last, isFalse);
  });

  testWidgets('the boot screen shows while signing in', (tester) async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          sharedPrefsProvider.overrideWithValue(prefs),
          telegramBridgeProvider.overrideWithValue(FakeTelegramBridge(languageCode: 'en')),
          miniAppSignInProvider.overrideWith((ref) => Completer<MiniAppSignIn>().future),
        ],
        child: const OwnerMiniApp(),
      ),
    );
    await tester.pump();

    expect(find.byType(BootScreen), findsOneWidget);
    expect(find.text(en.miniSigningIn), findsOneWidget);
  });

  group('sample backend sign-in', () {
    Future<MiniAppSignIn> signInWith(FakeTelegramBridge bridge) {
      final container = ProviderContainer(overrides: [telegramBridgeProvider.overrideWithValue(bridge)]);
      addTearDown(container.dispose);
      return container.read(miniAppSignInProvider.future);
    }

    test('is the demo owner in the Telegram language', () async {
      final result = await signInWith(FakeTelegramBridge(languageCode: 'kk'));
      expect(result, isA<MiniAppOwner>().having((o) => o.language, 'language', 'kk'));
    });

    test('falls back to Russian for an unsupported language', () async {
      final result = await signInWith(FakeTelegramBridge(languageCode: 'de'));
      expect(result, isA<MiniAppOwner>().having((o) => o.language, 'language', 'ru'));
    });
  });

  group('miniAppRedirect', () {
    test('keeps an owner location for after sign-in', () {
      expect(miniAppRedirect(Uri.parse('/owner/v1/dashboard'), ownerReady: false), '/?next=%2Fowner%2Fv1%2Fdashboard');
      expect(miniAppRedirect(Uri.parse('/owner/v1/dashboard'), ownerReady: true), isNull);
    });

    test('a real Telegram launch fragment starts at sign-in', () {
      expect(miniAppRedirect(Uri.parse(_telegramLaunchFragment), ownerReady: false), '/');
      expect(miniAppRedirect(Uri.parse(_telegramLaunchFragment), ownerReady: true), '/owner');
    });

    test('the start location: the browser\'s wins, a slash-less fragment starts at sign-in', () {
      expect(miniAppStartLocation('/', _telegramLaunchFragment), '/');
      expect(miniAppStartLocation(_telegramLaunchFragment, '/'), '/');
      expect(miniAppStartLocation('/', '/owner/v1/dashboard'), '/owner/v1/dashboard');
      expect(miniAppStartLocation('/owner/v1', '/'), '/owner/v1');
      expect(miniAppStartLocation('/', ''), '/');
    });

    test('never keeps launch parameters glued to an owner location', () {
      for (final location in ['/owner/v1/dashboard&tgWebAppData=secret', '/owner&tgWebAppData=secret', '/owner/v1/x/y']) {
        final to = miniAppRedirect(Uri.parse(location), ownerReady: false);
        expect(to, '/', reason: location);
        expect(miniAppRedirect(Uri.parse(location), ownerReady: true), '/owner', reason: location);
      }
    });
  });

  group('readWebAppLogin', () {
    test('an owner with the hash, language and name', () {
      final r = readWebAppLogin({'status': 'owner', 'token_hash': 'h', 'language': 'uz', 'full_name': 'Rustam'});
      expect(r, (status: 'owner', tokenHash: 'h', language: 'uz', fullName: 'Rustam'));
    });

    test('a visitor; an unsupported language becomes Russian', () {
      final r = readWebAppLogin({'status': 'visitor', 'language': 'de'});
      expect(r, (status: 'visitor', tokenHash: null, language: 'ru', fullName: null));
    });

    test('anything else is invalid', () {
      expect(readWebAppLogin({'status': 'invalid'}).status, 'invalid');
      expect(readWebAppLogin('nonsense').status, 'invalid');
      expect(readWebAppLogin({'status': 'owner'}).status, 'invalid', reason: 'an owner without a hash');
    });
  });
}
