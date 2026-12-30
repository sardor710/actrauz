// "Connect my venue": the bot asks an owner for the venue's name, city and
// phone number and sends the request to every Actra admin on Telegram.
// Free of any runtime, like login_core.ts.

import { botTexts, pickLanguage } from './bot_texts.ts';
import type { Language } from './bot_texts.ts';

export type VenueStep = 'name' | 'city' | 'phone' | 'sent';

export interface VenueRequest {
  id: string;
  telegram_user_id: number;
  chat_id: number;
  username: string | null;
  language: Language;
  /** The answer the bot is waiting for. */
  step: VenueStep;
  venue_name: string | null;
  city: string | null;
  phone: string | null;
}

export interface VenueRequestStore {
  /** A new request at step 'name', replacing this person's unfinished one. */
  start(row: Pick<VenueRequest, 'telegram_user_id' | 'chat_id' | 'username' | 'language'>): Promise<void>;
  findOpen(telegramUserId: number, sinceIso: string): Promise<VenueRequest | null>;
  /** Applies `patch` only while the step is `from`; the row afterwards, or null. */
  advance(id: string, from: VenueStep, patch: Partial<VenueRequest> & { sent_at?: string }): Promise<VenueRequest | null>;
  /** Drops this person's unfinished request. */
  cancel(telegramUserId: number): Promise<void>;
  countSent(telegramUserId: number, sinceIso: string): Promise<number>;
  /** Actra admins with a linked Telegram account. */
  admins(): Promise<{ chatId: number; language: Language }[]>;
}

export interface VenueDeps {
  venueRequests: VenueRequestStore;
  telegram: { sendMessage(chatId: number, text: string, replyMarkup?: unknown): Promise<void> };
  now(): Date;
}

const DAY_MS = 24 * 3600 * 1000;
export const MAX_REQUESTS_PER_DAY = 3;

const ago = (now: Date, days: number) => new Date(now.getTime() - days * DAY_MS).toISOString();
const removeKeyboard = { remove_keyboard: true };

/** "/venue", or the landing page's "/start venue" and "/start venue_uz": its language, '' for none; null for anything else. */
export function venueCommand(text: string | undefined): string | null {
  const match = /^\/(?:venue(?:@\w+)?|start\s+venue(?:_([a-z]{2}))?)\s*$/.exec(text ?? '');
  return match ? (match[1] ?? '') : null;
}

/** A phone number as people here type it: with a country code, or a local Uzbek or Kazakh one. */
export function venuePhone(raw: string | undefined): string | null {
  const text = (raw ?? '').trim();
  if (!/^[+\d\s().-]+$/.test(text)) return null;
  const digits = text.replace(/\D/g, '');
  if (!text.startsWith('+')) {
    if (digits.length === 9) return `+998${digits}`;
    if (digits.length === 10 && digits.startsWith('7')) return `+7${digits}`;
    if (digits.length === 11 && digits.startsWith('8')) return `+7${digits.slice(1)}`;
  }
  return digits.length >= 10 && digits.length <= 15 ? `+${digits}` : null;
}

const answer = (raw: string | undefined): string | null => {
  const text = (raw ?? '').replace(/\s+/g, ' ').trim();
  return text.length >= 2 && text.length <= 100 && !text.startsWith('/') ? text : null;
};

function ask(deps: VenueDeps, chatId: number, language: Language, step: VenueStep, text?: string): Promise<void> {
  const t = botTexts[language];
  if (step === 'city') {
    return deps.telegram.sendMessage(chatId, t.venueAskCity, {
      keyboard: t.venueCities.map((city) => [{ text: city }]),
      resize_keyboard: true,
      one_time_keyboard: true,
    });
  }
  if (step === 'phone') {
    return deps.telegram.sendMessage(chatId, text ?? t.venueAskPhone, {
      keyboard: [[{ text: t.venueSharePhone, request_contact: true }]],
      resize_keyboard: true,
      one_time_keyboard: true,
    });
  }
  return deps.telegram.sendMessage(chatId, t.venueAskName, removeKeyboard);
}

export async function startVenueRequest(
  deps: VenueDeps,
  from: { chatId: number; userId: number; username?: string; language: Language },
): Promise<void> {
  const now = deps.now();
  if ((await deps.venueRequests.countSent(from.userId, ago(now, 1))) >= MAX_REQUESTS_PER_DAY) {
    return deps.telegram.sendMessage(from.chatId, botTexts[from.language].venueTooMany, removeKeyboard);
  }
  await deps.venueRequests.start({
    telegram_user_id: from.userId,
    chat_id: from.chatId,
    username: from.username ?? null,
    language: from.language,
  });
  return ask(deps, from.chatId, from.language, 'name');
}

/** This person's unfinished request. Sign-in must not depend on it: null when the lookup fails. */
export async function openVenueRequest(deps: VenueDeps, userId: number): Promise<VenueRequest | null> {
  try {
    return await deps.venueRequests.findOpen(userId, ago(deps.now(), 1));
  } catch (error) {
    console.error('venue request lookup failed', error);
    return null;
  }
}

/** A sign-in begins: the next contact belongs to it. */
export async function dropVenueRequest(deps: VenueDeps, userId: number): Promise<void> {
  try {
    await deps.venueRequests.cancel(userId);
  } catch (error) {
    console.error('could not drop a venue request', error);
  }
}

/** The next message from someone with an unfinished request. */
export async function continueVenueRequest(
  deps: VenueDeps,
  request: VenueRequest,
  message: { text?: string; contact?: { phone_number: string } },
): Promise<void> {
  const { chat_id: chatId, language, step } = request;
  const t = botTexts[language];
  if (/^\/cancel(@\w+)?\s*$/.test(message.text ?? '')) {
    await deps.venueRequests.cancel(request.telegram_user_id);
    return deps.telegram.sendMessage(chatId, t.venueCancelled, removeKeyboard);
  }

  if (step === 'name' || step === 'city') {
    const value = answer(message.text);
    if (!value) return ask(deps, chatId, language, step);
    const next = step === 'name' ? 'city' : 'phone';
    const moved = await deps.venueRequests.advance(request.id, step, {
      step: next,
      ...(step === 'name' ? { venue_name: value } : { city: value }),
    });
    // Not moved: the same message was delivered twice and is already answered.
    return moved ? ask(deps, chatId, language, next) : undefined;
  }

  // Telegram sends a contact's number with its country code, sometimes without the "+".
  const phone = message.contact ? venuePhone(`+${message.contact.phone_number.replace(/\D/g, '')}`) : venuePhone(message.text);
  if (!phone) return ask(deps, chatId, language, 'phone', t.venueBadPhone);
  const done = await deps.venueRequests.advance(request.id, 'phone', { step: 'sent', phone, sent_at: deps.now().toISOString() });
  if (!done) return;
  await notifyAdmins(deps, done);
  return deps.telegram.sendMessage(chatId, t.venueThanks, removeKeyboard);
}

/** The request is already saved, so a failure here is logged and loses nothing. */
async function notifyAdmins(deps: VenueDeps, request: VenueRequest): Promise<void> {
  let reached = 0;
  try {
    for (const admin of await deps.venueRequests.admins()) {
      const t = botTexts[pickLanguage(admin.language)];
      const lines = [
        t.venueNew,
        '',
        `${t.venueName}: ${request.venue_name}`,
        `${t.venueCity}: ${request.city}`,
        `${t.venuePhone}: ${request.phone}`,
        ...(request.username ? [`Telegram: @${request.username}`] : []),
      ];
      try {
        await deps.telegram.sendMessage(admin.chatId, lines.join('\n'));
        reached++;
      } catch (error) {
        console.error('could not send a venue request to an admin', error);
      }
    }
  } catch (error) {
    console.error('could not read the admins', error);
  }
  if (!reached) console.error(`venue request ${request.id} reached no admin; it is in venue_requests`);
}
