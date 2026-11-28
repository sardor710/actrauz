// Brings the hosted Supabase project up to date with this folder.
//
//   node scripts/deploy.mjs            everything, in order
//   node scripts/deploy.mjs db         migrations + seed
//   node scripts/deploy.mjs migrations migrations only; use this once owners
//                                      edit hours and prices, which the seed
//                                      resets for the sample venues
//   node scripts/deploy.mjs seed       seed only (re-dates the sample games)
//   node scripts/deploy.mjs functions  function secrets + the edge functions
//                                      (never arms the Monday owner reports)
//   node scripts/deploy.mjs jobs       ARMS the Monday owner reports: writes the
//                                      settings the job reads (app.job_settings),
//                                      after which every linked owner gets a
//                                      report each Monday. Only with the
//                                      founder's go. Never part of the default
//                                      run; needs the migrations, a previous
//                                      `functions` run and SUPABASE_ACCESS_TOKEN
//   node scripts/deploy.mjs jobs --disarm
//                                      removes those settings: no more reports
//   node scripts/deploy.mjs telegram   point the bot's webhook at the function
//   node scripts/deploy.mjs app        write app/env/dev.json for the Flutter app
//
// Reads supabase/.env (git-ignored). Needs no Docker.

import { randomBytes } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { loadEnv, repoDir, requireEnv, saveEnvValue, setFunctionSecrets, sql, step, supabase, supabaseDir, telegram } from './env.mjs';
import { jobSettingsAction, panelBaseUrl } from './panel-lib.mjs';

const only = process.argv.slice(2);
const wants = (name) => only.length === 0 || only.includes(name);
// 'arm' | 'disarm' | null: only an explicitly named `jobs` touches the report job.
const jobs = jobSettingsAction(only);

/** A SQL string literal that no content can break out of. */
const literal = (text) => {
  let tag = 'actra';
  while (text.includes(`$${tag}$`)) tag += 'x';
  return `$${tag}$${text}$${tag}$`;
};

const env = loadEnv();
requireEnv(env, ['SUPABASE_PROJECT_REF', 'SUPABASE_URL', 'SUPABASE_ANON_KEY']);
if (!env.SUPABASE_ACCESS_TOKEN) console.log('No SUPABASE_ACCESS_TOKEN in .env: relying on `npx supabase login` done on this PC.');
const url = env.SUPABASE_URL.replace(/\/+$/, '');

if (wants('functions')) {
  step('Linking to the project');
  await supabase(env, ['link', '--project-ref', env.SUPABASE_PROJECT_REF]);
}

if (wants('db') || only.includes('migrations')) {
  step('Applying migrations');
  // Over HTTPS rather than `supabase db push`, which needs the database port
  // (5432) and is blocked on some networks. Applied versions are recorded in
  // the same history table the CLI uses, so `db push` elsewhere agrees.
  await sql(
    env,
    `create schema if not exists supabase_migrations;
     create table if not exists supabase_migrations.schema_migrations (
       version text not null primary key, statements text[], name text);`,
    { write: true },
  );
  const applied = new Set((await sql(env, 'select version from supabase_migrations.schema_migrations')).map((r) => r.version));
  const dir = path.join(supabaseDir, 'migrations');
  const files = readdirSync(dir).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();
  for (const file of files) {
    const version = file.slice(0, file.indexOf('_'));
    const name = file.slice(file.indexOf('_') + 1, -'.sql'.length);
    if (applied.has(version)) {
      console.log(`  already applied  ${file}`);
      continue;
    }
    const body = readFileSync(path.join(dir, file), 'utf8');
    // The migration and its history row go in one explicit transaction: both
    // or neither, so a migration that fails half way leaves nothing behind.
    await sql(
      env,
      `begin;\n${body}\n;\ninsert into supabase_migrations.schema_migrations (version, name, statements)
       values (${literal(version)}, ${literal(name)}, array[${literal(body)}]);\ncommit;`,
      { write: true },
    );
    console.log(`  applied          ${file}`);
  }
}

if (wants('db') || wants('seed')) {
  step('Loading sample content (safe to repeat)');
  await sql(env, readFileSync(path.join(supabaseDir, 'seed.sql'), 'utf8'), { write: true });
  const [counts] = await sql(
    env,
    `select (select count(*) from public.venues) as venues, (select count(*) from public.courts) as courts,
            (select count(*) from public.games) as games, (select count(*) from public.bookings) as bookings`,
  );
  console.log(`  venues ${counts.venues}, courts ${counts.courts}, sample games ${counts.games}, their bookings ${counts.bookings}`);
}

if (wants('functions') || wants('telegram')) {
  requireEnv(env, ['TELEGRAM_BOT_TOKEN']);
  if (!env.TELEGRAM_WEBHOOK_SECRET) {
    env.TELEGRAM_WEBHOOK_SECRET = randomBytes(32).toString('hex');
    saveEnvValue('TELEGRAM_WEBHOOK_SECRET', env.TELEGRAM_WEBHOOK_SECRET);
    console.log('Generated TELEGRAM_WEBHOOK_SECRET and saved it to supabase/.env');
  }
}

if (wants('functions')) {
  // The Monday job sends it to owner-weekly-report, which compares it.
  if (!env.OWNER_REPORT_SECRET) {
    env.OWNER_REPORT_SECRET = randomBytes(32).toString('hex');
    saveEnvValue('OWNER_REPORT_SECRET', env.OWNER_REPORT_SECRET);
    console.log('Generated OWNER_REPORT_SECRET and saved it to supabase/.env');
  }
}

if (wants('functions')) {
  step('Setting function secrets');
  const bot = await telegram(env, 'getMe');
  console.log(`Bot: @${bot.username}`);

  // Without OWNER_PANEL_URL the bot shows no owner panel buttons; set it with
  // scripts/panel-url.mjs (or serve-panel.mjs), which also updates the bot.
  const panelUrl = env.OWNER_PANEL_URL ? panelBaseUrl(env.OWNER_PANEL_URL) : '';
  if (!panelUrl) console.log('No OWNER_PANEL_URL in .env: the bot offers no owner panel (set one with scripts/panel-url.mjs).');
  // Through a short-lived file, so the values never appear in a command line.
  await setFunctionSecrets(env, {
    TELEGRAM_BOT_TOKEN: env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_WEBHOOK_SECRET: env.TELEGRAM_WEBHOOK_SECRET,
    TELEGRAM_BOT_USERNAME: bot.username,
    OWNER_REPORT_SECRET: env.OWNER_REPORT_SECRET,
    ...(panelUrl ? { OWNER_PANEL_URL: panelUrl } : {}),
    ...(env.LOGIN_EMAIL_DOMAIN ? { LOGIN_EMAIL_DOMAIN: env.LOGIN_EMAIL_DOMAIN } : {}),
    // Function secrets may not start with SUPABASE_, hence the other name.
    ...(env.SUPABASE_SECRET_KEY ? { ACTRA_SECRET_KEY: env.SUPABASE_SECRET_KEY } : {}),
  });

  step('Deploying edge functions');
  // verify_jwt per function comes from config.toml (off for sign-in, the
  // webhook, the mini app sign-in and the report job; on for delete-account).
  await supabase(env, [
    'functions', 'deploy',
    'telegram-login', 'telegram-webhook', 'delete-account', 'telegram-webapp-login', 'owner-weekly-report',
    '--use-api', '--yes',
  ]);
}

if (jobs) {
  step(jobs === 'arm' ? 'Arming the Monday owner reports' : 'Disarming the Monday owner reports');
  // sql() goes through the Management API, which needs the token itself.
  requireEnv(env, ['SUPABASE_ACCESS_TOKEN']);
  const [table] = await sql(env, `select to_regclass('app.job_settings') is not null as present`);
  if (!table?.present) {
    throw new Error('app.job_settings does not exist yet: run `node scripts/deploy.mjs migrations` first');
  }
  if (jobs === 'disarm') {
    await sql(env, `delete from app.job_settings where key in ('owner_report_url', 'owner_report_secret')`, { write: true });
    console.log('  Removed owner_report_url and owner_report_secret: the Monday job now does nothing.');
  } else {
    // Generated by `functions`, which also gives it to the function; a new
    // one made here would not match the deployed function.
    if (!env.OWNER_REPORT_SECRET) throw new Error('No OWNER_REPORT_SECRET in .env: run `node scripts/deploy.mjs functions` first');
    const reportUrl = `${url}/functions/v1/owner-weekly-report`;
    await sql(
      env,
      `insert into app.job_settings (key, value) values
         ('owner_report_url', ${literal(reportUrl)}),
         ('owner_report_secret', ${literal(env.OWNER_REPORT_SECRET)})
       on conflict (key) do update set value = excluded.value`,
      { write: true },
    );
    console.log(`  owner_report_url = ${reportUrl}; owner_report_secret = the OWNER_REPORT_SECRET from .env`);
    console.log('  ARMED: every linked owner gets a report each Monday (04:00-18:00 UTC). Undo: node scripts/deploy.mjs jobs --disarm');
  }
}

if (wants('telegram')) {
  step('Pointing the bot at the webhook');
  const webhook = `${url}/functions/v1/telegram-webhook`;
  await telegram(env, 'setWebhook', {
    url: webhook,
    secret_token: env.TELEGRAM_WEBHOOK_SECRET,
    allowed_updates: ['message'],
    drop_pending_updates: true,
  });
  const info = await telegram(env, 'getWebhookInfo');
  console.log(`Webhook: ${info.url}`);
  console.log(`Pending updates: ${info.pending_update_count}; last error: ${info.last_error_message ?? 'none'}`);
  if (info.url !== webhook) throw new Error('Telegram did not accept the webhook URL');
}

if (wants('app')) {
  step('Writing app/env/dev.json');
  const file = path.join(repoDir, 'app', 'env', 'dev.json');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ SUPABASE_URL: url, SUPABASE_ANON_KEY: env.SUPABASE_ANON_KEY }, null, 2) + '\n');
  console.log(`Wrote ${file} (git-ignored). Run the app with --dart-define-from-file=env/dev.json`);
}

if (wants('functions') && !jobs) {
  console.log("\nMonday reports are NOT armed; run `node scripts/deploy.mjs jobs` only with the founder's go.");
}

console.log('\nDone.');
