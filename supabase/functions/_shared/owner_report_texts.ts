// The weekly owner report's words, in the four launch languages.

import type { Language } from './bot_texts.ts';

export interface ReportTexts {
  title: string;
  bookings: string;
  revenue: string;
  total: string;
  /** Change label when last week had nothing and this week did. */
  newWord: string;
  button: string;
}

export const reportTexts: Record<Language, ReportTexts> = {
  uz: {
    title: 'Haftalik hisobot',
    bookings: 'Bronlar',
    revenue: 'Tushum',
    total: 'Jami',
    newWord: 'yangi',
    button: 'Maydon panelini ochish',
  },
  ru: {
    title: 'Недельный отчёт',
    bookings: 'Брони',
    revenue: 'Выручка',
    total: 'Итого',
    newWord: 'новое',
    button: 'Открыть панель площадки',
  },
  kk: {
    title: 'Апталық есеп',
    bookings: 'Брондар',
    revenue: 'Түсім',
    total: 'Барлығы',
    newWord: 'жаңа',
    button: 'Алаң панелін ашу',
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
