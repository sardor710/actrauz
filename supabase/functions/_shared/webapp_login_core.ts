// Telegram Mini App sign-in, free of any runtime: Web Crypto only (Deno and
// Node >= 20), everything else arrives through `WebAppDeps`.
//
// The mini app sends Telegram's signed `initData`. If the signature is good
// and fresh, and the Telegram id belongs to a linked, not-deleted account
// that owns a venue, the owner gets the same one-time session hash the
// app's Telegram login returns. Anyone else is a visitor.

import { pickLanguage } from './bot_texts.ts';
import type { Language } from './bot_texts.ts';

export const INIT_DATA_MAX_AGE_SECONDS = 86400;
/** Clock skew tolerated for an auth_date in the future. */
export const INIT_DATA_MAX_FUTURE_SECONDS = 60;

export type InitDataUser = { id: number; language_code?: string; first_name?: string };

const encoder = new TextEncoder();

async function hmac(key: Uint8Array, message: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(message)));
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** Compares without stopping at the first differing character. */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * null when the hash is missing/wrong, auth_date is missing, older than max
 * age or more than a minute in the future, or user is absent.
 */
export async function verifyInitData(initData: string, botToken: string, now: Date): Promise<InitDataUser | null> {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');

  const check = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const secret = await hmac(encoder.encode('WebAppData'), botToken);
  const expected = toHex(await hmac(secret, check));
  if (!constantTimeEqual(expected, hash.toLowerCase())) return null;

  const authDate = Number(params.get('auth_date'));
  if (!params.get('auth_date') || !Number.isFinite(authDate)) return null;
  const age = Math.floor(now.getTime() / 1000) - authDate;
  if (age > INIT_DATA_MAX_AGE_SECONDS || age < -INIT_DATA_MAX_FUTURE_SECONDS) return null;

  const rawUser = params.get('user');
  if (!rawUser) return null;
  try {
    const user = JSON.parse(rawUser);
    return user && typeof user.id === 'number' ? (user as InitDataUser) : null;
  } catch {
    return null;
  }
}

export interface WebAppDeps {
  botToken: string;
  now(): Date;
  /** Account linked to this Telegram id that is not deleted: user id, phone, profile language, full name. */
  findByTelegram(telegramUserId: number): Promise<{ userId: string; phone: string; language: string | null; fullName: string | null } | null>;
  ownsVenue(userId: string): Promise<boolean>; // venue_owners row exists
  issueSessionToken(userId: string, phone: string): Promise<string>;
}

export type WebAppLoginResult =
  | { status: 'owner'; token_hash: string; language: Language; full_name: string | null }
  | { status: 'visitor'; language: Language } // not linked, deleted, or no venue
  | { status: 'invalid' }; // bad / stale initData

/** Profile language, else the Telegram language_code, else ru. */
export async function webAppLogin(deps: WebAppDeps, initData: string): Promise<WebAppLoginResult> {
  const tg = await verifyInitData(initData, deps.botToken, deps.now());
  if (!tg) return { status: 'invalid' };

  const account = await deps.findByTelegram(tg.id);
  const language = pickLanguage(account?.language ?? tg.language_code);
  if (!account || !(await deps.ownsVenue(account.userId))) return { status: 'visitor', language };

  return {
    status: 'owner',
    token_hash: await deps.issueSessionToken(account.userId, account.phone),
    language,
    full_name: account.fullName,
  };
}
