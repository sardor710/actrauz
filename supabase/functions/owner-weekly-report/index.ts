// Sends each venue owner last week's report on Telegram (run by pg_cron on Mondays).
//   POST {week_start?, only_owner?, dry_run?} with x-actra-cron-secret -> {sent, failed, skipped, previews?}

import { handleOwnerReportRequest } from '../_shared/http.ts';
import { makeReportDeps } from '../_shared/supabase_deps.ts';

Deno.serve((req) => handleOwnerReportRequest(makeReportDeps, Deno.env.get('OWNER_REPORT_SECRET') ?? '', req));
