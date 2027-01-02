import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'Українська',
  code: 'ua',
  locale: 'uk',
  messages: {
    alert: {
      close: 'Закрити'
    },
    authForm: {
      hidePassword: 'Приховати пароль',
      separator: 'або',
      showPassword: 'Показати пароль',
      submit: 'Продовжити'
    },
    banner: {
      close: 'Закрити'
    },
    calendar: {
      label: 'Дата події',
      monthPicker: 'Вибір місяця',
      nextMonth: 'Наступний місяць',
      nextYear: 'Наступний рік',
      prevMonth: 'Попередній місяць',
      prevYear: 'Попередній рік',
      yearPicker: 'Вибір року'
    },
    carousel: {
      roledescription: 'карусель',
      slide: 'слайд',
      slideLabel: '{slide} з {total}',
      dots: 'Виберіть слайд для показу',
      goto: 'Перейти до {slide}',
      next: 'Далі',
      prev: 'Назад'
    },
    chatAttachment: {
      uploading: 'Завантаження',
      error: 'Не вдалося завантажити'
    },
    chatMessages: {
      autoScroll: 'Прокрутити вниз'
    },
    chatPrompt: {
      placeholder: 'Введіть ваше повідомлення…',
      queue: 'Повідомлення в черзі',
      sendNow: 'Надіслати зараз',
      edit: 'Редагувати',
      remove: 'Видалити'
    },
    chatPromptSubmit: {
      label: 'Надіслати',
      reload: 'Повторити',
      stop: 'Зупинити генерацію'
    },
    colorMode: {
      dark: 'Темна',
      light: 'Світла',
      switchToDark: 'Перемкнути на темну тему',
      switchToLight: 'Перемкнути на світлу тему',
      system: 'Системна'
    },
    commandPalette: {
      back: 'Назад',
      close: 'Закрити',
      noData: 'Немає даних',
      noMatch: 'Збігів не знайдено',
      placeholder: 'Введіть команду або пошук…',
      results: 'Результати'
    },
    contentSearch: {
      links: 'Результати',
      search: 'Результати',
      theme: 'Тема'
    },
    contentSearchButton: {
      label: 'Пошук…'
    },
    contentToc: {
      title: 'На цій сторінці'
    },
    dateTimePicker: {
      backToDate: 'До дати',
      openPicker: 'Відкрити вибір',
      hours: 'Години',
      minutes: 'Хвилини',
      presets: {
        today: 'Сьогодні',
        tomorrow: 'Завтра',
        endOfWeek: 'У кінці тижня',
        inAWeek: 'Через тиждень',
        endOfMonth: 'У кінці місяця'
      }
    },
    dropdownMenu: {
      noMatch: 'Немає відповідних даних',
      search: 'Пошук…'
    },
    dashboardSearch: {
      theme: 'Тема'
    },
    dashboardSearchButton: {
      label: 'Пошук…'
    },
    dashboardSidebarCollapse: {
      collapse: 'Згорнути бічну панель',
      expand: 'Розгорнути бічну панель'
    },
    dashboardSidebarToggle: {
      close: 'Закрити бічну панель',
      open: 'Відкрити бічну панель'
    },
    error: {
      clear: 'Спробувати знову'
    },
    fileUpload: {
      removeFile: 'Видалити {filename}'
    },
    header: {
      close: 'Закрити меню',
      open: 'Відкрити меню'
    },
    inputMenu: {
      create: 'Створити "{label}"',
      noData: 'Немає даних',
      noMatch: 'Збігів не знайдено',
      trigger: 'Показати варіанти'
    },
    inputNumber: {
      decrement: 'Зменшити',
      increment: 'Збільшити',
      roledescription: 'числове поле'
    },
    listbox: {
      noData: 'Немає даних',
      noMatch: 'Збігів не знайдено',
      search: 'Пошук…'
    },
    modal: {
      close: 'Закрити'
    },
    drawer: {
      close: 'Закрити'
    },
    editorEmojiMenu: {
      label: 'Емодзі'
    },
    editorMentionMenu: {
      label: 'Згадки'
    },
    editorSuggestionMenu: {
      label: 'Пропозиції'
    },
    pagination: {
      first: 'Перша сторінка',
      label: 'пагінація',
      last: 'Остання сторінка',
      next: 'Наступна сторінка',
      page: 'Сторінка {page}',
      prev: 'Попередня сторінка'
    },
    pricingTable: {
      caption: 'Порівняння тарифних планів'
    },
    prose: {
      codeCollapse: {
        closeText: 'Приховати',
        label: '{text} {name}',
        name: 'код',
        openText: 'Показати'
      },
      collapsible: {
        closeText: 'Приховати',
        label: '{text} {name}',
        name: 'властивості',
        openText: 'Показати'
      },
      pre: {
        copy: 'Копіювати код у буфер обміну',
        copied: 'Скопійовано'
      },
      prompt: {
        copy: 'Копіювати промпт',
        copied: 'Скопійовано',
        openIn: 'Відкрити в {name}'
      }
    },
    chatApproval: {
      approve: 'Підтвердити',
      reject: 'Відхилити',
      approved: 'Підтверджено',
      rejected: 'Відхилено',
      expired: 'Час минув',
      invalid: 'Потрібна перевірка',
      pending: 'Очікує',
      running: 'Виконується',
      success: 'Виконано',
      error: 'Помилка',
      before: 'Було',
      after: 'Стане'
    },
    chatFindBar: {
      search: 'Знайти в чаті',
      previous: 'Попередній збіг',
      next: 'Наступний збіг',
      close: 'Закрити пошук',
      noMatches: 'Немає збігів'
    },
    copyButton: {
      copy: 'Копіювати',
      copied: 'Скопійовано',
      error: 'Не вдалося скопіювати',
      unavailable: 'Буфер обміну недоступний'
    },
    chatAsk: {
      custom: 'Свій варіант',
      send: 'Відповісти',
      skip: 'Пропустити',
      skipped: 'Пропущено',
      answered: 'Відповідь отримано',
      expired: 'Час минув'
    },
    chatTurn: {
      pending: 'Очікування відповіді',
      running: 'У роботі',
      completed: 'Готово',
      stopped: 'Зупинено',
      error: 'Помилка',
      tools: 'Інструментів: {count}'
    },
    chatReasoning: {
      thinking: 'Думає…',
      thought: 'Подумав',
      thoughtFor: 'Думав {duration}'
    },
    sidebar: {
      close: 'Закрити',
      toggle: 'Перемкнути'
    },
    selectMenu: {
      clear: 'Очистити вибір (Delete)',
      create: 'Створити "{label}"',
      noData: 'Немає даних',
      noMatch: 'Збігів не знайдено',
      search: 'Пошук…'
    },
    slideover: {
      close: 'Закрити'
    },
    table: {
      noData: 'Немає даних'
    },
    toast: {
      close: 'Закрити'
    },
    sidebarLayout: {
      open: 'Відкрити навігацію',
      close: 'Закрити навігацію',
      slideoverTitle: 'Навігація',
      slideoverDescription: 'Навігація по вмісту'
    },
    breadcrumb: {
      label: 'навігаційний ланцюжок'
    },
    inputDate: {
      day: 'день',
      dayPeriod: 'AM/PM',
      empty: 'Порожньо',
      era: 'ера',
      hour: 'година',
      minute: 'хвилина',
      month: 'місяць',
      second: 'секунда',
      timeZoneName: 'часовий пояс',
      year: 'рік'
    },
    inputRating: {
      rate: 'Оцінити на {value} з {length}'
    },
    inputTime: {
      dayPeriod: 'AM/PM',
      hour: 'година',
      minute: 'хвилина',
      second: 'секунда',
      timeZoneName: 'часовий пояс'
    },
    pinInput: {
      input: 'PIN-код, символ {index} з {length}'
    },
    skeleton: {
      label: 'завантаження'
    },
    range: {
      max: 'Максимум',
      min: 'Мінімум',
      thumb: 'Повзунок',
      value: 'Значення {index} з {total}'
    },
    stepper: {
      announcement: 'Крок {step} з {total}',
      label: 'прогрес'
    },
    toaster: {
      label: 'Сповіщення',
      viewport: 'Сповіщення ({hotkey})'
    }
  }
})
