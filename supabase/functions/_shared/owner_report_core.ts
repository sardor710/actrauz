// The weekly owner report (Monday message with last week's numbers per
// venue), free of any runtime: the database and Telegram arrive through
// `ReportDeps`, so this runs in the edge function and under `node --test`.

import { botTexts, pickLanguage } from './bot_texts.ts';
import type { Language } from './bot_texts.ts';
import { reportTexts } from './owner_report_texts.ts';

export type ReportVenue = {
  venue_id: string;
  name_uz: string | null;
  name_ru: string | null;
  name_kk: string | null;
  name_en: string | null;
  currency: 'UZS' | 'KZT';
  bookings: number;
  revenue: number;
  prev_bookings: number;
  prev_revenue: number;
};

export type ReportOwner = {
  owner_id: string;
  telegram_user_id: number;
  language: string | null;
  venues: ReportVenue[];
};

export type SendResult = { ok: true } | { ok: false; permanent: boolean; detail: string };

export interface ReportDeps {
  report(weekStart: string): Promise<ReportOwner[]>;
  /** True when this caller won the right to send this owner's report. */
  claim(ownerId: string, weekStart: string): Promise<boolean>;
  /** True when a 'sending' row moved to the given status. */
  finish(ownerId: string, weekStart: string, status: 'sent' | 'failed', detail?: string): Promise<boolean>;
  telegram: {
    /** An empty panelUrl means: no button. */
    sendReport(chatId: number, html: string, panelUrl: string, buttonText: string): Promise<SendResult>;
    setMenuButton(chatId: number, text: string, url: string): Promise<void>;
  };
  /** The owner panel's https address, or empty (see reportPanelUrl). */
  panelUrl: string;
  now(): Date;
}

/**
 * The panel address the report may link to: Telegram opens Mini Apps over
 * https only, so anything else (or nothing) means no button and no menu button.
 */
export function reportPanelUrl(raw: string | undefined): string {
  const url = (raw ?? '').trim();
  if (!url) return '';
  if (!url.toLowerCase().startsWith('https://')) {
    console.error('owner report: OWNER_PANEL_URL is not https; sending reports without the panel button');
    return '';
  }
  return url;
}

const THIN_SPACE = ' ';
const MINUS = '−';
const EN_DASH = '–';

/** '+12%', '−5%', the language's "new", or '–' when both weeks are empty. */
export function changeLabel(current: number, previous: number, language: Language): string {
  if (previous === 0) return current > 0 ? reportTexts[language].newWord : EN_DASH;
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct > 0) return `+${pct}%`;
  if (pct < 0) return `${MINUS}${Math.abs(pct)}%`;
  return '0%';
}

const money = (amount: number, currency: string) =>
  `${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, THIN_SPACE)} ${currency}`;

const escapeHtml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function venueName(v: ReportVenue, language: Language): string {
  const preferred = { uz: v.name_uz, ru: v.name_ru, kk: v.name_kk ?? v.name_ru, en: v.name_en }[language];
  return preferred ?? v.name_ru ?? v.name_en ?? v.name_uz ?? v.name_kk ?? '';
}

const pad = (n: number) => String(n).padStart(2, '0');
const dayText = (d: Date) => `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;

/** "23.11.2026 – 29.11.2026" for the week starting on the given Monday. */
function weekRange(weekStart: string): string {
  const start = new Date(`${weekStart}T00:00:00Z`);
  const end = new Date(start.getTime() + 6 * 86400000);
  return `${dayText(start)} ${EN_DASH} ${dayText(end)}`;
}

const figures = (
  t: (typeof reportTexts)[Language],
  language: Language,
  currency: string,
  cur: { bookings: number; revenue: number },
  prev: { bookings: number; revenue: number },
) =>
  `${t.bookings}: ${cur.bookings} (${changeLabel(cur.bookings, prev.bookings, language)})\n` +
  `${t.revenue}: ${money(cur.revenue, currency)} (${changeLabel(cur.revenue, prev.revenue, language)})`;

/** The report as Telegram HTML; venue names are escaped. */
export function formatOwnerReport(owner: ReportOwner, weekStart: string, language: Language): string {
  const t = reportTexts[language];
  const blocks = [`<b>${t.title}</b>\n${weekRange(weekStart)}`];

  for (const v of owner.venues) {
    blocks.push(
      `<b>${escapeHtml(venueName(v, language))}</b>\n` +
        figures(t, language, v.currency, v, { bookings: v.prev_bookings, revenue: v.prev_revenue }),
    );
  }

  // Money is never converted: one total per currency, only for several venues.
  if (owner.venues.length > 1) {
    const sums = new Map<string, { cur: { bookings: number; revenue: number }; prev: { bookings: number; revenue: number } }>();
    for (const v of owner.venues) {
      const s = sums.get(v.currency) ?? { cur: { bookings: 0, revenue: 0 }, prev: { bookings: 0, revenue: 0 } };
      s.cur.bookings += v.bookings;
      s.cur.revenue += v.revenue;
      s.prev.bookings += v.prev_bookings;
      s.prev.revenue += v.prev_revenue;
      sums.set(v.currency, s);
    }
    for (const [currency, s] of sums) {
      blocks.push(`<b>${t.total} · ${currency}</b>\n${figures(t, language, currency, s.cur, s.prev)}`);
    }
  }
  return blocks.join('\n\n');
}

/** Monday of the previous week on the UTC+5 wall clock, 'YYYY-MM-DD'. */
export function previousWeekStart(now: Date): string {
  const local = new Date(now.getTime() + 5 * 3600000);
  const sinceMonday = (local.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - sinceMonday - 7));
  return `${monday.getUTCFullYear()}-${pad(monday.getUTCMonth() + 1)}-${pad(monday.getUTCDate())}`;
}

export interface ReportOptions {
  weekStart?: string;
  onlyOwner?: string;
  dryRun?: boolean;
}

export interface ReportResult {
  sent: number;
  /**
   * Sent, but the log could not record it (finish failed twice). Logged
   * loudly: the row stays 'sending' and needs marking by hand.
   */
  sentUnconfirmed: number;
  failed: number;
  /** Not sent: already claimed by another run, or already done this week. */
  skipped: number;
  /** Not sent: a transient failure; a later run retries once the claim is stale. */
  retrying: number;
  previews?: string[];
}

/** Records a delivered report, trying twice; false when neither attempt moved the row. */
async function confirmSent(deps: ReportDeps, ownerId: string, weekStart: string): Promise<boolean> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      if (await deps.finish(ownerId, weekStart, 'sent')) return true;
      console.error(`owner report: finish('sent') moved no row (attempt ${attempt}):`, ownerId);
    } catch (e) {
      console.error(`owner report: finish('sent') failed (attempt ${attempt}):`, ownerId, e);
    }
  }
  return false;
}

export async function runOwnerReport(deps: ReportDeps, opts: ReportOptions): Promise<ReportResult> {
  const weekStart = opts.weekStart ?? previousWeekStart(deps.now());
  let owners = await deps.report(weekStart);
  if (opts.onlyOwner) owners = owners.filter((o) => o.owner_id === opts.onlyOwner);

  // The report row has no Telegram language_code, so: profile language, else Russian.
  const languageOf = (o: ReportOwner) => pickLanguage(o.language);

  if (opts.dryRun) {
    const previews = owners.map((o) => formatOwnerReport(o, weekStart, languageOf(o)));
    return { sent: 0, sentUnconfirmed: 0, failed: 0, skipped: 0, retrying: 0, previews };
  }

  const result: ReportResult = { sent: 0, sentUnconfirmed: 0, failed: 0, skipped: 0, retrying: 0 };
  for (const o of owners) {
    try {
      if (!(await deps.claim(o.owner_id, weekStart))) {
        result.skipped++;
        continue;
      }
      const language = languageOf(o);
      const sent = await deps.telegram.sendReport(
        o.telegram_user_id,
        formatOwnerReport(o, weekStart, language),
        deps.panelUrl,
        reportTexts[language].button,
      );
      if (!sent.ok) {
        if (sent.permanent) {
          await deps.finish(o.owner_id, weekStart, 'failed', sent.detail);
          result.failed++;
        } else {
          // Stays 'sending'; a later run reclaims it after the stale window.
          console.error('owner report transient failure:', o.owner_id, sent.detail);
          result.retrying++;
        }
        continue;
      }
      // Delivered: from here on nothing may lead to a second message. The claim
      // stays 'sending' if this fails, and the next runs would reclaim it after
      // 30 minutes, so say so loudly.
      if (await confirmSent(deps, o.owner_id, weekStart)) {
        result.sent++;
      } else {
        console.error(
          'OWNER REPORT SENT BUT NOT RECORDED: the log row stays sending and a run after 30 minutes may send it again;' +
            ' mark it sent by hand:',
          o.owner_id,
          weekStart,
        );
        result.sentUnconfirmed++;
      }
      if (deps.panelUrl) {
        // The same label as the bot's /panel menu button (login_core.ts).
        try {
          await deps.telegram.setMenuButton(o.telegram_user_id, botTexts[language].panelButton, deps.panelUrl);
        } catch (e) {
          console.error('owner report menu button failed:', o.owner_id, e);
        }
      }
    } catch (e) {
      console.error('owner report failed:', o.owner_id, e);
      result.retrying++;
    }
  }
  return result;
}
