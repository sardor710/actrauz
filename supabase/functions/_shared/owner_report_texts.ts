// The weekly owner report's words, in the four launch languages.

import type { Language } from './bot_texts.ts';

export interface ReportTexts {
  title: string;
  bookings: string;
  revenue: string;
  total: string;
  /** Change label when last week had nothing and this week did. */
  newWord: string;
  /** The report's inline button (the menu button uses botTexts.panelButton). */
  button: string;
}

export const reportTexts: Record<Language, ReportTexts> = {
  uz: {
    title: 'Haftalik hisobot',
    bookings: 'Bronlar',
    revenue: 'Tushum',
    total: 'Jami',
    newWord: 'yangi',
    button: 'Maydon egasi panelini ochish',
  },
  ru: {
    title: 'Недельный отчёт',
    bookings: 'Брони',
    revenue: 'Выручка',
    total: 'Итого',
    newWord: 'впервые',
    button: 'Открыть панель площадки',
  },
  kk: {
    title: 'Апталық есеп',
    bookings: 'Брондаулар',
    revenue: 'Түсім',
    total: 'Барлығы',
    newWord: 'жаңа',
    button: 'Нысан иесінің панелін ашу',
  },
  en: {
    title: 'Weekly report',
    bookings: 'Bookings',
    revenue: 'Revenue',
    total: 'Total',
    newWord: 'new',
    button: 'Open venue panel',
  },
};
