import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'Русский',
  code: 'ru',
  locale: 'ru',
  messages: {
    alert: {
      close: 'Закрыть'
    },
    authForm: {
      hidePassword: 'Скрыть пароль',
      separator: 'или',
      showPassword: 'Показать пароль',
      submit: 'Продолжить'
    },
    banner: {
      close: 'Закрыть'
    },
    calendar: {
      label: 'Дата события',
      monthPicker: 'Выбор месяца',
      nextMonth: 'Следующий месяц',
      nextYear: 'Следующий год',
      prevMonth: 'Предыдущий месяц',
      prevYear: 'Предыдущий год',
      yearPicker: 'Выбор года'
    },
    carousel: {
      roledescription: 'карусель',
      slide: 'слайд',
      slideLabel: '{slide} из {total}',
      dots: 'Выберите слайд для отображения',
      goto: 'Перейти к слайду {slide}',
      next: 'Далее',
      prev: 'Назад'
    },
    chatAttachment: {
      uploading: 'Загрузка',
      error: 'Не удалось загрузить'
    },
    chatMessages: {
      autoScroll: 'Прокрутить вниз'
    },
    chatPrompt: {
      placeholder: 'Введите сообщение…',
      queue: 'Сообщения в очереди',
      sendNow: 'Отправить сейчас',
      edit: 'Редактировать',
      remove: 'Удалить'
    },
    chatPromptSubmit: {
      label: 'Отправить',
      reload: 'Повторить',
      stop: 'Остановить генерацию'
    },
    colorMode: {
      dark: 'Тёмная',
      light: 'Светлая',
      switchToDark: 'Переключить на тёмную тему',
      switchToLight: 'Переключить на светлую тему',
      system: 'Системная'
    },
    commandPalette: {
      back: 'Назад',
      close: 'Закрыть',
      noData: 'Нет данных',
      noMatch: 'Совпадений не найдено',
      placeholder: 'Введите команду или поиск…',
      results: 'Результаты'
    },
    contentSearch: {
      links: 'Результаты',
      search: 'Результаты',
      theme: 'Тема'
    },
    contentSearchButton: {
      label: 'Поиск…'
    },
    contentToc: {
      title: 'На этой странице'
    },
    dateTimePicker: {
      backToDate: 'К дате',
      openPicker: 'Открыть выбор',
      hours: 'Часы',
      minutes: 'Минуты',
      presets: {
        today: 'Сегодня',
        tomorrow: 'Завтра',
        endOfWeek: 'В конце недели',
        inAWeek: 'Через неделю',
        endOfMonth: 'В конце месяца'
      }
    },
    dropdownMenu: {
      noMatch: 'Нет подходящих данных',
      search: 'Поиск…'
    },
    dashboardSearch: {
      theme: 'Тема'
    },
    dashboardSearchButton: {
      label: 'Поиск…'
    },
    dashboardSidebarCollapse: {
      collapse: 'Свернуть боковую панель',
      expand: 'Развернуть боковую панель'
    },
    dashboardSidebarToggle: {
      close: 'Закрыть боковую панель',
      open: 'Открыть боковую панель'
    },
    error: {
      clear: 'Попробовать снова'
    },
    fileUpload: {
      removeFile: 'Удалить {filename}'
    },
    header: {
      close: 'Закрыть меню',
      open: 'Открыть меню'
    },
    inputMenu: {
      create: 'Создать "{label}"',
      noData: 'Нет данных',
      noMatch: 'Совпадений не найдено',
      trigger: 'Показать варианты'
    },
    inputNumber: {
      decrement: 'Уменьшить',
      increment: 'Увеличить',
      roledescription: 'числовое поле'
    },
    listbox: {
      noData: 'Нет данных',
      noMatch: 'Совпадений не найдено',
      search: 'Поиск…'
    },
    modal: {
      close: 'Закрыть'
    },
    drawer: {
      close: 'Закрыть'
    },
    editorEmojiMenu: {
      label: 'Эмодзи'
    },
    editorMentionMenu: {
      label: 'Упоминания'
    },
    editorSuggestionMenu: {
      label: 'Предложения'
    },
    pagination: {
      first: 'Первая страница',
      label: 'постраничная навигация',
      last: 'Последняя страница',
      next: 'Следующая страница',
      page: 'Страница {page}',
      prev: 'Предыдущая страница'
    },
    pricingTable: {
      caption: 'Сравнение тарифов'
    },
    prose: {
      codeCollapse: {
        closeText: 'Скрыть',
        label: '{text} {name}',
        name: 'код',
        openText: 'Показать'
      },
      collapsible: {
        closeText: 'Скрыть',
        label: '{text} {name}',
        name: 'свойства',
        openText: 'Показать'
      },
      pre: {
        copy: 'Скопировать код в буфер обмена',
        copied: 'Скопировано'
      },
      prompt: {
        copy: 'Скопировать промпт',
        copied: 'Скопировано',
        openIn: 'Открыть в {name}'
      }
    },
    chatApproval: {
      approve: 'Подтвердить',
      reject: 'Отклонить',
      approved: 'Подтверждено',
      rejected: 'Отклонено',
      expired: 'Время истекло',
      invalid: 'Требуется проверка',
      pending: 'Ожидает',
      running: 'Выполняется',
      success: 'Выполнено',
      error: 'Ошибка',
      before: 'Было',
      after: 'Станет'
    },
    chatFindBar: {
      search: 'Найти в переписке',
      previous: 'Предыдущее совпадение',
      next: 'Следующее совпадение',
      close: 'Закрыть поиск',
      noMatches: 'Нет совпадений'
    },
    copyButton: {
      copy: 'Копировать',
      copied: 'Скопировано',
      error: 'Не удалось скопировать',
      unavailable: 'Буфер обмена недоступен'
    },
    chatAsk: {
      custom: 'Свой вариант',
      send: 'Ответить',
      skip: 'Пропустить',
      skipped: 'Пропущено',
      answered: 'Ответ получен',
      expired: 'Время истекло'
    },
    chatTurn: {
      pending: 'Жду ответа',
      running: 'В работе',
      completed: 'Готово',
      stopped: 'Остановлено',
      error: 'Ошибка',
      tools: 'Инструментов: {count}'
    },
    chatReasoning: {
      thinking: 'Размышляет…',
      thought: 'Размышление завершено',
      thoughtFor: 'Размышление заняло {duration}'
    },
    sidebar: {
      close: 'Закрыть',
      toggle: 'Переключить'
    },
    selectMenu: {
      clear: 'Очистить выбор (Delete)',
      create: 'Создать "{label}"',
      noData: 'Нет данных',
      noMatch: 'Совпадений не найдено',
      search: 'Поиск…'
    },
    slideover: {
      close: 'Закрыть'
    },
    table: {
      noData: 'Нет данных'
    },
    toast: {
      close: 'Закрыть'
    },
    sidebarLayout: {
      open: 'Открыть навигацию',
      close: 'Закрыть навигацию',
      slideoverTitle: 'Навигация',
      slideoverDescription: 'Навигация по содержимому'
    },
    breadcrumb: {
      label: 'навигационная цепочка'
    },
    inputDate: {
      day: 'день',
      dayPeriod: 'AM/PM',
      empty: 'Пусто',
      era: 'эра',
      hour: 'час',
      minute: 'минута',
      month: 'месяц',
      second: 'секунда',
      timeZoneName: 'часовой пояс',
      year: 'год'
    },
    inputRating: {
      rate: 'Оценить на {value} из {length}'
    },
    inputTime: {
      dayPeriod: 'AM/PM',
      hour: 'час',
      minute: 'минута',
      second: 'секунда',
      timeZoneName: 'часовой пояс'
    },
    pinInput: {
      input: 'PIN-код, символ {index} из {length}'
    },
    skeleton: {
      label: 'загрузка'
    },
    range: {
      max: 'Максимум',
      min: 'Минимум',
      thumb: 'Ползунок',
      value: 'Значение {index} из {total}'
    },
    stepper: {
      announcement: 'Шаг {step} из {total}',
      label: 'прогресс'
    },
    toaster: {
      label: 'Уведомление',
      viewport: 'Уведомления ({hotkey})'
    }
  }
})
