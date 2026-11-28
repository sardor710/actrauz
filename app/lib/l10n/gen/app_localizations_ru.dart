// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Russian (`ru`).
class AppLocalizationsRu extends AppLocalizations {
  AppLocalizationsRu([String locale = 'ru']) : super(locale);

  @override
  String get appName => 'Actra';

  @override
  String get continueLabel => 'Продолжить';

  @override
  String get cancel => 'Отмена';

  @override
  String get seeAll => 'Все';

  @override
  String get today => 'Сегодня';

  @override
  String get tomorrow => 'Завтра';

  @override
  String get comingSoon => 'Скоро';

  @override
  String get errGeneric => 'Что-то пошло не так. Попробуйте ещё раз.';

  @override
  String get chooseLanguage => 'Выберите язык';

  @override
  String get chooseCity => 'Выберите город';

  @override
  String get chooseCityHint => 'Город можно изменить в профиле в любой момент';

  @override
  String get detectingCity => 'Определяем ваш город…';

  @override
  String cityDetected(String city) {
    return 'Найден город: $city';
  }

  @override
  String get signInTitle => 'Вход';

  @override
  String get signInTelegram => 'Продолжить через Telegram';

  @override
  String get demoNotice =>
      'Демо-режим: вход через Telegram появится в следующей версии. Введите имя, чтобы продолжить. Площадки, игры и турниры — примеры данных.';

  @override
  String get yourName => 'Ваше имя';

  @override
  String get nameRequired => 'Введите имя';

  @override
  String get telegramHint =>
      'Откроется Telegram. Нажмите там «Старт» и отправьте свой номер телефона — он станет вашим аккаунтом в Actra.';

  @override
  String get telegramWaiting =>
      'Ждём Telegram. Отправьте боту Actra свой номер телефона и вернитесь сюда.';

  @override
  String get telegramOpenAgain => 'Открыть Telegram ещё раз';

  @override
  String get telegramExpired =>
      'Ссылка для входа устарела. Попробуйте ещё раз.';

  @override
  String get signInFailed =>
      'Не удалось войти. Проверьте соединение и попробуйте ещё раз.';

  @override
  String get acceptTerms =>
      'Я принимаю Пользовательское соглашение и Политику конфиденциальности';

  @override
  String get termsRequired => 'Примите условия, чтобы продолжить';

  @override
  String get tabHome => 'Главная';

  @override
  String get tabVenues => 'Площадки';

  @override
  String get tabGames => 'Игры';

  @override
  String get tabProfile => 'Профиль';

  @override
  String greeting(String name) {
    return 'Привет, $name';
  }

  @override
  String get homeGames => 'Доступные игры';

  @override
  String get homeCourts => 'Свободные корты сегодня';

  @override
  String get homeTournaments => 'Турниры';

  @override
  String get noGames => 'Пока нет открытых игр';

  @override
  String get noCourtsToday => 'На сегодня свободного времени не осталось';

  @override
  String get searchVenues => 'Поиск площадок';

  @override
  String get allSports => 'Все виды спорта';

  @override
  String get noVenues => 'Площадки не найдены';

  @override
  String fromPrice(String price) {
    return 'от $price';
  }

  @override
  String slotLength(int minutes) {
    return '$minutes мин';
  }

  @override
  String get workingHours => 'Часы работы';

  @override
  String get closed => 'Закрыто';

  @override
  String get weekdays => 'Пн–Пт';

  @override
  String get saturday => 'Сб';

  @override
  String get sunday => 'Вс';

  @override
  String get amenities => 'Удобства';

  @override
  String get amenityParking => 'Парковка';

  @override
  String get amenityShowers => 'Душевые';

  @override
  String get amenityLighting => 'Освещение';

  @override
  String get amenityCafe => 'Кафе';

  @override
  String get amenityRental => 'Прокат инвентаря';

  @override
  String get courts => 'Корты';

  @override
  String get indoor => 'Крытый';

  @override
  String get outdoor => 'Открытый';

  @override
  String get book => 'Забронировать';

  @override
  String get phone => 'Телефон';

  @override
  String get address => 'Адрес';

  @override
  String get about => 'О площадке';

  @override
  String get bookingTitle => 'Выберите время';

  @override
  String get closedThatDay => 'В этот день корт закрыт';

  @override
  String get selectHint => 'Выберите один слот или несколько подряд';

  @override
  String slotsSelected(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count слота',
      many: '$count слотов',
      few: '$count слота',
      one: '$count слот',
    );
    return '$_temp0';
  }

  @override
  String get total => 'Итого';

  @override
  String get summaryTitle => 'Детали брони';

  @override
  String heldFor(String time) {
    return 'Время удерживается за вами: $time';
  }

  @override
  String get holdExpiredMsg =>
      'Время удержания истекло. Выберите время заново.';

  @override
  String get paymentMethod => 'Способ оплаты';

  @override
  String get payAtVenue => 'Оплата на месте';

  @override
  String get payAtVenueHint => 'Наличными или картой на площадке';

  @override
  String get playersCount => 'Количество игроков';

  @override
  String get noteLabel => 'Примечание (необязательно)';

  @override
  String get confirmBooking => 'Подтвердить бронь';

  @override
  String get bookingConfirmed => 'Бронь подтверждена';

  @override
  String get dateLabel => 'Дата';

  @override
  String get timeLabel => 'Время';

  @override
  String get courtLabel => 'Корт';

  @override
  String get errSlotTaken => 'Это время только что заняли. Выберите другое.';

  @override
  String get errNotContiguous => 'Слоты должны идти подряд';

  @override
  String errTooManyBookings(int count) {
    return 'У вас уже есть предстоящие брони: $count';
  }

  @override
  String errTooFarAhead(int days) {
    return 'Бронирование открывается за $days дн. до даты';
  }

  @override
  String get errInPast => 'Это время уже прошло';

  @override
  String get myBookings => 'Мои брони';

  @override
  String get noBookings => 'У вас пока нет броней';

  @override
  String get statusConfirmed => 'Подтверждена';

  @override
  String get statusCancelled => 'Отменена';

  @override
  String get statusCompleted => 'Завершена';

  @override
  String get cancelBooking => 'Отменить бронь';

  @override
  String get cancelConfirmTitle => 'Отменить эту бронь?';

  @override
  String get cancelFreeMsg => 'Отмена бесплатна.';

  @override
  String cancelLateMsg(int hours) {
    return 'До начала осталось меньше $hours ч. Это считается поздней отменой и снижает вашу надёжность.';
  }

  @override
  String get keepBooking => 'Оставить бронь';

  @override
  String get bookingCancelled => 'Бронь отменена';

  @override
  String get lateCancellation => 'Поздняя отмена';

  @override
  String spotsLeft(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Осталось $count места',
      many: 'Осталось $count мест',
      few: 'Осталось $count места',
      one: 'Осталось $count место',
      zero: 'Мест нет',
    );
    return '$_temp0';
  }

  @override
  String levelRange(int min, int max) {
    return 'Уровень $min–$max';
  }

  @override
  String perPlayer(String price) {
    return '≈ $price с игрока';
  }

  @override
  String get host => 'Организатор';

  @override
  String get players => 'Игроки';

  @override
  String get joinGame => 'Присоединиться';

  @override
  String get leaveGame => 'Выйти из игры';

  @override
  String get errGameFull => 'В этой игре уже нет мест';

  @override
  String get errLevel => 'Ваш уровень не подходит для этой игры';

  @override
  String get you => 'Вы';

  @override
  String get entryFee => 'Взнос';

  @override
  String filledOf(int filled, int total) {
    return 'Занято $filled из $total';
  }

  @override
  String get language => 'Язык';

  @override
  String get city => 'Город';

  @override
  String get signOut => 'Выйти';

  @override
  String get deleteAccount => 'Удалить аккаунт';

  @override
  String get deleteAccountTitle => 'Удалить аккаунт?';

  @override
  String get deleteAccountBody =>
      'Ваши предстоящие бронирования и заявки на турниры будут отменены, а вы выйдете из своих игр. Ваше имя и номер телефона будут удалены. Это действие нельзя отменить.';

  @override
  String get deleteAccountConfirm => 'Удалить';

  @override
  String get deleteAccountAdmin =>
      'Аккаунт администратора нельзя удалить. Сначала попросите другого администратора снять с вас роль администратора.';

  @override
  String get deletedPlayer => 'Удалённый игрок';

  @override
  String get currencyUzs => 'сум';

  @override
  String get currencyKzt => '₸';

  @override
  String get searchHint => 'Поиск площадок и видов спорта';

  @override
  String get gamesBySports => 'Игры по видам спорта';

  @override
  String get venuesNearYou => 'Площадки рядом';

  @override
  String get tabTournaments => 'Турниры';

  @override
  String get tabSocial => 'Сообщество';

  @override
  String get allDays => 'Все';

  @override
  String get filterSport => 'Вид спорта';

  @override
  String get myLevel => 'Мой уровень';

  @override
  String going(int count, int spots) {
    return '$count/$spots идут';
  }

  @override
  String gameTitle(String host, String sport) {
    return '$sport с игроком $host';
  }

  @override
  String get createGame => 'Создать игру';

  @override
  String get gamesPromoTitle => 'Не хватает игроков?';

  @override
  String get gamesPromoText =>
      'Присоединяйтесь к игре своего уровня или соберите свою';

  @override
  String get bookable => 'Онлайн-бронь';

  @override
  String get favourites => 'Избранное';

  @override
  String get sortPrice => 'Сначала дешевле';

  @override
  String get priceStartingFrom => 'Цена от';

  @override
  String get registrationOpen => 'Регистрация открыта';

  @override
  String get tournamentFull => 'Мест нет';

  @override
  String get noTournaments => 'Турниры пока не объявлены';

  @override
  String get tournamentsPromoTitle => 'Сыграйте за кубок';

  @override
  String get tournamentsPromoText =>
      'Одиночные и парные разряды для любого уровня';

  @override
  String get noTeams => 'В этом городе пока нет команд';

  @override
  String members(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count участника',
      many: '$count участников',
      few: '$count участника',
      one: '$count участник',
    );
    return '$_temp0';
  }

  @override
  String upcomingGames(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count игры скоро',
      many: '$count игр скоро',
      few: '$count игры скоро',
      one: '$count игра скоро',
    );
    return '$_temp0';
  }

  @override
  String get playersNearYou => 'Игроки рядом';

  @override
  String level(int level) {
    return 'Уровень $level';
  }

  @override
  String get inviteTitle => 'Позовите друзей';

  @override
  String get inviteText =>
      'Пригласите друзей в Actra, и игры будут собираться быстрее.';

  @override
  String get inviteCta => 'Пригласить друзей';

  @override
  String get statBookings => 'Брони';

  @override
  String get statGames => 'Игры';

  @override
  String get statLate => 'Поздние отмены';

  @override
  String get mySports => 'Мои виды спорта';

  @override
  String get morning => 'Утро';

  @override
  String get afternoon => 'День';

  @override
  String get evening => 'Вечер';

  @override
  String get everyDay => 'Ежедневно';

  @override
  String get gamesPromoCta => 'Забронировать корт';

  @override
  String get myVenues => 'Мои площадки';

  @override
  String get ownerCalendar => 'Календарь броней';

  @override
  String get noVenuesAssigned => 'Вам пока не назначены площадки';

  @override
  String get prevWeek => 'Предыдущая неделя';

  @override
  String get nextWeek => 'Следующая неделя';

  @override
  String get slotFree => 'Свободно';

  @override
  String get slotBooked => 'Занято';

  @override
  String get slotBlocked => 'Закрыто';

  @override
  String get closedThatWeek => 'На этой неделе корт закрыт';

  @override
  String get newBooking => 'Новая бронь';

  @override
  String get blockTime => 'Закрыть время';

  @override
  String get customerName => 'Имя клиента';

  @override
  String get customerNameRequired => 'Введите имя клиента';

  @override
  String get customerPhone => 'Номер телефона (необязательно)';

  @override
  String get slotsCountLabel => 'Количество слотов';

  @override
  String get payCash => 'Наличные';

  @override
  String get payCard => 'Карта';

  @override
  String get payTransfer => 'Перевод';

  @override
  String get saveBooking => 'Сохранить бронь';

  @override
  String get blockReason => 'Причина (необязательно)';

  @override
  String get blockConfirm => 'Закрыть это время';

  @override
  String get unblock => 'Снова открыть это время';

  @override
  String get customerLabel => 'Клиент';

  @override
  String get sourceLabel => 'Источник';

  @override
  String get statusLabel => 'Статус';

  @override
  String get reasonLabel => 'Причина';

  @override
  String get sourceApp => 'Бронь из приложения';

  @override
  String get sourceWalkIn => 'На месте или по телефону';

  @override
  String get sourceBlock => 'Закрыто площадкой';

  @override
  String get markPaid => 'Отметить оплату';

  @override
  String get markNoShow => 'Отметить неявку';

  @override
  String get statusPaid => 'Оплачено';

  @override
  String get statusNoShow => 'Неявка';

  @override
  String get statusUnverified => 'Не подтверждено';

  @override
  String get statusCancelledByVenue => 'Отменено площадкой';

  @override
  String get markAfterStart =>
      'Оплату и неявку можно отметить после начала брони';

  @override
  String get cancelByVenueMsg =>
      'Время сразу освободится. Игрок, забронировавший через приложение, увидит, что бронь отменила площадка.';

  @override
  String get errNotAllowed => 'Вы не управляете этой площадкой';

  @override
  String get bookingSaved => 'Бронь сохранена';

  @override
  String get ownerSettings => 'Часы и цены';

  @override
  String get ownerDashboard => 'Статистика';

  @override
  String get venueHours => 'Часы работы площадки';

  @override
  String get courtHours => 'Часы корта';

  @override
  String get sameAsVenue => 'Как у площадки';

  @override
  String get openLabel => 'Открыто';

  @override
  String get editLabel => 'Изменить';

  @override
  String get saveLabel => 'Сохранить';

  @override
  String get savedMsg => 'Сохранено';

  @override
  String get pricesTitle => 'Цены';

  @override
  String get hoursTitle => 'Часы';

  @override
  String get slotLengthLabel => 'Длина слота';

  @override
  String get basePrice => 'Базовая цена за слот';

  @override
  String get priceRules => 'Правила цен';

  @override
  String get addRule => 'Добавить правило';

  @override
  String get removeRule => 'Удалить правило';

  @override
  String get ruleFrom => 'С';

  @override
  String get ruleTo => 'До';

  @override
  String get rulePrice => 'Цена за слот';

  @override
  String get noRules => 'Правил нет: все слоты по базовой цене';

  @override
  String rulesCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count правила цен',
      many: '$count правил цен',
      few: '$count правила цен',
      one: '$count правило цен',
      zero: 'Без правил цен',
    );
    return '$_temp0';
  }

  @override
  String get errInvalidHours => 'Открытие должно быть раньше закрытия';

  @override
  String get errRulesOverlap => 'Два правила совпадают по дню и времени';

  @override
  String get errInvalidArgument => 'Проверьте значения и попробуйте ещё раз';

  @override
  String get errPickWeekday => 'Выберите хотя бы один день';

  @override
  String get errPrice => 'Введите цену';

  @override
  String get period7 => 'Последние 7 дней';

  @override
  String get periodMonth => 'Этот месяц';

  @override
  String get allCourts => 'Все корты';

  @override
  String metricSplit(int app, int walkIn) {
    return 'Приложение $app · на месте $walkIn';
  }

  @override
  String get metricRevenue => 'Оплаченная выручка';

  @override
  String get metricUnconfirmed => 'Неподтверждённая выручка';

  @override
  String get metricDailyAvg => 'Броней в день';

  @override
  String get metricUtilisation => 'Загрузка';

  @override
  String get metricNoShows => 'Неявки';

  @override
  String get peakHours => 'Часы пик';

  @override
  String get noDataPeriod => 'За этот период броней нет';

  @override
  String get adminTitle => 'Админ-панель';

  @override
  String get adminOnly => 'Эта страница доступна только администраторам Actra';

  @override
  String get adminSports => 'Виды спорта';

  @override
  String get adminBanners => 'Баннеры';

  @override
  String get adminAudit => 'Журнал изменений';

  @override
  String get adminAuditHint => 'Кто, что и когда изменил';

  @override
  String venuesCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count площадки',
      many: '$count площадок',
      few: '$count площадки',
      one: '$count площадка',
    );
    return '$_temp0';
  }

  @override
  String sportsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count вида спорта',
      many: '$count видов спорта',
      few: '$count вида спорта',
      one: '$count вид спорта',
    );
    return '$_temp0';
  }

  @override
  String bannersCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count баннера',
      many: '$count баннеров',
      few: '$count баннера',
      one: '$count баннер',
    );
    return '$_temp0';
  }

  @override
  String courtsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count корта',
      many: '$count кортов',
      few: '$count корта',
      one: '$count корт',
    );
    return '$_temp0';
  }

  @override
  String ownersCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count владельца',
      many: '$count владельцев',
      few: '$count владельца',
      one: '$count владелец',
      zero: 'Нет владельцев',
    );
    return '$_temp0';
  }

  @override
  String playersN(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count игрока',
      many: '$count игроков',
      few: '$count игрока',
      one: '$count игрок',
    );
    return '$_temp0';
  }

  @override
  String get inactive => 'Неактивно';

  @override
  String get activeLabel => 'Активно';

  @override
  String get activeHint => 'Игроки видят это';

  @override
  String get addVenue => 'Добавить площадку';

  @override
  String get newVenue => 'Новая площадка';

  @override
  String get venueDetails => 'Основное';

  @override
  String get nameLabel => 'Название';

  @override
  String get descriptionLabel => 'Описание';

  @override
  String get districtLabel => 'Район';

  @override
  String get nameRequiredAny => 'Заполните хотя бы один язык';

  @override
  String get saveVenueFirst =>
      'Сохраните площадку, чтобы добавить корты и владельцев';

  @override
  String get addCourt => 'Добавить корт';

  @override
  String get newCourt => 'Новый корт';

  @override
  String get editCourt => 'Изменить корт';

  @override
  String get noCourts => 'Кортов пока нет';

  @override
  String get courtActions => 'Действия с кортом';

  @override
  String get duplicateLabel => 'Дублировать';

  @override
  String get deleteLabel => 'Удалить';

  @override
  String get deleteVenue => 'Удалить площадку';

  @override
  String deleteConfirmTitle(String name) {
    return 'Удалить «$name»?';
  }

  @override
  String get deleteConfirmMsg => 'Это действие нельзя отменить.';

  @override
  String get errHasBookings =>
      'Есть брони, поэтому удалить нельзя. Отключите, чтобы скрыть от игроков.';

  @override
  String get deactivateInstead => 'Отключить';

  @override
  String get errAlreadyExists => 'Этот ID уже занят';

  @override
  String get errNotFound => 'Не найдено. Обновите и попробуйте снова.';

  @override
  String get ownersTitle => 'Владельцы';

  @override
  String get assignOwner => 'Назначить владельца';

  @override
  String get removeOwner => 'Убрать владельца';

  @override
  String get noOwners => 'Владельцы не назначены';

  @override
  String get searchUsers => 'Имя или телефон';

  @override
  String get searchUsersMin => 'Введите хотя бы 2 символа';

  @override
  String get noUsersFound => 'Никого не нашли';

  @override
  String get addSport => 'Добавить вид спорта';

  @override
  String get newSport => 'Новый вид спорта';

  @override
  String get editSport => 'Изменить вид спорта';

  @override
  String get sportIdLabel => 'ID';

  @override
  String get sportIdHint =>
      'Строчные латинские буквы, цифры и _, например squash. Потом изменить нельзя.';

  @override
  String get errSportId =>
      '2–30 символов: строчные латинские буквы, цифры или _, первая — буква';

  @override
  String get iconLabel => 'Иконка';

  @override
  String get sportTypeLabel => 'Тип';

  @override
  String get placeOnly => 'Только место';

  @override
  String get ratingLabel => 'Рейтинг';

  @override
  String get ratingSimple => 'Уровень 1–5';

  @override
  String get ratingCompetitive => 'Рейтинг 1.0–7.0';

  @override
  String get defaultPlayers => 'Игроков по умолчанию';

  @override
  String get sortOrderLabel => 'Порядок в списке';

  @override
  String get addBanner => 'Добавить баннер';

  @override
  String get newBanner => 'Новый баннер';

  @override
  String get editBanner => 'Изменить баннер';

  @override
  String get bannerTitle => 'Заголовок';

  @override
  String get bannerSubtitle => 'Подзаголовок';

  @override
  String get linkLabel => 'Ссылка';

  @override
  String get errUrl => 'Ссылка должна начинаться с https://';

  @override
  String get allCities => 'Все города';

  @override
  String get noBanners => 'Баннеров пока нет';

  @override
  String get auditEmpty => 'Изменений пока нет';

  @override
  String get loadMore => 'Показать ещё';

  @override
  String get auditBefore => 'До';

  @override
  String get auditAfter => 'После';

  @override
  String get auditSystem => 'Система';

  @override
  String get auditCreateVenue => 'Площадка создана';

  @override
  String get auditUpdateVenue => 'Площадка изменена';

  @override
  String get auditDeleteVenue => 'Площадка удалена';

  @override
  String get auditCreateCourt => 'Корт создан';

  @override
  String get auditUpdateCourt => 'Корт изменён';

  @override
  String get auditDuplicateCourt => 'Корт продублирован';

  @override
  String get auditDeleteCourt => 'Корт удалён';

  @override
  String get auditAssignOwner => 'Владелец назначен';

  @override
  String get auditRemoveOwner => 'Владелец убран';

  @override
  String get auditCreateSport => 'Вид спорта создан';

  @override
  String get auditUpdateSport => 'Вид спорта изменён';

  @override
  String get auditCreateBanner => 'Баннер создан';

  @override
  String get auditUpdateBanner => 'Баннер изменён';

  @override
  String get auditDeleteBanner => 'Баннер удалён';

  @override
  String get auditVenueHours => 'Часы площадки изменены';

  @override
  String get auditCourtHours => 'Часы корта изменены';

  @override
  String get auditCourtPricing => 'Цены корта изменены';

  @override
  String get auditWalkIn => 'Добавлена бронь на месте';

  @override
  String get auditBlock => 'Время заблокировано';

  @override
  String get auditMarkBooking => 'Бронь отмечена';

  @override
  String get auditOwnerAccountDeleted => 'Владелец удалил аккаунт';

  @override
  String get auditHideSample => 'Скрыт пример данных';

  @override
  String get entityVenue => 'Площадка';

  @override
  String get entityBanner => 'Баннер';

  @override
  String get entityBooking => 'Бронь';

  @override
  String get entityOwner => 'Владелец площадки';

  @override
  String get notificationsTitle => 'Уведомления';

  @override
  String get markAllRead => 'Прочитать все';

  @override
  String get notificationSettings => 'Настройки уведомлений';

  @override
  String get noNotifications => 'Пока нет уведомлений';

  @override
  String get notificationsAndPrivacy => 'Уведомления и приватность';

  @override
  String get notificationsMuteHint =>
      'Выберите, о чём вам сообщать. Выключите группу, чтобы не получать её уведомления.';

  @override
  String get notifCategoryBookings => 'Бронирования';

  @override
  String get notifCategoryVenue => 'Мои площадки';

  @override
  String get notifCategoryGames => 'Игры';

  @override
  String get notifCategoryRequests => 'Запросы на игру';

  @override
  String get notifCategoryInvites => 'Приглашения';

  @override
  String get notifCategoryTournaments => 'Турниры';

  @override
  String get privacyTitle => 'Приватность';

  @override
  String get hideFromSearch => 'Скрыть меня из поиска игроков';

  @override
  String get hideFromSearchHint =>
      'Другие игроки не найдут вас, когда ищут, кого пригласить.';

  @override
  String get notifSomeone => 'Кто-то';

  @override
  String get notifVenueFallback => 'площадка';

  @override
  String get notifCourtFallback => 'корт';

  @override
  String notifBookingConfirmed(String venue) {
    return 'Бронь подтверждена: $venue';
  }

  @override
  String notifBookingCancelledByVenue(String venue) {
    return 'Площадка отменила вашу бронь: $venue';
  }

  @override
  String notifBookingReminder(String venue) {
    return 'Напоминание: скоро ваша бронь, $venue';
  }

  @override
  String notifVenueNewBooking(String actor, String court) {
    return 'Новая бронь: $court ($actor)';
  }

  @override
  String notifVenueBookingCancelled(String actor, String court) {
    return 'Бронь отменена: $court ($actor)';
  }

  @override
  String notifGameJoined(String actor) {
    return 'Новый игрок в вашей игре: $actor';
  }

  @override
  String notifGameLeft(String actor) {
    return 'Игрок вышел из вашей игры: $actor';
  }

  @override
  String notifJoinRequest(String actor) {
    return 'Запрос на участие: $actor';
  }

  @override
  String get notifJoinApproved => 'Вы в игре! Организатор принял ваш запрос';

  @override
  String get notifJoinDeclined => 'Организатор отклонил ваш запрос';

  @override
  String get notifGameFull => 'Игра заполнена';

  @override
  String get notifGameChanged => 'Организатор изменил детали игры';

  @override
  String get notifGameCancelled => 'Игра отменена';

  @override
  String get notifGameRemoved => 'Организатор исключил вас из игры';

  @override
  String get notifGameReminder => 'Напоминание: скоро ваша игра';

  @override
  String notifGameInvite(String actor) {
    return '$actor приглашает вас в игру';
  }

  @override
  String notifRequestInterest(String actor) {
    return 'Отклик на ваш запрос: $actor';
  }

  @override
  String get notifRequestConvertedIn => 'Запрос стал игрой, и вы в составе';

  @override
  String get notifRequestConvertedFull =>
      'Запрос стал игрой, но места закончились раньше';

  @override
  String get notifRequestExpired => 'Срок запроса на игру истёк';

  @override
  String get notifUnknown => 'Новое уведомление';

  @override
  String get reliabilityNew => 'Новый игрок';

  @override
  String get reliabilityReliable => 'Надёжный';

  @override
  String get reliabilityLimited => 'Ограничен';

  @override
  String get reliabilityBlocked => 'Заблокирован';

  @override
  String reliabilityScore(int score) {
    return 'Рейтинг надёжности $score из 100';
  }

  @override
  String get reliabilityLimitedHint =>
      'Одновременно можно иметь одну будущую бронь. Приходите на игры, чтобы восстановить рейтинг.';

  @override
  String get reliabilityBlockedHint =>
      'Вы не можете бронировать, вступать в игры и создавать запросы, пока старые пропуски не пройдут 90 дней.';

  @override
  String get gameSportLabel => 'Спорт';

  @override
  String get pickSportHint => 'Выберите спорт, чтобы создать игру';

  @override
  String get gameBookingLabel => 'Ваша бронь корта';

  @override
  String get noBookingForSport =>
      'У вас нет предстоящей подтверждённой брони для этого спорта. Сначала забронируйте корт, затем создайте игру.';

  @override
  String get bookACourt => 'Забронировать корт';

  @override
  String get gamePlaceLabel => 'Где';

  @override
  String get placeVenue => 'Площадка';

  @override
  String get placeMeetingPoint => 'Место встречи';

  @override
  String get chooseVenue => 'Выберите площадку';

  @override
  String get meetingPointHint => 'Например: главный вход в парк';

  @override
  String get meetingPointRequired => 'Укажите место встречи';

  @override
  String get venueRequired => 'Выберите площадку';

  @override
  String get gameWhenLabel => 'Когда';

  @override
  String get gameStartTime => 'Начало';

  @override
  String get gameDuration => 'Длительность';

  @override
  String minutesShort(int count) {
    return '$count мин';
  }

  @override
  String get distanceLabel => 'Дистанция, км (необязательно)';

  @override
  String get paceLabel => 'Темп (необязательно)';

  @override
  String get paceHint => 'Например 6:00 мин/км';

  @override
  String distanceValue(String km) {
    return '$km км';
  }

  @override
  String paceValue(String pace) {
    return 'Темп $pace';
  }

  @override
  String get spotsLabel => 'Места, включая вас';

  @override
  String get fewerSpots => 'Меньше мест';

  @override
  String get moreSpots => 'Больше мест';

  @override
  String get levelRangeLabel => 'Диапазон уровней';

  @override
  String get visibilityLabel => 'Кто видит игру';

  @override
  String get visibilityPublic => 'Все';

  @override
  String get visibilityInviteOnly => 'Только по приглашению';

  @override
  String get askToJoin => 'Подать заявку';

  @override
  String get requested => 'Заявка отправлена';

  @override
  String get withdrawRequest => 'Отозвать заявку';

  @override
  String get invitedToGame => 'Вас пригласили в эту игру';

  @override
  String get invitedPill => 'Приглашение';

  @override
  String get acceptInvite => 'Принять';

  @override
  String get declineLabel => 'Отклонить';

  @override
  String get approveLabel => 'Одобрить';

  @override
  String get requestsTitle => 'Заявки';

  @override
  String get hostTools => 'Управление игрой';

  @override
  String get editGame => 'Изменить игру';

  @override
  String get cancelGame => 'Отменить игру';

  @override
  String get cancelGameTitle => 'Отменить эту игру?';

  @override
  String get cancelGameMsg => 'Игроки получат уведомление.';

  @override
  String get alsoCancelBooking => 'Также отменить мою бронь корта';

  @override
  String get alsoCancelBookingHint =>
      'Освобождает корт для других. Правила поздней отмены сохраняются.';

  @override
  String get keepGame => 'Оставить игру';

  @override
  String get gameCancelled => 'Игра отменена';

  @override
  String get gameCancelledBanner => 'Эта игра отменена';

  @override
  String get removePlayer => 'Убрать игрока';

  @override
  String removePlayerTitle(String name) {
    return 'Убрать игрока $name?';
  }

  @override
  String get removePlayerMsg => 'Игрок получит уведомление.';

  @override
  String get removeLabel => 'Убрать';

  @override
  String get createGameFromBooking => 'Создать игру по этой брони';

  @override
  String get errSpotsBelowPlayers =>
      'Мест не может быть меньше, чем игроков в игре';

  @override
  String get errAlreadyJoined => 'Вы уже в этой игре';

  @override
  String get errNotParticipant => 'Вас нет в этой игре';

  @override
  String get errHostCannotLeave => 'Организатор не может выйти. Отмените игру.';

  @override
  String get errAlreadyRequested => 'Вы уже отправили заявку на эту игру';

  @override
  String get errBookingNotUsable =>
      'Выберите свою подтверждённую бронь на этот спорт, которая ещё не началась';

  @override
  String get errGameExists => 'На эту бронь уже создана игра';

  @override
  String get errForbidden => 'Вы не можете сделать это в этой игре';

  @override
  String get errNotCancellable => 'Игра уже началась, её нельзя отменить';

  @override
  String get errScoreClosed => 'Для этой игры счёт больше нельзя внести';

  @override
  String get errUnavailable => 'Нет связи с сервером. Проверьте подключение.';

  @override
  String get gamesTabRequests => 'Заявки';

  @override
  String get homeRequests => 'Заявки на игру';

  @override
  String interestedOf(int count, int total) {
    return 'Готовы сыграть: $count из $total';
  }

  @override
  String requestTitle(String host, String sport) {
    return '$host хочет сыграть: $sport';
  }

  @override
  String needsPlayers(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Нужно ещё $count игрока',
      many: 'Нужно ещё $count игроков',
      few: 'Нужно ещё $count игрока',
      one: 'Нужен ещё $count игрок',
    );
    return '$_temp0';
  }

  @override
  String get noRequests =>
      'Заявок пока нет. Опубликуйте свою, чтобы найти игроков.';

  @override
  String get postRequest => 'Подать заявку';

  @override
  String get createRequestTitle => 'Заявка на игру';

  @override
  String get requestPlayersNeeded => 'Нужно игроков';

  @override
  String get requestWindowLabel => 'Когда вам удобно играть?';

  @override
  String get requestFrom => 'С';

  @override
  String get requestTo => 'До';

  @override
  String get areaLabel => 'Район (необязательно)';

  @override
  String get areaHint => 'Например, Юнусабад';

  @override
  String get venueOptional => 'Площадка (необязательно)';

  @override
  String get anyVenue => 'Любая площадка';

  @override
  String get postRequestCta => 'Опубликовать заявку';

  @override
  String get imIn => 'Я в игре';

  @override
  String get leaveRequest => 'Выйти';

  @override
  String get interestedPlayers => 'Готовы сыграть';

  @override
  String get noInterestedYet => 'Пока никто не откликнулся';

  @override
  String get makeItAGame => 'Превратить в игру';

  @override
  String get convertHint =>
      'Откликнувшиеся игроки добавляются в порядке отклика, пока есть места.';

  @override
  String get gameEndTime => 'Конец';

  @override
  String get cancelRequestLabel => 'Отменить заявку';

  @override
  String get cancelRequestTitle => 'Отменить заявку?';

  @override
  String get cancelRequestMsg => 'Откликнувшиеся игроки её больше не увидят.';

  @override
  String get keepRequest => 'Оставить заявку';

  @override
  String get requestCancelledMsg => 'Заявка отменена';

  @override
  String get removeInterestedMsg => 'Игрок будет убран из списка.';

  @override
  String get requestConvertedBanner => 'Заявка стала игрой';

  @override
  String get openGameCta => 'Открыть игру';

  @override
  String get requestClosedBanner => 'Заявка закрыта';

  @override
  String get findPlayers => 'Найти игроков';

  @override
  String get searchPlayersHint => 'Поиск по имени';

  @override
  String get noPlayersFound => 'Игроки не найдены';

  @override
  String gamesPlayed(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Сыграно $count игры',
      many: 'Сыграно $count игр',
      few: 'Сыграно $count игры',
      one: 'Сыграна $count игра',
    );
    return '$_temp0';
  }

  @override
  String get playerProfileTitle => 'Профиль игрока';

  @override
  String get profileLevels => 'Уровни';

  @override
  String get noLevelsYet => 'Уровни пока не указаны';

  @override
  String get inviteToGame => 'Пригласить в игру';

  @override
  String get chooseGameToInvite => 'Выберите игру';

  @override
  String get noGamesToInvite =>
      'У вас нет открытой игры со свободным местом. Сначала создайте её.';

  @override
  String inviteSent(String name) {
    return 'Приглашение отправлено: $name';
  }

  @override
  String get tournamentsMine => 'Мои турниры';

  @override
  String get tournamentFilterDate => 'Дата';

  @override
  String tournamentFilterFrom(String date) {
    return 'С $date';
  }

  @override
  String get tournamentSortAz => 'А–Я';

  @override
  String get registrationClosed => 'Регистрация закрыта';

  @override
  String get tournamentFree => 'Бесплатно';

  @override
  String get tournamentCategories => 'Категории';

  @override
  String tournamentDeadline(String when) {
    return 'Регистрация до $when';
  }

  @override
  String get tournamentClosedBanner => 'Регистрация завершена';

  @override
  String get kindSingles => 'Одиночный';

  @override
  String get kindPairs => 'Пары';

  @override
  String get genderMen => 'Мужчины';

  @override
  String get genderWomen => 'Женщины';

  @override
  String get genderMixed => 'Смешанная';

  @override
  String get genderOpen => 'Открытая';

  @override
  String waitlistCount(int count) {
    return 'Ожидают: $count';
  }

  @override
  String get joinWaitlist => 'В лист ожидания';

  @override
  String get registerLabel => 'Зарегистрироваться';

  @override
  String get confirmRegistration => 'Подтвердить регистрацию';

  @override
  String registerSheetTitle(String category) {
    return 'Регистрация: $category';
  }

  @override
  String waitlistSheetTitle(String category) {
    return 'Лист ожидания: $category';
  }

  @override
  String registrationFeeNote(String fee) {
    return 'Взнос $fee оплачивается организатору.';
  }

  @override
  String get waitlistSheetNote =>
      'Категория заполнена. Если место освободится, у вас будет 24 часа, чтобы его занять.';

  @override
  String get partnerTitle => 'Выберите партнёра';

  @override
  String get partnerTabPlayers => 'Игроки';

  @override
  String get partnerTabPhone => 'Номер телефона';

  @override
  String get partnerPhoneHint => '+998 90 123 45 67';

  @override
  String get partnerFind => 'Найти';

  @override
  String get partnerNotFound => 'Игрока с таким номером нет';

  @override
  String get partnerPickFirst => 'Сначала выберите партнёра';

  @override
  String get sendInvite => 'Отправить приглашение';

  @override
  String get inviteNote =>
      'У партнёра 48 часов, чтобы принять приглашение, или до конца регистрации, если она закончится раньше. Пара займёт место после его согласия.';

  @override
  String get statusRegistered => 'Зарегистрировано';

  @override
  String get statusPendingPartner => 'Ждём партнёра';

  @override
  String get statusInvited => 'Приглашение';

  @override
  String get statusWaitlisted => 'В листе ожидания';

  @override
  String get statusOffered => 'Место предложено';

  @override
  String get statusDeclined => 'Отклонено';

  @override
  String get statusExpired => 'Истекло';

  @override
  String get statusRemoved => 'Исключено';

  @override
  String get statusLapsed => 'Предложение истекло';

  @override
  String waitlistPlaceLabel(int place) {
    return 'Место в очереди: $place';
  }

  @override
  String pairedWith(String name) {
    return 'В паре с $name';
  }

  @override
  String partnerInvitedYou(String name) {
    return '$name приглашает вас в пару';
  }

  @override
  String get acceptLabel => 'Принять';

  @override
  String get claimLabel => 'Занять место';

  @override
  String offerHeld(String left) {
    return 'Место за вами · осталось $left';
  }

  @override
  String durationHm(int hours, int minutes) {
    return '$hours ч $minutes мин';
  }

  @override
  String durationMin(int minutes) {
    return '$minutes мин';
  }

  @override
  String get cancelRegistration => 'Отменить регистрацию';

  @override
  String get cancelRegistrationTitle => 'Отменить регистрацию?';

  @override
  String get cancelRegistrationMsg =>
      'Место перейдёт следующему в очереди. Зарегистрироваться снова можно до конца регистрации, если останутся места.';

  @override
  String get keepRegistration => 'Оставить';

  @override
  String get myTournamentsEmpty => 'У вас пока нет заявок на турниры';

  @override
  String get errTournamentFull => 'Эта категория только что заполнилась';

  @override
  String get errDeadlinePassed => 'Регистрация уже закрыта';

  @override
  String get errTournamentLevel =>
      'Ваш уровень или уровень партнёра не подходит для этой категории';

  @override
  String get errAlreadyRegistered => 'Вы уже участвуете в этой категории';

  @override
  String get errPartnerUnavailable => 'Этот партнёр уже участвует в категории';

  @override
  String get errNotFull => 'Снова есть места, зарегистрируйтесь';

  @override
  String get errWaitlistClosed => 'В этой категории нет листа ожидания';

  @override
  String get errRateLimited =>
      'Слишком много поисков по номеру. Попробуйте через час';

  @override
  String get notifTournamentFallback => 'турнир';

  @override
  String notifTournamentRegistered(String title) {
    return 'Вы зарегистрированы: $title';
  }

  @override
  String notifTournamentPartnerInvite(String actor, String title) {
    return '$actor приглашает вас в пару: $title';
  }

  @override
  String notifTournamentPartnerAccepted(String actor, String title) {
    return '$actor принимает ваше приглашение: $title';
  }

  @override
  String notifTournamentPartnerDeclined(String actor, String title) {
    return '$actor отклоняет ваше приглашение: $title';
  }

  @override
  String notifTournamentPartnerCancelled(String actor, String title) {
    return '$actor отменяет вашу парную заявку: $title';
  }

  @override
  String notifTournamentPartnerExpired(String title) {
    return 'Партнёр не ответил вовремя: $title';
  }

  @override
  String notifTournamentSpotOffered(String title) {
    return 'Для вас освободилось место: $title. Займите его, пока оно не ушло';
  }

  @override
  String notifTournamentDeadlineReminder(String title) {
    return 'Скоро конец регистрации, а партнёр не ответил: $title';
  }

  @override
  String notifTournamentRemoved(String title) {
    return 'Вас исключили из турнира: $title';
  }

  @override
  String notifTournamentMoved(String title) {
    return 'Вас перевели в другую категорию: $title';
  }

  @override
  String notifTournamentMovedTo(String category, String title) {
    return 'Вас перевели в категорию $category: $title';
  }

  @override
  String get adminTournaments => 'Турниры';

  @override
  String get adminTournamentsHint => 'Категории и участники';

  @override
  String get adminDashboard => 'Дашборд';

  @override
  String get adminDashboardHint => 'Пользователи, выручка и активность';

  @override
  String get addTournament => 'Добавить турнир';

  @override
  String get newTournament => 'Новый турнир';

  @override
  String get noAdminTournaments => 'Нет подходящих турниров';

  @override
  String tournamentCounts(int categories, int entries) {
    return 'Категорий: $categories · заявок: $entries';
  }

  @override
  String get tournamentDetails => 'О турнире';

  @override
  String get noVenue => 'Без площадки';

  @override
  String get firstDayLabel => 'Первый день';

  @override
  String get lastDayLabel => 'Последний день';

  @override
  String get deadlineLabel => 'Регистрация закрывается';

  @override
  String get coverUrlLabel => 'Ссылка на обложку (https://…)';

  @override
  String get participantsLabel => 'Участники';

  @override
  String get addCategory => 'Добавить категорию';

  @override
  String get newCategory => 'Новая категория';

  @override
  String get editCategory => 'Изменить категорию';

  @override
  String get deleteCategory => 'Удалить категорию';

  @override
  String get addCategoryFirst => 'Добавьте хотя бы одну категорию';

  @override
  String get categoriesHint =>
      'Игроки регистрируются в категории. В турнире всегда остаётся хотя бы одна.';

  @override
  String get capLabel => 'Мест';

  @override
  String get typeLabel => 'Тип';

  @override
  String get genderLabel => 'Пол';

  @override
  String get minLevelLabel => 'Минимальный уровень';

  @override
  String get maxLevelLabel => 'Максимальный уровень';

  @override
  String get waitlistLabel => 'Лист ожидания';

  @override
  String get waitlistHint =>
      'Когда место освобождается, следующий в очереди получает 24 часа, чтобы занять его';

  @override
  String capBelowFilled(int filled) {
    return 'Мест не может быть меньше, чем уже занято: $filled';
  }

  @override
  String get errHasRegistrations =>
      'В этой категории есть заявки: её нельзя удалить или сменить её тип';

  @override
  String get errNotMarkable =>
      'Оплату можно отметить только у зарегистрированных заявок';

  @override
  String get errDrawExists =>
      'В турнире уже есть сетка: вид спорта, площадку и тип категории больше нельзя менять';

  @override
  String get errDrawPublished => 'Сетка опубликована: состав участников закрыт';

  @override
  String get errDrawOutdated =>
      'Заявки изменились после жеребьёвки. Проведите её заново';

  @override
  String get errDrawFinal => 'Счёт уже внесён: сетку больше нельзя переделать';

  @override
  String get errTooFewEntries =>
      'Недостаточно зарегистрированных заявок для этого формата';

  @override
  String get errPlayerBusy =>
      'Игрок этого матча в это время играет в другом матче';

  @override
  String get errNextMatchPlayed =>
      'У следующего матча уже есть счёт: этот результат больше нельзя изменить';

  @override
  String get errDrawNotAllowed =>
      'Матч на выбывание не может закончиться вничью';

  @override
  String get errTournamentBlock =>
      'Это время занято матчем турнира. Перенести его может только организатор';

  @override
  String get errMatchesOutsideDates =>
      'Некоторые матчи назначены вне новых дат. Сначала перенесите их';

  @override
  String get paidLabel => 'Оплачено';

  @override
  String get moveRegistration => 'Переместить в другую категорию';

  @override
  String get removeEntry => 'Убрать заявку';

  @override
  String get addPlayer => 'Добавить игрока';

  @override
  String get addPlayerNote =>
      'Добавленные игроки не проверяются по уровню, но лимит мест действует';

  @override
  String get offerNext => 'Предложить следующему';

  @override
  String offerNextResult(int count) {
    return 'Отправлено предложений: $count';
  }

  @override
  String get copyCsv => 'Копировать CSV';

  @override
  String get csvCopied => 'Скопировано в буфер обмена';

  @override
  String get noEntriesYet => 'Заявок пока нет';

  @override
  String pastEntries(int count) {
    return 'Прошлые заявки ($count)';
  }

  @override
  String get periodCustom => 'Свой период';

  @override
  String get usersTitle => 'Пользователи';

  @override
  String get usersTotal => 'Всего пользователей';

  @override
  String get usersActive => 'Активны за 30 дней';

  @override
  String get usersNewToday => 'Новых сегодня';

  @override
  String get usersNew7 => 'Новых за 7 дней';

  @override
  String get usersNewMonth => 'Новых за месяц';

  @override
  String get revenueTitle => 'Выручка';

  @override
  String get revenueCurrency => 'Валюта';

  @override
  String get revenueVenues => 'Площадки';

  @override
  String get revenueTournaments => 'Турниры';

  @override
  String get revenueNote =>
      'У каждой валюты своя строка. Суммы в разных валютах не складываются.';

  @override
  String get noRevenue => 'За этот период нет оплаченных броней и взносов';

  @override
  String get activityTitle => 'Активность';

  @override
  String get countBookings => 'Создано бронирований';

  @override
  String get countBookingsNote => 'включая отменённые';

  @override
  String get countGames => 'Создано игр';

  @override
  String get countRegistrations => 'Заявок на турниры';

  @override
  String get sportsPromptTitle => 'Выберите свои виды спорта';

  @override
  String get sportsPromptText =>
      'Расскажите, во что и на каком уровне вы играете, — мы покажем подходящие игры.';

  @override
  String get chooseSports => 'Выбрать виды спорта';

  @override
  String get notNow => 'Не сейчас';

  @override
  String get noSportsYet => 'Вы ещё не выбрали виды спорта';

  @override
  String get mySportsHint =>
      'Включите виды спорта, в которые играете. Для падела и тенниса — короткая анкета.';

  @override
  String pickLevelTitle(String sport) {
    return 'Ваш уровень: $sport';
  }

  @override
  String get ratingProvisional => 'Предварительный';

  @override
  String ratingWithProvisional(String rating) {
    return '$rating · предварительный';
  }

  @override
  String ratedGames(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count игры в рейтинге',
      many: '$count игр в рейтинге',
      few: '$count игры в рейтинге',
      one: '$count игра в рейтинге',
    );
    return '$_temp0';
  }

  @override
  String get noRatingYet => 'Рейтинга пока нет';

  @override
  String get leaderboards => 'Таблицы лидеров';

  @override
  String leaderboardTitle(String city) {
    return 'Таблица лидеров · $city';
  }

  @override
  String leaderboardEmpty(String city) {
    return 'В городе $city пока нет подтверждённых результатов.';
  }

  @override
  String leaderboardGames(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count игры',
      many: '$count игр',
      few: '$count игры',
      one: '$count игра',
    );
    return '$_temp0';
  }

  @override
  String get retakeQuestionnaire => 'Пройти заново';

  @override
  String get ratingRangeLabel => 'Диапазон рейтинга';

  @override
  String ratingRangeValue(String range) {
    return 'Рейтинг $range';
  }

  @override
  String questionnaireTitle(String sport) {
    return '$sport: стартовый рейтинг';
  }

  @override
  String questionnaireStep(int n, int total) {
    return 'Вопрос $n из $total';
  }

  @override
  String questionnaireResult(String rating) {
    return 'Ваш стартовый рейтинг: $rating';
  }

  @override
  String questionnaireResultHint(int games) {
    return 'Он остаётся предварительным первые $games игр в рейтинге и меняется после каждого подтверждённого результата.';
  }

  @override
  String get backLabel => 'Назад';

  @override
  String get doneLabel => 'Готово';

  @override
  String get adminRatingLocked =>
      'Задаётся Actra. Чтобы изменить, обратитесь к разработчикам.';

  @override
  String get qYears => 'Как давно вы играете?';

  @override
  String get qYearsA0 => 'Меньше 6 месяцев';

  @override
  String get qYearsA1 => '6–24 месяца';

  @override
  String get qYearsA2 => '2–5 лет';

  @override
  String get qYearsA3 => 'Больше 5 лет';

  @override
  String get qOften => 'Как часто вы играете?';

  @override
  String get qOftenA0 => 'Редко';

  @override
  String get qOftenA1 => '2–3 раза в месяц';

  @override
  String get qOftenA2 => 'Каждую неделю';

  @override
  String get qOftenA3 => 'Несколько раз в неделю';

  @override
  String get qCompeted => 'Вы участвовали в соревнованиях?';

  @override
  String get qCompetedA0 => 'Никогда';

  @override
  String get qCompetedA1 => 'Товарищеские матчи со счётом';

  @override
  String get qCompetedA2 => 'Любительские турниры';

  @override
  String get qCompetedA3 => 'Регулярные турниры или лига';

  @override
  String get qPadelWall => 'Как вы играете от задней стенки?';

  @override
  String get qPadelWallA0 => 'Стараюсь избегать';

  @override
  String get qPadelWallA1 => 'Возвращаю медленные мячи';

  @override
  String get qPadelWallA2 => 'Возвращаю большинство мячей';

  @override
  String get qPadelWallA3 => 'Атакую от стенки';

  @override
  String get qPadelNet => 'У сетки…';

  @override
  String get qPadelNetA0 => 'Выхожу редко';

  @override
  String get qPadelNetA1 => 'Отбиваю с лёта лёгкие мячи';

  @override
  String get qPadelNetA2 => 'Держу сетку и играю с лёта с направлением';

  @override
  String get qPadelNetA3 => 'Завершаю розыгрыши ударами с лёта и смэшами';

  @override
  String get qTennisServe => 'Какая у вас подача?';

  @override
  String get qTennisServeA0 => 'Просто ввожу мяч в игру';

  @override
  String get qTennisServeA1 => 'Попадает, но медленно';

  @override
  String get qTennisServeA2 => 'Стабильная первая и вторая подача';

  @override
  String get qTennisServeA3 => 'Выигрываю ею очки';

  @override
  String get qTennisRally => 'В розыгрыше…';

  @override
  String get qTennisRallyA0 => 'Удерживаю в корте несколько мячей';

  @override
  String get qTennisRallyA1 => 'Играю в среднем темпе';

  @override
  String get qTennisRallyA2 => 'Контролирую направление и глубину';

  @override
  String get qTennisRallyA3 => 'Намеренно меняю темп и вращение';

  @override
  String get notifCategoryRatings => 'Рейтинг';

  @override
  String get notifCategoryTeams => 'Команды';

  @override
  String get notifGameFinishedScore => 'Игра закончилась. Введите счёт';

  @override
  String get notifGameFinishedRate => 'Игра закончилась. Оцените игру';

  @override
  String get notifScoreEntered =>
      'Счёт вашей игры внесён. Подтвердите или оспорьте его';

  @override
  String get notifScoreDisputed =>
      'Счёт вашей игры оспорен. Его проверит администратор Actra';

  @override
  String get notifScoreResolved =>
      'Администратор Actra проверил оспоренный счёт';

  @override
  String get notifScoreVoided => 'Счёт вашей игры аннулирован';

  @override
  String notifRatingUpdated(String from, String to) {
    return 'Ваш рейтинг изменился: $from → $to';
  }

  @override
  String get gameFinished => 'Игра завершена';

  @override
  String get scoreEnter => 'Внести счёт';

  @override
  String get scoreHostEnters =>
      'Счёт вносит организатор. Через 24 часа это сможет сделать любой игрок';

  @override
  String get scoreEntryClosed => 'Ввод счёта закрыт';

  @override
  String get scoreAwaiting => 'Ждёт подтверждения';

  @override
  String get scoreWaitingOtherSide => 'Ждём другую сторону';

  @override
  String get scoreConfirm => 'Подтвердить';

  @override
  String get scoreDispute => 'Оспорить';

  @override
  String get scoreEdit => 'Изменить';

  @override
  String get scoreConfirmedLabel => 'Счёт подтверждён';

  @override
  String get scoreDisputedLabel => 'Оспорен — его проверит администратор Actra';

  @override
  String get scoreVoidedLabel => 'Результат отменён Actra';

  @override
  String get scoreDisputeTitle => 'Оспорить счёт?';

  @override
  String get scoreDisputeMsg =>
      'Его проверит администратор Actra. До этого рейтинги не изменятся.';

  @override
  String get scoreDisputeReason => 'Причина (необязательно)';

  @override
  String get scoreWhoPlayed => 'Кто играл';

  @override
  String get scoreSingles => '1 на 1';

  @override
  String get scoreDoubles => '2 на 2';

  @override
  String get scorePartner => 'Ваш партнёр';

  @override
  String get scoreOpponent => 'Соперник';

  @override
  String get scoreOpponents => 'Соперники';

  @override
  String get scoreYourSide => 'Ваша сторона';

  @override
  String get scoreOtherSide => 'Другая сторона';

  @override
  String get scoreSets => 'Сеты';

  @override
  String get scoreAddSet => 'Добавить сет';

  @override
  String get scoreRemoveSet => 'Удалить сет';

  @override
  String get scoreMoreGames => 'Больше геймов';

  @override
  String get scoreFewerGames => 'Меньше геймов';

  @override
  String get pastGames => 'Прошедшие игры';

  @override
  String get noPastGames => 'За последние 30 дней игр не было';

  @override
  String get afterGameRate => 'Оцените других игроков. Голоса анонимны';

  @override
  String get voteUp => 'Оценить положительно';

  @override
  String get voteDown => 'Оценить отрицательно';

  @override
  String get noShowAction => 'Не было на игре';

  @override
  String get reportAction => 'Пожаловаться';

  @override
  String reportTitle(String name) {
    return 'Жалоба на игрока $name';
  }

  @override
  String get reportHint =>
      'Её рассмотрит администратор Actra. Игрок не узнает, кто на него пожаловался.';

  @override
  String get reportReasonLanguage => 'Оскорбления';

  @override
  String get reportReasonAggression => 'Агрессивное поведение';

  @override
  String get reportReasonFalseScore => 'Неверный счёт';

  @override
  String get reportReasonOther => 'Другое';

  @override
  String get reportDetails => 'Что случилось (необязательно)';

  @override
  String get reportSend => 'Отправить';

  @override
  String get reportSent => 'Жалоба отправлена';

  @override
  String get errAlreadyReported => 'Вы уже пожаловались на этого игрока';

  @override
  String get notifNoShowRecorded =>
      'Большинство игроков отметили, что вы не пришли на игру. Ваша надёжность снизилась';

  @override
  String sportsmanshipSummary(int percent, int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count голоса',
      many: '$count голосов',
      few: '$count голоса',
      one: '$count голос',
    );
    return '$percent% · $_temp0';
  }

  @override
  String get adminReview => 'Проверка';

  @override
  String adminReviewOpen(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Открыто: $count',
      zero: 'Ничего не ждёт',
    );
    return '$_temp0';
  }

  @override
  String reviewScoresTab(int count) {
    return 'Счёт · $count';
  }

  @override
  String reviewReportsTab(int count) {
    return 'Жалобы · $count';
  }

  @override
  String get reviewNoScores => 'Нет счетов на проверку';

  @override
  String get reviewNoReports => 'Нет открытых жалоб';

  @override
  String reviewDisputedBy(String name, String reason) {
    return 'Оспорено ($name): $reason';
  }

  @override
  String reviewDisputedByNoReason(String name) {
    return 'Оспорено: $name';
  }

  @override
  String get reviewNoShowFrozen => 'Заморожен: неявка';

  @override
  String get reviewFlaggedNoShow => 'Отмечен: неявка';

  @override
  String get reviewConfirm => 'Подтвердить';

  @override
  String get reviewCorrect => 'Исправить';

  @override
  String get reviewVoid => 'Аннулировать';

  @override
  String get reviewKeep => 'Оставить';

  @override
  String get reviewClose => 'Закрыть';

  @override
  String get reviewVoidScore => 'Аннулировать счёт';

  @override
  String get reviewConfirmTitle => 'Подтвердить этот счёт?';

  @override
  String get reviewConfirmMsg =>
      'Он засчитается как введён: рейтинги изменятся, игроки получат уведомление.';

  @override
  String get reviewVoidTitle => 'Аннулировать этот счёт?';

  @override
  String get reviewVoidMsg =>
      'Результат будет отменён окончательно. Изменения рейтингов вернутся, игроки получат уведомление.';

  @override
  String get reviewKeepTitle => 'Оставить этот счёт?';

  @override
  String get reviewKeepMsg =>
      'Он останется как есть и пропадёт из этого списка.';

  @override
  String get reviewCorrectTitle => 'Исправить счёт';

  @override
  String get reviewCorrectHint =>
      'Введите верные сеты. Рейтинги изменятся по введённому счёту, игроки получат уведомление.';

  @override
  String get reviewCloseTitle => 'Закрыть жалобу';

  @override
  String get reviewNote => 'Заметка (необязательно)';

  @override
  String reviewReportLine(String reporter, String target) {
    return '$reporter — жалоба на $target';
  }

  @override
  String reviewScoreLine(String sets) {
    return 'Счёт: $sets';
  }

  @override
  String errTeamLimit(int max) {
    return 'Можно создать не более $max команд, где вы капитан';
  }

  @override
  String get errCaptainCannotLeave =>
      'Перед уходом передайте роль капитана другому участнику';

  @override
  String get errTeamNameTaken =>
      'Команда с таким названием уже есть в этом городе и виде спорта';

  @override
  String notifTeamInvite(String actor, String team) {
    return '$actor приглашает вас в команду «$team»';
  }

  @override
  String notifTeamJoinRequest(String actor, String team) {
    return '$actor хочет вступить в команду «$team»';
  }

  @override
  String notifTeamJoinApproved(String team) {
    return 'Вы теперь в команде «$team»';
  }

  @override
  String notifTeamJoinDeclined(String team) {
    return 'Ваша заявка в команду «$team» отклонена';
  }

  @override
  String notifTeamRemoved(String team) {
    return 'Капитан исключил вас из команды «$team»';
  }

  @override
  String notifTeamCaptain(String team) {
    return 'Теперь вы капитан команды «$team»';
  }

  @override
  String notifTeamDeleted(String team) {
    return 'Команда «$team» удалена';
  }

  @override
  String get myTeams => 'Мои команды';

  @override
  String get noMyTeams => 'Вы пока не состоите в команде';

  @override
  String teamsInCity(String city) {
    return 'Команды · $city';
  }

  @override
  String get noTeamsForMySports =>
      'В этом городе пока нет команд по вашим видам спорта';

  @override
  String get showAllTeams => 'Показать все';

  @override
  String get showMySportsTeams => 'Только мои виды спорта';

  @override
  String get createTeam => 'Создать команду';

  @override
  String get teamOpen => 'Открытая';

  @override
  String get teamByApproval => 'По одобрению';

  @override
  String get teamJoin => 'Вступить в команду';

  @override
  String get teamRequestJoin => 'Подать заявку';

  @override
  String get teamRequestSent => 'Ваша заявка ждёт решения капитана';

  @override
  String get teamCancelRequest => 'Отозвать заявку';

  @override
  String get teamInvited => 'Вас пригласили в эту команду';

  @override
  String get teamAcceptInvite => 'Принять приглашение';

  @override
  String get teamLeave => 'Выйти из команды';

  @override
  String teamLeaveConfirm(String team) {
    return 'Выйти из команды «$team»?';
  }

  @override
  String get teamHandoverTitle => 'Выберите нового капитана';

  @override
  String get teamHandoverText =>
      'Передайте роль капитана участнику, после этого вы выйдете из команды.';

  @override
  String get teamHandoverEmpty =>
      'В команде больше никого нет. Вместо этого её можно удалить.';

  @override
  String get teamDelete => 'Удалить команду';

  @override
  String get teamCaptain => 'Капитан';

  @override
  String get teamMembersTitle => 'Участники';

  @override
  String get teamRequestsTitle => 'Заявки на вступление';

  @override
  String get teamMakeCaptain => 'Сделать капитаном';

  @override
  String teamMakeCaptainConfirm(String name) {
    return 'Сделать $name капитаном?';
  }

  @override
  String get teamMakeCaptainMsg => 'Вы останетесь в команде как участник.';

  @override
  String get teamRemoveMember => 'Исключить из команды';

  @override
  String teamRemoveConfirm(String name) {
    return 'Исключить $name из команды?';
  }

  @override
  String get teamRemove => 'Исключить';

  @override
  String get teamNew => 'Новая команда';

  @override
  String get teamEditTitle => 'Редактировать команду';

  @override
  String get teamChooseSport => 'Выберите вид спорта';

  @override
  String teamNameHelp(int min, int max) {
    return 'От $min до $max символов';
  }

  @override
  String get teamFixedHint =>
      'Вид спорта и город нельзя изменить после создания команды.';

  @override
  String get teamPolicyTitle => 'Кто может вступить';

  @override
  String get teamPolicyOpenHint => 'Любой может вступить сразу';

  @override
  String get teamPolicyApprovalHint => 'Капитан одобряет каждую заявку';

  @override
  String get inviteToTeam => 'Пригласить в команду';

  @override
  String get chooseTeamToInvite => 'Выберите команду';

  @override
  String get noTeamsToInvite => 'Нет вашей команды, куда можно пригласить';

  @override
  String get profileTeams => 'Команды';

  @override
  String reviewTeamsTab(int count) {
    return 'Команды · $count';
  }

  @override
  String get reviewNoTeams => 'Команд нет';

  @override
  String get whoCanJoin => 'Кто может присоединиться';

  @override
  String teamGameChoice(String team) {
    return 'Команда: $team';
  }

  @override
  String get openToEveryoneLabel => 'Открыть для всех, если есть места';

  @override
  String get openNever => 'Никогда';

  @override
  String openHoursBefore(int hours) {
    return 'За $hours ч';
  }

  @override
  String get teamUpcomingGamesTitle => 'Ближайшие игры';

  @override
  String get teamPostGame => 'Создать игру';

  @override
  String get teamNoGames => 'Ближайших игр команды нет';

  @override
  String teamGameOpens(String when) {
    return 'Откроется для всех · $when';
  }

  @override
  String notifTeamGamePosted(String team) {
    return 'Новая игра команды «$team»';
  }

  @override
  String teamHandoverConfirm(String name) {
    return 'Передать капитанство $name и выйти из команды?';
  }

  @override
  String get teamHandoverLeaveFailed =>
      'Роль капитана передана, но выйти из команды не удалось. Нажмите «Выйти из команды», чтобы попробовать снова.';

  @override
  String teamPlaysIn(String city) {
    return 'Эта команда играет в городе $city';
  }

  @override
  String get errAlreadyInTeam => 'Вы уже в этой команде';

  @override
  String get errAlreadyAskedTeam => 'Вы уже отправили заявку в эту команду';

  @override
  String get errCaptainOnly => 'Это может сделать только капитан';

  @override
  String get errWindowClosed => 'Время для этого уже прошло';

  @override
  String get auditScoreConfirm => 'Счёт подтверждён';

  @override
  String get auditScoreCorrect => 'Счёт исправлен';

  @override
  String get auditScoreVoid => 'Счёт аннулирован';

  @override
  String get auditScoreKeep => 'Счёт оставлен в силе';

  @override
  String get auditReportClosed => 'Жалоба закрыта';

  @override
  String get auditTeamDeleted => 'Команда удалена';

  @override
  String get reviewCloseReport => 'Закрыть жалобу';

  @override
  String playedCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Сыграли $count игрока',
      many: 'Сыграли $count игроков',
      few: 'Сыграли $count игрока',
      one: 'Сыграл $count игрок',
    );
    return '$_temp0';
  }

  @override
  String get tryAgain => 'Повторить';

  @override
  String get drawTitle => 'Сетка';

  @override
  String get roundFinal => 'Финал';

  @override
  String get roundSemiFinals => 'Полуфиналы';

  @override
  String get roundQuarterFinals => 'Четвертьфиналы';

  @override
  String roundNumber(int number) {
    return 'Раунд $number';
  }

  @override
  String get matchTbd => 'Определится';

  @override
  String get matchTimeTbd => 'Время уточняется';

  @override
  String get outcomeWalkover => 'Техническая победа';

  @override
  String get outcomeRetired => 'Отказ';

  @override
  String get outcomeDecider => 'Победа в решающей игре';

  @override
  String get outcomeNone => 'Без победителя';

  @override
  String get drawWinner => 'Победитель';

  @override
  String get drawRunnerUp => 'Второе место';

  @override
  String get tournamentFinished => 'Завершён';

  @override
  String groupLabel(String label) {
    return 'Группа $label';
  }

  @override
  String get tablePlayed => 'И';

  @override
  String get tableWon => 'В';

  @override
  String get tableLost => 'П';

  @override
  String get tablePoints => 'Очки';

  @override
  String get groupAdvancing => 'Выходит дальше';

  @override
  String get nextMatchTitle => 'Ваш следующий матч';

  @override
  String versusNames(String names) {
    return 'Соперник: $names';
  }

  @override
  String get myMatchesTitle => 'Мои матчи';

  @override
  String get manageTournament => 'Управление';

  @override
  String notifOrganizerAdded(String title) {
    return 'Вы стали организатором турнира: $title';
  }

  @override
  String notifOrganizerRemoved(String title) {
    return 'Вы больше не организатор турнира: $title';
  }

  @override
  String notifDrawPublished(String title) {
    return 'Сетка турнира опубликована: $title';
  }

  @override
  String notifDrawRedone(String title) {
    return 'Сетка турнира составлена заново: $title';
  }

  @override
  String notifWaitlistClosed(String title) {
    return 'Лист ожидания турнира закрыт: $title';
  }

  @override
  String notifMatchScheduled(String title) {
    return 'Время вашего матча назначено: $title';
  }

  @override
  String notifMatchResult(String title) {
    return 'Результат вашего матча внесён: $title';
  }

  @override
  String notifMatchCorrected(String title) {
    return 'Результат вашего матча исправлен: $title';
  }

  @override
  String notifEntryWithdrawn(String title) {
    return 'Вас сняли с сетки турнира: $title';
  }

  @override
  String notifCategoryWon(String category, String title) {
    return 'Вы победили в категории $category: $title!';
  }

  @override
  String notifCategoryWonPlain(String title) {
    return 'Вы победили: $title!';
  }

  @override
  String get tournamentsIRun => 'Турниры, которые я провожу';

  @override
  String get organizingEmpty => 'Вы не организуете ни одного турнира';

  @override
  String get organizersTitle => 'Организаторы';

  @override
  String get organizersHint =>
      'Организаторы составляют сетку, назначают время матчей и вносят счёт этого турнира';

  @override
  String get noOrganizers => 'Организаторов пока нет';

  @override
  String get addOrganizer => 'Добавить организатора';

  @override
  String get removeOrganizer => 'Убрать организатора';

  @override
  String get pickPlayerFirst => 'Сначала выберите игрока';

  @override
  String get notOrganizer =>
      'Эта страница доступна только организаторам турнира';

  @override
  String get manageSchedule => 'Расписание';

  @override
  String get manageScores => 'Счёт';

  @override
  String get entriesTitle => 'Заявки';

  @override
  String entriesCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count заявок',
      few: '$count заявки',
      one: '$count заявка',
      zero: 'Нет заявок',
    );
    return '$_temp0';
  }

  @override
  String get notPaidLabel => 'Не оплачено';

  @override
  String get drawStatusNone => 'Сетки ещё нет';

  @override
  String get drawStatusDraft => 'Черновик';

  @override
  String get drawStatusPublished => 'Опубликована';

  @override
  String get drawFormatLabel => 'Формат';

  @override
  String get formatKnockout => 'Плей-офф';

  @override
  String get formatGroups => 'Группы';

  @override
  String get groupSizeLabel => 'Размер группы';

  @override
  String get advancingLabel => 'Выходят из каждой группы';

  @override
  String get makeDraw => 'Составить сетку';

  @override
  String get makeDrawAgain => 'Составить сетку заново';

  @override
  String get drawOutdatedBanner => 'Устарела — составьте сетку заново';

  @override
  String get swapHint => 'Нажмите на две заявки, чтобы поменять их местами';

  @override
  String get byeLabel => 'Без соперника';

  @override
  String get publishDraw => 'Опубликовать';

  @override
  String get publishConfirmTitle => 'Опубликовать сетку?';

  @override
  String get publishConfirmText =>
      'Заявки фиксируются, лист ожидания закрывается. Все игроки категории получат уведомление.';

  @override
  String get drawPublishedNote => 'Опубликована: заявки зафиксированы';

  @override
  String get redoDraw => 'Переделать';

  @override
  String get redoConfirmTitle => 'Переделать сетку?';

  @override
  String get redoConfirmText =>
      'Опубликованная сетка удаляется, из зарегистрированных заявок составляется новый черновик. Игроки получат уведомление.';

  @override
  String calendarTournament(String title) {
    return 'Турнир: $title';
  }

  @override
  String get scheduleNoDraws =>
      'Опубликуйте сетку, чтобы назначать матчи и вносить счёт';

  @override
  String get scheduleUnscheduled => 'Без времени';

  @override
  String get scheduleDayEmpty => 'Матчей нет';

  @override
  String get scheduleMatchTitle => 'Время матча';

  @override
  String get scheduleCourtClosed => 'В этот день корт закрыт';

  @override
  String get clearTime => 'Убрать время';

  @override
  String get placeNoteLabel => 'Место (необязательно)';

  @override
  String get pickTime => 'Выберите время';

  @override
  String get matchClash =>
      'Игрок в это время в другом матче. Перенесите один из них';

  @override
  String get fillDay => 'Заполнить день';

  @override
  String get fillDayHint =>
      'Матчи без времени встают в свободные слоты выбранных кортов, по кругам';

  @override
  String get fillCourts => 'Корты';

  @override
  String get fillFrom => 'Начиная с';

  @override
  String get fillRun => 'Заполнить';

  @override
  String fillPlaced(int count) {
    return 'Назначено матчей: $count';
  }

  @override
  String get fillNotFitted => 'Не поместились';

  @override
  String get fillAllFitted => 'Все матчи поместились';

  @override
  String get scoresEmpty => 'Пока нет матчей для счёта';

  @override
  String get scoreCorrect => 'Исправить счёт';

  @override
  String get outcomePlayed => 'Сыгран';

  @override
  String get matchWinner => 'Кто победил?';

  @override
  String get deciderPrompt => 'Ничья: кто победил в решающей серии?';

  @override
  String get retiredHint => 'Введите счёт на момент остановки';

  @override
  String get matchActions => 'Действия с матчем';

  @override
  String withdrawEntry(String name) {
    return 'Снять: $name';
  }

  @override
  String get withdrawConfirmTitle => 'Снять заявку с турнира?';

  @override
  String get withdrawConfirmText =>
      'Несыгранные матчи станут техническими победами соперников, сыгранные сохранят счёт. Игроки получат уведомление.';

  @override
  String get withdrawAction => 'Снять';

  @override
  String get miniLandingTitle => 'Actra — ваше спортивное сообщество';

  @override
  String get miniLandingPitch =>
      'Бронируйте корты и поля, присоединяйтесь к играм, находите партнёров и записывайтесь на турниры в Ташкенте, Алматы и Астане.';

  @override
  String get miniLandingSoon => 'Приложение Actra скоро появится.';

  @override
  String get miniLandingOwners =>
      'Владельцы площадок управляют своей площадкой прямо здесь. Чтобы подключить площадку, напишите Actra.';

  @override
  String get miniSigningIn => 'Входим…';

  @override
  String get miniSignInFailed =>
      'Не удалось войти. Попробуйте ещё раз или закройте и снова откройте мини-приложение.';

  @override
  String get ownerPanelDefaultName => 'Владелец площадки';
}
