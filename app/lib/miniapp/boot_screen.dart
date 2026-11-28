import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/languages.dart';
import '../core/theme.dart';
import '../features/common/formatters.dart';
import '../l10n/gen/app_localizations.dart';
import '../state/providers.dart';
import 'miniapp_auth.dart';
import 'miniapp_router.dart';
import 'telegram_bridge.dart';

/// Signs in whoever opened the mini app, then opens the owner screens (the
/// one in [next], if any) for an owner and the landing page for anyone else.
/// Onboarding is never shown.
class BootScreen extends ConsumerStatefulWidget {
  const BootScreen({super.key, this.next});

  /// The owner screen asked for before sign-in.
  final String? next;

  @override
  ConsumerState<BootScreen> createState() => _BootScreenState();
}

class _BootScreenState extends ConsumerState<BootScreen> {
  @override
  void initState() {
    super.initState();
    // After the first frame: signing in changes the session, which may not
    // happen while the tree builds.
    WidgetsBinding.instance.addPostFrameCallback((_) => _signIn());
  }

  Future<void> _signIn() async {
    final session = ref.read(sessionProvider.notifier);
    final ready = ref.read(miniAppOwnerReadyProvider.notifier);
    final telegramLanguage = ref.read(telegramBridgeProvider).languageCode;
    final MiniAppSignIn result;
    try {
      result = await ref.read(miniAppSignInProvider.future);
    } catch (_) {
      // No detail is kept or shown: it may concern the launch data. Nobody is
      // signed in on this device afterwards, whoever was before.
      await session.signOutLocally();
      if (kLanguageCodes.contains(telegramLanguage)) await session.setLanguage(telegramLanguage!);
      if (mounted) context.go('/landing?failed=1');
      return;
    }
    switch (result) {
      case MiniAppOwner(:final language, :final fullName):
        await session.setLanguage(language);
        // The repositories load for the signed-in name.
        await session.signIn(fullName ?? lookupAppLocalizations(Locale(language)).ownerPanelDefaultName);
        ready.state = true;
        if (mounted) context.go(_ownerLocation(widget.next));
      case MiniAppVisitor(:final language):
        // A session or name left by an earlier launch is not this person's.
        await session.signOutLocally();
        await session.setLanguage(language);
        if (mounted) context.go('/landing');
    }
  }

  static String _ownerLocation(String? next) => next != null && isOwnerLocation(next) ? next : '/owner';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const CircularProgressIndicator(),
            const SizedBox(height: 16),
            Text(context.l.miniSigningIn, style: AppText.muted),
          ],
        ),
      ),
    );
  }
}
