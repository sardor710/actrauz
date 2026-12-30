// Connects the sign-in logic to the real world: the database and auth
// through supabase-js with the service role, and the Telegram Bot API.
// Deno-only; the logic it serves is in login_core.ts and
// delete_account_core.ts.

import { createClient } from 'npm:@supabase/supabase-js@2';
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { authUserFor } from './login_core.ts';
import type { AuthAccounts, Deps, LoginToken, TokenStatus } from './login_core.ts';
import { closedAuthUser } from './delete_account_core.ts';
import type { DeleteDeps } from './delete_account_core.ts';
import { pickLanguage } from './bot_texts.ts';
import type { Language } from './bot_texts.ts';
import type { VenueRequest } from './venue_request_core.ts';
import type { WebAppDeps } from './webapp_login_core.ts';
import { reportPanelUrl } from './owner_report_core.ts';
import type { ReportDeps, ReportOwner, SendResult } from './owner_report_core.ts';

const env = (name: string): string => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Function secret ${name} is not set`);
  return value;
};

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/**
 * Supabase issues sessions for an e-mail or a phone with an SMS provider.
 * Actra verifies the phone through Telegram instead, so each account gets a
 * private placeholder address derived from its number. No mail is ever sent
 * to it. By default it sits under this project's own host name, which
 * resolves (so address validation accepts it) and has no mailbox. Closed
 * (deleted) accounts are renamed under the same domain.
 */
const loginDomain = () => Deno.env.get('LOGIN_EMAIL_DOMAIN') || new URL(env('SUPABASE_URL')).hostname;

const loginEmail = (phone: string) => `${phone.replace(/\D/g, '')}@${loginDomain()}`;

const must = <T>(result: { data: T; error: { message: string } | null }): T => {
  if (result.error) throw new Error(result.error.message);
  return result.data;
};

function adminClient(): SupabaseClient {
  // The project's secret key when it was set as a function secret (new-style
  // sb_secret_ keys), else the service-role key every function is given.
  const adminKey = Deno.env.get('ACTRA_SECRET_KEY') || env('SUPABASE_SERVICE_ROLE_KEY');
  return createClient(env('SUPABASE_URL'), adminKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Renames (on the sign-in domain) and bans the auth user (delete_account_core.ts). */
const closeAuthUser = (admin: SupabaseClient) => async (userId: string) => {
  const { error } = await admin.auth.admin.updateUserById(userId, closedAuthUser(userId, loginDomain()));
  if (error) throw new Error(error.message);
};

/** A single-use magic-link hash the app exchanges for a session. */
const issueSessionToken = (admin: SupabaseClient) => async (userId: string, phone: string) => {
  // The address the account was created with, even if the default
  // domain has changed since.
  const account = await admin.auth.admin.getUserById(userId);
  const email = account.data?.user?.email ?? loginEmail(phone);
  const link = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  const hash = link.data?.properties?.hashed_token;
  if (!hash) throw new Error(link.error?.message ?? 'could not issue a session');
  return hash;
};

/**
 * The account linked to a Telegram id, unless it was deleted. The owner rule
 * (linked, not deleted, has a venue_owners row) is this plus ownsVenue.
 */
export const findByTelegram = (admin: SupabaseClient) => async (telegramUserId: number) => {
  const row = must(
    await admin
      .from('profile_contacts')
      .select('user_id, phone, profiles!inner(language, full_name, deleted_at)')
      .eq('telegram_user_id', telegramUserId)
      .is('profiles.deleted_at', null)
      .maybeSingle(),
  ) as { user_id: string; phone: string | null; profiles: { language: string | null; full_name: string | null } } | null;
  if (!row || !row.phone) return null;
  return { userId: row.user_id, phone: row.phone, language: row.profiles.language, fullName: row.profiles.full_name };
};

/** True when the user has a venue_owners row. */
export const ownsVenue = (admin: SupabaseClient) => async (userId: string) => {
  const { count, error } = await admin.from('venue_owners').select('venue_id', { count: 'exact', head: true }).eq('user_id', userId);
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
};

/** The telegram-webapp-login function's deps. */
export function makeWebAppDeps(): WebAppDeps {
  const admin = adminClient();
  return {
    botToken: env('TELEGRAM_BOT_TOKEN'),
    now: () => new Date(),
    findByTelegram: findByTelegram(admin),
    ownsVenue: ownsVenue(admin),
    issueSessionToken: issueSessionToken(admin),
  };
}

/** The owner panel's address (OWNER_PANEL_URL); empty when unset. */
const ownerPanelUrl = () => Deno.env.get('OWNER_PANEL_URL') ?? '';

/**
 * setChatMenuButton: a Mini App button for one chat, used by the bot's /panel
 * and the weekly report alike (callers pass botTexts[language].panelButton).
 * Throws when Telegram refuses.
 */
const setChatMenuButton = (botToken: string) => async (chatId: number, text: string, url: string) => {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/setChatMenuButton`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, menu_button: { type: 'web_app', text, web_app: { url } } }),
  });
  if (!res.ok) throw new Error(`Telegram setChatMenuButton failed: ${res.status} ${(await res.text()).slice(0, 500)}`);
};

export function makeDeps(): Deps {
  const admin = adminClient();
  const botToken = env('TELEGRAM_BOT_TOKEN');
  const findAccount = findByTelegram(admin);
  const hasVenue = ownsVenue(admin);

  const authAccounts: AuthAccounts = {
    create: async (email, phone) => {
      const created = await admin.auth.admin.createUser({ email, email_confirm: true, app_metadata: { phone } });
      return { userId: created.data?.user?.id, error: created.error?.message };
    },
    findByEmail: async (email) => {
      const existing = await admin.auth.admin.generateLink({ type: 'magiclink', email });
      return { userId: existing.data?.user?.id, error: existing.error?.message };
    },
    isDeleted: async (userId) =>
      (must(await admin.from('profiles').select('deleted_at').eq('id', userId).maybeSingle()) as { deleted_at: string | null } | null)
        ?.deleted_at != null,
    close: closeAuthUser(admin),
  };

  /** A Telegram account points at one Actra account at a time. */
  const linkTelegram = async (userId: string, telegramUserId: number) => {
    must(await admin.from('profile_contacts').update({ telegram_user_id: null }).eq('telegram_user_id', telegramUserId).neq('user_id', userId));
    must(await admin.from('profile_contacts').update({ telegram_user_id: telegramUserId }).eq('user_id', userId));
  };

  return {
    botUsername: env('TELEGRAM_BOT_USERNAME'),
    now: () => new Date(),
    randomToken: () => base64url(crypto.getRandomValues(new Uint8Array(24))),
    sha256: async (text) => {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    },

    tokens: {
      insert: async (row: LoginToken) => void must(await admin.from('login_tokens').insert(row)),
      get: async (token: string) =>
        must(await admin.from('login_tokens').select('*').eq('token', token).maybeSingle()) as LoginToken | null,
      transition: async (token: string, from: TokenStatus[], patch: Partial<LoginToken>) => {
        const rows = must(await admin.from('login_tokens').update(patch).eq('token', token).in('status', from).select('token'));
        return (rows ?? []).length > 0;
      },
      findAwaiting: async (telegramUserId: number, nowIso: string) =>
        must(
          await admin
            .from('login_tokens')
            .select('*')
            .eq('telegram_user_id', telegramUserId)
            .eq('status', 'awaiting_contact')
            .gt('expires_at', nowIso)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
        ) as LoginToken | null,
      purgeExpired: async (beforeIso: string) => void must(await admin.from('login_tokens').delete().lt('expires_at', beforeIso)),
    },

    users: {
      findByPhone: async (phone: string) => {
        const row = must(await admin.from('profile_contacts').select('user_id').eq('phone', phone).maybeSingle());
        return row ? { userId: row.user_id as string } : null;
      },

      create: async (phone: string, telegramUserId: number | null, language: Language) => {
        // Picks up an auth user an earlier attempt left behind, unless its
        // account was deleted (login_core.ts authUserFor).
        const userId = await authUserFor(authAccounts, loginEmail(phone), phone);
        must(await admin.from('profiles').upsert({ id: userId, language }, { onConflict: 'id', ignoreDuplicates: true }));
        must(await admin.from('profile_contacts').upsert({ user_id: userId, phone }, { onConflict: 'user_id' }));
        if (telegramUserId !== null) await linkTelegram(userId, telegramUserId);
        return { userId };
      },

      linkTelegram,

      issueSessionToken: issueSessionToken(admin),
    },

    telegram: {
      sendMessage: async (chatId: number, text: string, replyMarkup?: unknown) => {
        const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text, reply_markup: replyMarkup }),
        });
        if (!res.ok) throw new Error(`Telegram sendMessage failed: ${res.status} ${await res.text()}`);
      },
      setMenuButton: setChatMenuButton(botToken),
    },
    // The owner rule lives in findByTelegram + ownsVenue only.
    owners: {
      byTelegram: async (telegramUserId: number) => {
        const account = await findAccount(telegramUserId);
        return account && (await hasVenue(account.userId)) ? { language: account.language } : null;
      },
    },
    venueRequests: {
      start: async (row) => {
        must(await admin.from('venue_requests').delete().eq('telegram_user_id', row.telegram_user_id).neq('step', 'sent'));
        must(await admin.from('venue_requests').insert(row));
      },
      findOpen: async (telegramUserId, sinceIso) =>
        must(
          await admin
            .from('venue_requests')
            .select('*')
            .eq('telegram_user_id', telegramUserId)
            .neq('step', 'sent')
            .gt('updated_at', sinceIso)
            .maybeSingle(),
        ) as VenueRequest | null,
      advance: async (id, from, patch) =>
        must(
          await admin
            .from('venue_requests')
            .update({ ...patch, updated_at: new Date().toISOString() })
            .eq('id', id)
            .eq('step', from)
            .select('*')
            .maybeSingle(),
        ) as VenueRequest | null,
      cancel: async (telegramUserId) =>
        void must(await admin.from('venue_requests').delete().eq('telegram_user_id', telegramUserId).neq('step', 'sent')),
      countSent: async (telegramUserId, sinceIso) => {
        const { count, error } = await admin
          .from('venue_requests')
          .select('id', { count: 'exact', head: true })
          .eq('telegram_user_id', telegramUserId)
          .eq('step', 'sent')
          .gt('sent_at', sinceIso);
        if (error) throw new Error(error.message);
        return count ?? 0;
      },
      admins: async () => {
        const ids = (must(await admin.from('app_admins').select('user_id')) ?? []).map((r) => r.user_id as string);
        const rows = must(
          await admin
            .from('profile_contacts')
            .select('telegram_user_id, profiles!inner(language, deleted_at)')
            .in('user_id', ids)
            .not('telegram_user_id', 'is', null)
            .is('profiles.deleted_at', null),
        ) as unknown as { telegram_user_id: number; profiles: { language: string | null } }[];
        // A private chat with the bot has the person's own id.
        return rows.map((r) => ({ chatId: r.telegram_user_id, language: pickLanguage(r.profiles.language) }));
      },
    },
    // Empty: no /panel button and no owner menu button.
    panelUrl: ownerPanelUrl(),
  };
}

/** The delete-account function's deps: the database and auth with the service role. */
export function makeDeleteDeps(): DeleteDeps {
  const admin = adminClient();
  return {
    userIdFromToken: async (token) => {
      const { data, error } = await admin.auth.getUser(token);
      return error ? null : (data.user?.id ?? null);
    },
    // A refusal arrives as the exception's message ('admin_account').
    scrub: async (userId) => void must(await admin.rpc('delete_account_service', { p_user: userId })),
    closeAuthUser: closeAuthUser(admin),
  };
}

/** The owner-weekly-report function's deps: the report RPCs and the Bot API. */
export function makeReportDeps(): ReportDeps {
  const admin = adminClient();
  const botToken = env('TELEGRAM_BOT_TOKEN');

  const call = async (method: string, payload: unknown): Promise<SendResult> => {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) return { ok: true };
    const text = await res.text();
    // The user blocked the bot or never opened it: retrying will not help.
    const permanent = res.status === 403 || (res.status === 400 && /chat not found/i.test(text));
    return { ok: false, permanent, detail: `${res.status} ${text}`.slice(0, 500) };
  };

  return {
    report: async (weekStart) => (must(await admin.rpc('owner_weekly_report_service', { p_week_start: weekStart })) ?? []) as ReportOwner[],
    claim: async (ownerId, weekStart) =>
      must(await admin.rpc('owner_report_claim_service', { p_owner: ownerId, p_week_start: weekStart })) === true,
    finish: async (ownerId, weekStart, status, detail) =>
      must(
        await admin.rpc('owner_report_finish_service', { p_owner: ownerId, p_week_start: weekStart, p_status: status, p_detail: detail ?? null }),
      ) === true,
    telegram: {
      sendReport: (chatId, html, panelUrl, buttonText) =>
        call('sendMessage', {
          chat_id: chatId,
          text: html,
          parse_mode: 'HTML',
          link_preview_options: { is_disabled: true },
          reply_markup: panelUrl ? { inline_keyboard: [[{ text: buttonText, web_app: { url: panelUrl } }]] } : undefined,
        }),
      setMenuButton: setChatMenuButton(botToken),
    },
    // Empty or not https: the report is still sent, without the button or the
    // menu button (one log line, reportPanelUrl).
    panelUrl: reportPanelUrl(ownerPanelUrl()),
    now: () => new Date(),
  };
}
