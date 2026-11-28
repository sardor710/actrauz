import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/theme.dart';
import '../l10n/gen/app_localizations.dart';
import '../state/providers.dart';
import 'miniapp_router.dart';

/// The owner mini app in Telegram: the owner screens for venue owners, a
/// landing page for everyone else. Same theme and languages as the app.
class OwnerMiniApp extends ConsumerWidget {
  const OwnerMiniApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final languageCode = ref.watch(sessionProvider.select((s) => s.languageCode));
    return MaterialApp.router(
      onGenerateTitle: (context) => AppLocalizations.of(context).appName,
      debugShowCheckedModeBanner: false,
      routerConfig: ref.watch(miniAppRouterProvider),
      locale: languageCode == null ? null : Locale(languageCode),
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      // Until sign-in tells the language: the device language when it is
      // supported, otherwise Russian (product spec §3), as in the app.
      localeResolutionCallback: (device, supported) {
        for (final locale in supported) {
          if (locale.languageCode == device?.languageCode) return locale;
        }
        return const Locale('ru');
      },
      theme: buildTheme(),
      themeMode: ThemeMode.light,
    );
  }
}
