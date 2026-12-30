// Everything the bot says, in the four launch languages.

export type Language = 'uz' | 'ru' | 'kk' | 'en';

export const languages: Language[] = ['uz', 'ru', 'kk', 'en'];

/** A supported language, defaulting to Russian (product spec §3). */
export function pickLanguage(code: string | null | undefined): Language {
  const short = (code ?? '').toLowerCase().slice(0, 2);
  return (languages as string[]).includes(short) ? (short as Language) : 'ru';
}

export interface BotTexts {
  /** Sent after "/start <token>", above the share button. */
  askContact: string;
  shareButton: string;
  done: string;
  ownNumberOnly: string;
  linkExpired: string;
  openApp: string;
  /** /panel (and a bare /start) for a venue owner, above the panel button. */
  panelIntroOwner: string;
  /** /panel for everyone else: the button opens the Actra landing page. */
  panelIntroVisitor: string;
  /** The owner's inline button and menu button (also set by the weekly report). */
  panelButton: string;
  /** The inline button under panelIntroVisitor: opens the Actra landing page. */
  visitorButton: string;
  /** The /panel entry in the bot's command menu (setMyCommands: 1-256 characters). */
  panelCommand: string;
  /** "Connect my venue" (venue_request_core.ts): the three questions and what follows. */
  venueAskName: string;
  venueAskCity: string;
  /** The city buttons; any other city can be typed. */
  venueCities: string[];
  venueAskPhone: string;
  venueSharePhone: string;
  venueBadPhone: string;
  venueThanks: string;
  venueTooMany: string;
  venueCancelled: string;
  /** The message to the admins: its first line and the labels. */
  venueNew: string;
  venueName: string;
  venueCity: string;
  venuePhone: string;
}

export const botTexts: Record<Language, BotTexts> = {
  uz: {
    askContact:
      'Actra ilovasiga kirish uchun telefon raqamingizni yuboring.\n\n' +
      'Faqat kirishni oʻzingiz hozirgina ilovada boshlagan boʻlsangiz davom eting. ' +
      'Agar bu havolani sizga boshqa kishi yuborgan boʻlsa, raqamingizni yubormang.',
    shareButton: '📱 Telefon raqamimni yuborish',
    done: 'Tayyor! Actra ilovasiga qayting — siz tizimga kirdingiz.',
    ownNumberOnly: 'Iltimos, pastdagi tugma orqali oʻz raqamingizni yuboring. Boshqa kontakt qabul qilinmaydi.',
    linkExpired: 'Bu havola eskirgan. Actra ilovasida “Telegram orqali davom etish” tugmasini qayta bosing.',
    openApp: 'Bu Actra ilovasiga kirish boti. Ilovani oching va “Telegram orqali davom etish” tugmasini bosing.\n\nMaydon egasimisiz? Maydoningizni ulash uchun /venue buyrugʻini yuboring.',
    panelIntroOwner: 'Maydon egasi paneli tayyor: bronlar, taqvim va hisobotlar bir joyda. Ochish uchun pastdagi tugmani bosing.',
    panelIntroVisitor: 'Bu Actra — sport maydonlarini bron qilish ilovasi. Pastdagi tugma orqali u haqida bilib oling.',
    panelButton: 'Maydon egasi paneli',
    visitorButton: "Actra'ni ochish",
    panelCommand: 'Maydon egasi paneli: bronlar, taqvim, hisobotlar',
    venueAskName: 'Maydoningizni Actraga ulaymiz. Uchta qisqa savol bor. Bekor qilish: /cancel\n\nMaydoningiz nomi nima?',
    venueAskCity: 'Maydon qaysi shaharda? Tugmani bosing yoki shahar nomini yozing.',
    venueCities: ['Toshkent', 'Almati', 'Astana'],
    venueAskPhone: 'Siz bilan bogʻlanish uchun telefon raqamingizni yuboring: tugmani bosing yoki raqamni yozing. Uni faqat Actra administratorlari koʻradi.',
    venueSharePhone: '📱 Telefon raqamimni yuborish',
    venueBadPhone: 'Bu telefon raqamiga oʻxshamaydi. Tugmani bosing yoki raqamni toʻliq yozing, masalan +998 90 123 45 67.',
    venueThanks: 'Rahmat! Soʻrovingiz yuborildi. Actra siz bilan bogʻlanadi.',
    venueTooMany: 'Soʻrovlaringiz bizga yetib kelgan. Actra siz bilan bogʻlanadi.',
    venueCancelled: 'Bekor qilindi. Qayta boshlash uchun /venue buyrugʻini yuboring.',
    venueNew: '🏟 Maydonni ulash uchun yangi soʻrov',
    venueName: 'Maydon',
    venueCity: 'Shahar',
    venuePhone: 'Telefon',
  },
  ru: {
    askContact:
      'Чтобы войти в Actra, отправьте свой номер телефона.\n\n' +
      'Продолжайте, только если вы сами только что начали вход в приложении. ' +
      'Если эту ссылку вам прислал кто-то другой, не отправляйте номер.',
    shareButton: '📱 Отправить мой номер',
    done: 'Готово! Вернитесь в приложение Actra — вы вошли.',
    ownNumberOnly: 'Пожалуйста, отправьте свой номер кнопкой ниже. Чужой контакт не подойдёт.',
    linkExpired: 'Эта ссылка устарела. Нажмите «Продолжить через Telegram» в приложении Actra ещё раз.',
    openApp: 'Это бот для входа в Actra. Откройте приложение и нажмите «Продолжить через Telegram».\n\nВы владелец площадки? Чтобы подключить её, отправьте /venue.',
    panelIntroOwner: 'Панель владельца готова: брони, календарь и отчёты в одном месте. Нажмите кнопку ниже, чтобы открыть.',
    panelIntroVisitor: 'Это Actra — приложение для бронирования спортивных площадок. Нажмите кнопку ниже, чтобы узнать подробнее.',
    panelButton: 'Панель владельца',
    visitorButton: 'Открыть Actra',
    panelCommand: 'Панель владельца: брони, календарь, отчёты',
    venueAskName: 'Подключим вашу площадку к Actra. Это три коротких вопроса. Отменить: /cancel\n\nКак называется ваша площадка?',
    venueAskCity: 'В каком городе площадка? Нажмите кнопку или напишите город.',
    venueCities: ['Ташкент', 'Алматы', 'Астана'],
    venueAskPhone: 'Отправьте номер телефона для связи: нажмите кнопку или напишите номер. Его увидят только администраторы Actra.',
    venueSharePhone: '📱 Отправить мой номер',
    venueBadPhone: 'Это не похоже на номер телефона. Нажмите кнопку или напишите номер полностью, например +998 90 123 45 67.',
    venueThanks: 'Спасибо! Заявка отправлена. Actra свяжется с вами.',
    venueTooMany: 'Ваши заявки уже у нас. Actra свяжется с вами.',
    venueCancelled: 'Отменено. Чтобы начать заново, отправьте /venue.',
    venueNew: '🏟 Новая заявка на подключение площадки',
    venueName: 'Площадка',
    venueCity: 'Город',
    venuePhone: 'Телефон',
  },
  kk: {
    askContact:
      'Actra қолданбасына кіру үшін телефон нөміріңізді жіберіңіз.\n\n' +
      'Кіруді қолданбада дәл қазір өзіңіз бастаған болсаңыз ғана жалғастырыңыз. ' +
      'Бұл сілтемені сізге басқа адам жіберген болса, нөміріңізді жібермеңіз.',
    shareButton: '📱 Нөмірімді жіберу',
    done: 'Дайын! Actra қолданбасына оралыңыз — сіз жүйеге кірдіңіз.',
    ownNumberOnly: 'Өтінеміз, төмендегі түймені басып, өз нөміріңізді жіберіңіз. Басқа адамның контактісі қабылданбайды.',
    linkExpired: 'Бұл сілтеменің мерзімі өтті. Actra қолданбасында «Telegram арқылы жалғастыру» түймесін қайта басыңыз.',
    openApp: 'Бұл Actra қолданбасына кіруге арналған бот. Қолданбаны ашып, «Telegram арқылы жалғастыру» түймесін басыңыз.\n\nНысан иесісіз бе? Нысаныңызды қосу үшін /venue жіберіңіз.',
    panelIntroOwner: 'Нысан иесінің панелі дайын: брондаулар, күнтізбе және есептер бір жерде. Ашу үшін төмендегі түймені басыңыз.',
    panelIntroVisitor: 'Бұл Actra — спорт нысандарын брондауға арналған қолданба. Толығырақ білу үшін төмендегі түймені басыңыз.',
    panelButton: 'Нысан иесінің панелі',
    visitorButton: 'Actra-ны ашу',
    panelCommand: 'Нысан иесінің панелі: брондаулар, күнтізбе, есептер',
    venueAskName: 'Нысаныңызды Actra-ға қосамыз. Үш қысқа сұрақ бар. Бас тарту: /cancel\n\nНысаныңыздың атауы қандай?',
    venueAskCity: 'Нысан қай қалада? Түймені басыңыз немесе қаланы жазыңыз.',
    venueCities: ['Ташкент', 'Алматы', 'Астана'],
    venueAskPhone: 'Байланысу үшін телефон нөміріңізді жіберіңіз: түймені басыңыз немесе нөмірді жазыңыз. Оны тек Actra әкімшілері көреді.',
    venueSharePhone: '📱 Нөмірімді жіберу',
    venueBadPhone: 'Бұл телефон нөміріне ұқсамайды. Түймені басыңыз немесе нөмірді толық жазыңыз, мысалы +7 701 123 45 67.',
    venueThanks: 'Рақмет! Өтініміңіз жіберілді. Actra сізбен байланысады.',
    venueTooMany: 'Өтінімдеріңіз бізге келіп түсті. Actra сізбен байланысады.',
    venueCancelled: 'Бас тартылды. Қайта бастау үшін /venue жіберіңіз.',
    venueNew: '🏟 Нысанды қосуға жаңа өтінім',
    venueName: 'Нысан',
    venueCity: 'Қала',
    venuePhone: 'Телефон',
  },
  en: {
    askContact:
      'To sign in to Actra, share your phone number.\n\n' +
      'Continue only if you started this sign-in in the app yourself just now. ' +
      'If someone else sent you this link, do not share your number.',
    shareButton: '📱 Share my phone number',
    done: 'Done! Go back to the Actra app — you are signed in.',
    ownNumberOnly: 'Please share your own number with the button below. Another contact will not work.',
    linkExpired: 'This link has expired. Tap “Continue with Telegram” in the Actra app again.',
    openApp: 'This bot signs you in to Actra. Open the app and tap “Continue with Telegram”.\n\nOwn a venue? Send /venue to connect it.',
    panelIntroOwner: 'Your owner panel is ready: bookings, calendar and reports in one place. Tap the button below to open it.',
    panelIntroVisitor: 'This is Actra, an app for booking sports venues. Tap the button below to learn more.',
    panelButton: 'Owner panel',
    visitorButton: 'Open Actra',
    panelCommand: 'Owner panel: bookings, calendar, reports',
    venueAskName: 'Let’s connect your venue to Actra. Three short questions. To stop: /cancel\n\nWhat is your venue called?',
    venueAskCity: 'Which city is it in? Tap a button or type the city.',
    venueCities: ['Tashkent', 'Almaty', 'Astana'],
    venueAskPhone: 'Send a phone number we can reach you on: tap the button or type it. Only Actra administrators will see it.',
    venueSharePhone: '📱 Share my phone number',
    venueBadPhone: 'That does not look like a phone number. Tap the button or type the full number, for example +998 90 123 45 67.',
    venueThanks: 'Thank you! Your request has been sent. Actra will contact you.',
    venueTooMany: 'We already have your requests. Actra will contact you.',
    venueCancelled: 'Cancelled. Send /venue to start again.',
    venueNew: '🏟 New request to connect a venue',
    venueName: 'Venue',
    venueCity: 'City',
    venuePhone: 'Phone',
  },
};
