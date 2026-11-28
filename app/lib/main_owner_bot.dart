import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'core/app_config.dart';
import 'miniapp/miniapp_app.dart';
import 'miniapp/telegram_bridge.dart';
import 'state/providers.dart';

/// The owner mini app, opened from Actra's Telegram bot (web only):
/// `flutter build web -t lib/main_owner_bot.dart`.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting();
  final prefs = await SharedPreferences.getInstance();
  // Built with a Supabase project: use it. Otherwise it runs on sample data.
  if (AppConfig.hasBackend) {
    await Supabase.initialize(url: AppConfig.supabaseUrl, publishableKey: AppConfig.supabaseAnonKey);
  }
  final bridge = createTelegramBridge()
    ..ready()
    ..expand();
  runApp(
    ProviderScope(
      overrides: [
        sharedPrefsProvider.overrideWithValue(prefs),
        telegramBridgeProvider.overrideWithValue(bridge),
      ],
      child: const OwnerMiniApp(),
    ),
  );
}
