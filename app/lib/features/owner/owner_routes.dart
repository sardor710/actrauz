import 'package:go_router/go_router.dart';

import 'owner_calendar_screen.dart';
import 'owner_dashboard_screen.dart';
import 'owner_settings_screen.dart';
import 'owner_venues_screen.dart';

/// The venue owner screens under `/owner`, shared by the app and the owner
/// mini app. Venue owners and admins only; the screens show nothing to
/// anyone else.
List<RouteBase> ownerRoutes() => [
  GoRoute(
    path: '/owner',
    builder: (context, state) => const OwnerVenuesScreen(),
    routes: [
      GoRoute(
        path: ':venueId',
        builder: (context, state) => OwnerCalendarScreen(venueId: state.pathParameters['venueId']!),
        routes: [
          GoRoute(
            path: 'settings',
            builder: (context, state) => OwnerSettingsScreen(venueId: state.pathParameters['venueId']!),
          ),
          GoRoute(
            path: 'dashboard',
            builder: (context, state) => OwnerDashboardScreen(venueId: state.pathParameters['venueId']!),
          ),
        ],
      ),
    ],
  ),
];
