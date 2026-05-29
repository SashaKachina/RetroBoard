/**
 * Центральный каталог пользовательских строк портала.
 *
 * Все тексты UI, серверных ошибок и метаданных хранятся здесь, чтобы их
 * можно было правки в одном месте. Бренд «QA Retro» оставлен как есть,
 * остальной интерфейс переведён на русский.
 */

export const messages = {
  common: {
    cancel: "Отмена",
    save: "Сохранить",
    saving: "Сохраняем…",
    delete: "Удалить",
    edit: "Редактировать",
    retry: "Повторить",
    back: "На главную",
    backToBoard: "К доске",
    logout: "Выйти",
    close: "Закрыть",
  },
  brand: {
    title: "QA Retro",
    subtitle: "Доска",
  },
  metadata: {
    title: "QA Retro Board",
    description: "SaaS-подобная доска для ретро функциональной QA-команды.",
  },
  columns: {
    good: {
      title: "Что было хорошо",
      shortTitle: "Хорошо",
      description: "Практики, решения и моменты, которые стоит сохранить.",
    },
    bad: {
      title: "Что было плохо",
      shortTitle: "Плохо",
      description: "Боли, блокеры и повторяющиеся проблемы в QA-процессе.",
    },
    improvement: {
      title: "Что будем делать, чтобы улучшить ситуацию",
      shortTitle: "Улучшения",
      description: "Конкретные действия, эксперименты и договорённости.",
    },
  },
  landing: {
    adminSettingsLink: "Настройки админа",
    telegramLoginLink: "Войти через Telegram",
    telegramLoginError:
      "Не удалось выполнить вход через Telegram. Попробуйте ещё раз.",
    audiencePill: "Для QA-команды 5–10 человек",
    heroTitle: "Простая доска для редкого, но полезного QA-ретро",
    heroDescription:
      "Соберите наблюдения по качеству, обсудите проблемы и зафиксируйте конкретные улучшения без Jira-шумов, сложных ролей и лишнего обучения.",
    titlePlaceholder: "Название ретро",
    titleAriaLabel: "Название ретро",
    submit: "Создать ретро",
    submitInProgress: "Создаём…",
    featureOpenLink: "Открытая ссылка",
    featureFlexibleTimer: "Гибкий таймер",
    featurePdfPngReport: "PDF и PNG отчёт",
    preview: {
      eyebrow: "Предпросмотр",
      title: "QA Retro · Спринт 24",
      activeBadge: "Активно",
      cards: {
        good: [
          "Регрессы стали стабильнее",
          "Быстро нашли критичные дефекты",
        ],
        bad: [
          "Много ручной рутины",
          "Не хватало прозрачности по рискам",
        ],
        improvement: [
          "Обновить чек-листы",
          "Выделить время на автотесты",
        ],
      },
    },
  },
  board: {
    defaultTitle: "QA Retro",
    statusActive: "Активно",
    statusCompleted: "Завершено",
    copyLink: "Ссылка",
    copyLinkSuccess: "Ссылка скопирована",
    complete: "Завершить",
    completeConfirmTitle: "Завершить ретро?",
    completeConfirmDescription:
      "Доска останется доступной по ссылке и в отчёте, но статус сменится на «Завершено».",
    completeConfirmAction: "Завершить",
    completeSuccess: "Ретро завершено",
    completeFailed: "Не удалось завершить ретро",
    createFailed: "Не удалось создать доску",
    loadingTitle: "Загружаем доску",
    loadingDescription: "Проверяем ссылку и состояние ретро.",
    unavailableTitle: "Доска не открылась",
    unavailableFallback: "Проверьте ссылку и попробуйте снова.",
    completedBannerTitle: "Ретро завершено",
    completedBannerDescription:
      "Доску можно читать, экспортировать и открыть по ссылке.",
  },
  cards: {
    composer: {
      textPlaceholder: "Что сказать команде?",
      authorPlaceholder: "Автор (опционально)",
      add: "Добавить",
      adding: "Добавляем…",
      emptyError: "Добавьте текст карточки",
      addedSuccess: "Карточка добавлена",
      addFailed: "Не удалось добавить карточку",
    },
    edit: {
      title: "Редактировать карточку",
      description: "Обновите формулировку без изменения истории ретро.",
      textLabel: "Текст",
      authorLabel: "Автор",
      authorPlaceholder: "Не указан",
      emptyError: "Карточка не может быть пустой",
      updatedSuccess: "Карточка обновлена",
      updateFailed: "Не удалось обновить карточку",
    },
    delete: {
      title: "Удалить карточку?",
      description:
        "Действие нельзя отменить. Текст карточки будет удалён с доски.",
      deletedSuccess: "Карточка удалена",
      deleteFailed: "Не удалось удалить карточку",
    },
    actions: {
      menuAriaLabel: "Действия карточки",
      menuLabel: "Действия",
      edit: "Редактировать",
      delete: "Удалить",
      move: "Переместить",
      movedSuccess: "Карточка перемещена",
      moveFailed: "Не удалось переместить карточку",
    },
    empty: {
      title: "Пока пусто",
      hint: "Добавьте первую карточку выше",
    },
    item: {
      authorMissing: "Автор не указан",
    },
  },
  timer: {
    eyebrow: "Таймер брейншторма",
    durationLabel: "Длительность",
    startAriaLabel: "Старт",
    pauseAriaLabel: "Пауза",
    resumeAriaLabel: "Продолжить",
    resetAriaLabel: "Сброс",
  },
  music: {
    panel: {
      eyebrow: "Музыка",
      idleTitle: "Музыка не включена",
      missingTrack: "Музыкальная тема недоступна",
      enableSound: "Включить звук",
      sessionThemeLabel: "Тема сессии",
      trackSelectPlaceholder: "Выберите mp3",
      play: "Включить",
      stop: "Стоп",
      volume: "Громкость",
      volumeAriaLabel: "Громкость музыки",
      mute: "Mute",
      unmute: "Включить",
      emptyHint: "Музыкальные темы появятся здесь после загрузки в настройках.",
      updateFailed: "Не удалось обновить музыку",
    },
    admin: {
      uploadSectionTitle: "Загрузить тему",
      uploadSectionHint: "MP3 до 50MB. Названия видны фасилитатору на доске.",
      titleLabel: "Название темы",
      titlePlaceholder: "Например, Focus flow",
      fileLabel: "MP3 файл",
      upload: "Загрузить тему",
      uploading: "Загружаем…",
      listSectionTitle: "Загруженные темы",
      listSectionHint: "Эти треки появятся в выпадающем списке музыки на доске.",
      loading: "Загрузка…",
      emptyTitle: "Пока нет музыкальных тем",
      emptyHint: "Загрузите первый трек выше",
      itemTitleLabel: "Название",
      uploadInvalid: "Проверьте название и mp3 файл",
      uploadInvalidDescription: "Нужен mp3 до 50MB с типом audio/mpeg.",
      uploadSuccess: "Музыкальная тема загружена",
      uploadFailed: "Не удалось загрузить mp3",
      titleLengthError: "Название должно быть от 1 до 80 символов",
      renameSuccess: "Название темы сохранено",
      renameFailed: "Не удалось сохранить название",
      loadFailed: "Не удалось загрузить музыкальные темы",
    },
  },
  export: {
    button: "Экспорт",
    menuLabel: "Скачать отчёт",
    pdfReport: "PDF-отчёт",
    pngReport: "PNG-отчёт",
    failed: "Экспорт не удался",
    report: {
      eyebrow: "Отчёт QA Retro",
      statusActive: "Активно",
      statusCompleted: "Завершено",
      metricTotal: "Всего",
      metricGood: "Хорошо",
      metricBad: "Плохо",
      metricActions: "Действия",
      noCards: "Карточек нет",
      improvementActionsTitle: "Действия по улучшению",
      noImprovementActions: "Действий по улучшению пока нет.",
    },
  },
  theme: {
    toggleAriaLabel: "Переключить тему",
    light: "Светлая тема",
    dark: "Тёмная тема",
  },
  admin: {
    eyebrow: "Админ",
    settingsTitle: "Настройки доски",
    settingsDescription:
      "Управление музыкальными темами для брейншторм-сессий.",
    deniedTitle: "Доступ ограничен",
    deniedDescription:
      "Раздел администратора недоступен для вашего Telegram-аккаунта.",
    telegramIdLabel: "Ваш Telegram ID:",
  },
  notFound: {
    metadataTitle: "404 — страница не найдена · QA Retro",
    badge: "Ошибка 404",
    title: "Страница ушла в ретро без вас",
    description:
      "Ссылка могла устареть, содержать опечатку или вести на доску, которую уже удалили. Вернитесь на главную и создайте новое ретро.",
    hints: ["Проверьте ссылку", "Доска могла быть удалена"],
    illustrationEyebrow: "Пустая доска",
    illustrationTitle: "QA Retro · ???",
    illustrationStatus: "Не найдено",
    illustrationFooter: "Здесь могла быть ваша доска — но маршрут не совпал.",
    missingCardLabel: "Карточка",
  },
  devBanner: {
    serverUnreachablePrefix: "Сервер приложения не отвечает. Запустите ",
    serverUnreachableCommand: "pnpm run dev",
    serverUnreachableMiddle: " и откройте адрес из терминала (обычно ",
    serverUnreachableUrl: "http://localhost:3000",
    serverUnreachableSuffix: ").",
  },
  errors: {
    generic: "Что-то пошло не так. Попробуйте ещё раз.",
    requestFailed: "Запрос не выполнен. Попробуйте ещё раз.",
    apiUnavailable:
      "Не удалось связаться с сервером. Запустите `pnpm run dev` и откройте адрес из вывода терминала (обычно http://localhost:3000).",
    insecureContext:
      "Откройте приложение по http://localhost или через HTTPS. На сетевом IP по обычному HTTP браузер блокирует Web Crypto, и доску нельзя зашифровать.",
    validation: "Проверьте введённые данные.",
    boardNotFound: "Доска не найдена.",
    cardNotFound: "Карточка не найдена.",
    musicTrackNotFound: "Музыкальная тема не найдена.",
    musicFileNotFound: "Музыкальный файл не найден.",
    completedReadOnly: "Завершённое ретро доступно только для чтения.",
    encryptedBoardInvalid: "Зашифрованные данные доски повреждены.",
    encryptionKeyMissing:
      "Ключ шифрования не найден. Откройте доску по приватной ссылке.",
    encryptionKeyInvalid:
      "Ключ шифрования некорректен. Откройте доску по приватной ссылке.",
    encryptedDataInvalid:
      "Зашифрованные данные доски невозможно расшифровать этой ссылкой.",
    webCryptoUnavailable:
      "Шифрование недоступно: откройте приложение по http://localhost или через HTTPS. На сетевом IP по обычному HTTP браузер блокирует Web Crypto.",
  },
} as const;

/** Подпись для тоста «Экспорт {FORMAT} готов». */
export function formatExportReady(format: string) {
  return `Экспорт ${format.toUpperCase()} готов`;
}

/** Подпись «N карточек» с корректным склонением. */
export function formatCardsCount(count: number) {
  return `${count} ${pluralizeRu(count, ["карточка", "карточки", "карточек"])}`;
}

/** Подпись «N участников» с корректным склонением. */
export function formatParticipantsCount(count: number) {
  return `${count} ${pluralizeRu(count, ["участник", "участника", "участников"])}`;
}

/** Подпись «N действий» с корректным склонением. */
export function formatActionsCount(count: number) {
  return `${count} ${pluralizeRu(count, ["действие", "действия", "действий"])}`;
}

/** Подпись «N минут» с корректным склонением. */
export function formatMinutes(count: number) {
  return `${count} ${pluralizeRu(count, ["минута", "минуты", "минут"])}`;
}

/**
 * Выбирает форму существительного для русского числа.
 * `forms[0]` — 1, 21, 31… `forms[1]` — 2–4, 22–24… `forms[2]` — 0, 5–20, 25–30…
 */
function pluralizeRu(count: number, forms: readonly [string, string, string]) {
  const abs = Math.abs(count) % 100;
  const lastDigit = abs % 10;

  if (abs >= 11 && abs <= 14) {
    return forms[2];
  }

  if (lastDigit === 1) {
    return forms[0];
  }

  if (lastDigit >= 2 && lastDigit <= 4) {
    return forms[1];
  }

  return forms[2];
}
