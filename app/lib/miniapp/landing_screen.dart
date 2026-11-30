import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/theme.dart';
import '../features/common/formatters.dart';
import 'miniapp_auth.dart';

/// What everyone who is not a venue owner sees: what Actra is, that the app
/// is coming, and how owners get connected. With [failed], sign-in did not
/// work and can be tried again.
class LandingScreen extends ConsumerWidget {
  const LandingScreen({super.key, this.failed = false});

  final bool failed;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = context.l;
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 40, 24, 24),
          children: [
            Text(l.appName, style: AppText.caption.copyWith(color: AppColors.primaryDark, letterSpacing: 1)),
            const SizedBox(height: 8),
            Text(l.miniLandingTitle, style: AppText.title),
            const SizedBox(height: 16),
            Text(l.miniLandingPitch, style: AppText.body),
            const SizedBox(height: 16),
            Text(l.miniLandingSoon, style: AppText.bodyStrong),
            const SizedBox(height: 24),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon(Icons.stadium_outlined, color: AppColors.primary),
                    const SizedBox(width: 12),
                    Expanded(child: Text(l.miniLandingOwners, style: AppText.body)),
                  ],
                ),
              ),
            ),
            if (failed) ...[
              const SizedBox(height: 24),
              Text(l.miniSignInFailed, style: AppText.body.copyWith(color: AppColors.error)),
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerLeft,
                child: OutlinedButton(
                  onPressed: () {
                    ref.invalidate(miniAppSignInProvider);
                    context.go('/');
                  },
                  child: Text(l.tryAgain),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
