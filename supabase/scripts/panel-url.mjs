// Points the bot at a new owner panel (Telegram Mini App) address.
//
//   node scripts/panel-url.mjs https://<panel-host>/            do it
//   node scripts/panel-url.mjs https://<panel-host>/ --dry-run  only say what it would do
//                       (one read-only database query for the owner count;
//                        add --skip-owners to make no network call at all)
//
// 1. Saves OWNER_PANEL_URL to supabase/.env and sets it as a function secret
//    (project-wide; the webhook and the weekly report read it).
// 2. Adds /panel to the bot's command menu, per language (setMyCommands,
//    keeping any commands already there).
// 3. Re-sets the menu button for every venue owner with a linked Telegram id
//    whose account is not deleted, so their chat opens the new address. A
//    chat Telegram refuses (blocked bot, never started) is logged and skipped.
//
// The URL must be https. The bot always opens this base URL, never a deep
// link. Run it again whenever the address changes (each new quick tunnel).

import { loadEnv, requireEnv, saveEnvValue, setFunctionSecrets, sql, step, supabase, telegram } from './env.mjs';
import { applyPanelUrl, OWNERS_SQL, panelBaseUrl } from './panel-lib.mjs';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const skipOwners = args.includes('--skip-owners');
const unknown = args.filter((a) => a.startsWith('--') && !['--dry-run', '--skip-owners'].includes(a));
const urls = args.filter((a) => !a.startsWith('--'));

if (unknown.length || urls.length !== 1 || (skipOwners && !dryRun)) {
  console.error('Usage: node scripts/panel-url.mjs <https-url> [--dry-run [--skip-owners]]');
  if (unknown.length) console.error(`Unknown option(s): ${unknown.join(' ')}`);
  process.exit(2);
}

try {
  panelBaseUrl(urls[0]); // refuse a bad URL before touching anything
  const env = loadEnv();
  if (!dryRun) {
    requireEnv(env, ['SUPABASE_PROJECT_REF', 'TELEGRAM_BOT_TOKEN', 'SUPABASE_ACCESS_TOKEN']);
    step('Linking to the project');
    await supabase(env, ['link', '--project-ref', env.SUPABASE_PROJECT_REF]);
  } else if (!skipOwners) {
    requireEnv(env, ['SUPABASE_PROJECT_REF', 'SUPABASE_ACCESS_TOKEN']);
  }

  step(dryRun ? 'Dry run: what panel-url would do' : 'Pointing the bot at the owner panel');
  const summary = await applyPanelUrl(
    {
      saveEnvValue,
      setSecrets: (values) => setFunctionSecrets(env, values),
      telegram: (method, body) => telegram(env, method, body),
      owners: () => sql(env, OWNERS_SQL),
      log: (line) => console.log(`  ${line}`),
    },
    urls[0],
    { dryRun, skipOwners },
  );
  console.log(`\n${dryRun ? 'Dry run done; nothing was changed.' : `Done. Owners open ${summary.url}`}`);
} catch (e) {
  console.error(`\npanel-url failed: ${e.message}`);
  process.exit(1);
}
