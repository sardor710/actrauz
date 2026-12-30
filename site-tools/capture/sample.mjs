// What the capture types into the app, per language. All of it is made up.
// The venue phone numbers and everything else on screen come from the app's
// own sample data (app/lib/data/sample/).

/** Monday 09:10 in Tashkent and Almaty: a whole week lies ahead. */
export const START = '2027-04-05T04:10:00Z';
/** The Sunday evening after it, when the week's figures are in. */
export const WEEK_END = '2027-04-11T18:30:00Z';
/** 09:40 on the sample cup's first day: quarter-finals played, semi-finals next. */
export const MATCH_DAY = '2027-04-17T04:40:00Z';

const TASHKENT = { city: 'tashkent', venue: 'v1', court: 'v1c1', game: 'g1', request: 'rq2', tournament: 't1' };
const ALMATY = { city: 'almaty', venue: 'v4', court: 'v4c1', game: 'g5', request: 'rq3', tournament: 't3' };

export const LANGS = {
  uz: {
    ...TASHKENT,
    courtName: 'Kort 1',
    me: 'Anvar',
    walkIn: 'Dilshod',
    guests: ['Jasur', 'Malika', 'Sardor', 'Nigora', 'Bobur', 'Kamola', 'Otabek', 'Zarina'],
  },
  ru: {
    ...TASHKENT,
    courtName: 'Корт 1',
    me: 'Анвар',
    walkIn: 'Дмитрий',
    guests: ['Тимур', 'Диана', 'Сергей', 'Малика', 'Алишер', 'Камила', 'Игорь', 'Зарина'],
  },
  // Kazakh is shown in Almaty, with prices in tenge.
  kk: {
    ...ALMATY,
    courtName: 'Падел корты',
    me: 'Нұрбол',
    walkIn: 'Нұрлан',
    guests: ['Ерлан', 'Дана', 'Санжар', 'Мадина', 'Әсет', 'Айгүл', 'Бауыржан', 'Жанар'],
  },
  en: {
    ...TASHKENT,
    courtName: 'Court 1',
    me: 'Anvar',
    walkIn: 'David',
    guests: ['Timur', 'Diana', 'James', 'Malika', 'Alisher', 'Kamila', 'Peter', 'Zarina'],
  },
};

/**
 * The owner's week: [day, start, slots]. Day 0 is Monday. Monday 19:00 stays
 * free for the walk-in, and Tuesday 19:00 (17:30 in Almaty) is a sample game.
 */
export const WEEK = [
  [0, '10:00'], [0, '11:30'], [0, '17:30'], [0, '20:30'],
  [1, '08:30'], [1, '11:30'], [1, '16:00'], [1, '20:30'],
  [2, '07:00'], [2, '10:00'], [2, '14:30'], [2, '19:00'], [2, '20:30'],
  [3, '08:30'], [3, '13:00'], [3, '17:30'], [3, '19:00'],
  [4, '10:00'], [4, '16:00'], [4, '17:30'], [4, '19:00'], [4, '20:30'],
  [5, '08:30'], [5, '10:00'], [5, '11:30'], [5, '14:30'], [5, '16:00'], [5, '17:30'], [5, '19:00'],
  [6, '10:00'], [6, '11:30'], [6, '13:00'], [6, '16:00'], [6, '17:30'],
];
/** Booked by players in the app after the calendar screens are taken. */
export const APP_WEEK = [
  [1, '10:00'], [1, '13:00'], [2, '11:30'], [2, '16:00'], [3, '11:30'], [3, '14:30'],
  [4, '08:30'], [4, '13:00'], [5, '13:00'], [5, '20:30'], [6, '14:30'], [6, '19:00'],
];
/** Closed by the owner, so the calendar shows all three states. */
export const BLOCKED = [3, '10:00'];

/**
 * The sample data has no Kazakh for venues, tournaments and banners and falls
 * back to Russian. The demo player is an admin, so the capture enters the
 * Kazakh texts in the app's own admin screens. The
 * keys of `courts` and `categories` are the Russian names they replace.
 */
export const KAZAKH = {
  banner: {
    title: 'Онлайн брондаңыз, төлемді орнында жасаңыз',
    subtitle: 'Бос уақыт бірден көрінеді',
  },
  venues: {
    // Seen behind the score sheet; its court names are the same in Kazakh.
    v1: {
      description: 'Панорамалық әйнегі мен кәсіби жарығы бар екі жабық падел корты.',
      address: 'Боғышамол көшесі, 12',
      district: 'Юнусабад ауданы',
      courts: {},
    },
    v4: {
      description: 'Таулар көрінетін падел және теннис корттары.',
      address: 'Тимирязев көшесі, 42',
      district: 'Бостандық ауданы',
      courts: { 'Падел-корт': 'Падел корты', 'Теннисный корт': 'Теннис корты' },
    },
    v5: {
      description: 'Футбол мен волейболға арналған жабық зал. Жексенбі — демалыс күні.',
      address: 'Достық даңғылы, 210',
      district: 'Медеу ауданы',
      courts: { 'Футбольный зал': 'Футбол залы', 'Волейбольный зал': 'Волейбол залы' },
    },
  },
  tournaments: {
    t3: {
      title: 'Алматы ашық теннис турнирі',
      categories: { 'Открытая, одиночный': 'Ашық, жеке', 'Мужчины, одиночный': 'Ерлер, жеке' },
    },
    t1: {
      title: 'Ташкент падел кубогы',
      categories: { 'Открытые пары': 'Ашық жұптар', 'Мужские пары': 'Ерлер жұптары', 'Смешанные пары': 'Аралас жұптар' },
    },
  },
};
