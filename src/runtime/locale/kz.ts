import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'Қазақша',
  code: 'kz',
  locale: 'kk',
  messages: {
    alert: {
      close: 'Жабу'
    },
    authForm: {
      hidePassword: 'Құпиясөзді жасыру',
      separator: 'немесе',
      showPassword: 'Құпиясөзді көрсету',
      submit: 'Жалғастыру'
    },
    banner: {
      close: 'Жабу'
    },
    calendar: {
      label: 'Оқиға күні',
      monthPicker: 'Айды таңдау',
      nextMonth: 'Келесі ай',
      nextYear: 'Келесі жыл',
      prevMonth: 'Алдыңғы ай',
      prevYear: 'Алдыңғы жыл',
      yearPicker: 'Жылды таңдау'
    },
    carousel: {
      roledescription: 'карусель',
      slide: 'слайд',
      slideLabel: '{slide} / {total}',
      dots: 'Көрсету үшін слайдты таңдаңыз',
      goto: '{slide} слайдына өту',
      next: 'Келесі',
      prev: 'Алдыңғы'
    },
    chatAttachment: {
      uploading: 'Жүктелуде',
      error: 'Жүктеу сәтсіз аяқталды'
    },
    chatMessages: {
      autoScroll: 'Төмен айналдыру'
    },
    chatPrompt: {
      placeholder: 'Хабарламаңызды осында енгізіңіз…',
      queue: 'Кезектегі хабарламалар',
      sendNow: 'Қазір жіберу',
      edit: 'Өңдеу',
      remove: 'Жою'
    },
    chatPromptSubmit: {
      label: 'Жіберу',
      reload: 'Қайталау',
      stop: 'Генерацияны тоқтату'
    },
    colorMode: {
      dark: 'Қараңғы',
      light: 'Жарық',
      switchToDark: 'Қараңғы режимге ауысу',
      switchToLight: 'Жарық режимге ауысу',
      system: 'Жүйелік'
    },
    commandPalette: {
      back: 'Артқа',
      close: 'Жабу',
      noData: 'Дерек жоқ',
      noMatch: 'Сәйкестіктер табылмады',
      placeholder: 'Команда енгізіңіз немесе іздеңіз…',
      results: 'Нәтижелер'
    },
    contentSearch: {
      links: 'Нәтижелер',
      search: 'Нәтижелер',
      theme: 'Тақырып'
    },
    contentSearchButton: {
      label: 'Іздеу…'
    },
    contentToc: {
      title: 'Осы бетте'
    },
    dateTimePicker: {
      backToDate: 'Күнге қайту',
      openPicker: 'Таңдағышты ашу',
      hours: 'Сағат',
      minutes: 'Минут',
      presets: {
        today: 'Бүгін',
        tomorrow: 'Ертең',
        endOfWeek: 'Апта соңы',
        inAWeek: 'Бір аптадан кейін',
        endOfMonth: 'Ай соңы'
      }
    },
    dropdownMenu: {
      noMatch: 'Сәйкес дерек жоқ',
      search: 'Іздеу…'
    },
    dashboardSearch: {
      theme: 'Тақырып'
    },
    dashboardSearchButton: {
      label: 'Іздеу…'
    },
    dashboardSidebarCollapse: {
      collapse: 'Бүйірлік тақтаны жию',
      expand: 'Бүйірлік тақтаны кеңейту'
    },
    dashboardSidebarToggle: {
      close: 'Бүйірлік тақтаны жабу',
      open: 'Бүйірлік тақтаны ашу'
    },
    error: {
      clear: 'Қайталап көру'
    },
    fileUpload: {
      removeFile: '{filename} жою'
    },
    header: {
      close: 'Мәзірді жабу',
      open: 'Мәзірді ашу'
    },
    inputMenu: {
      create: '"{label}" жасау',
      noData: 'Дерек жоқ',
      noMatch: 'Сәйкестіктер табылмады',
      trigger: 'Нұсқаларды көрсету'
    },
    inputNumber: {
      decrement: 'Кеміту',
      increment: 'Арттыру',
      roledescription: 'сандық өріс'
    },
    listbox: {
      noData: 'Деректер жоқ',
      noMatch: 'Сәйкес деректер жоқ',
      search: 'Іздеу…'
    },
    modal: {
      close: 'Жабу'
    },
    drawer: {
      close: 'Жабу'
    },
    editorEmojiMenu: {
      label: 'Эмодзилер'
    },
    editorMentionMenu: {
      label: 'Белгілеулер'
    },
    editorSuggestionMenu: {
      label: 'Ұсыныстар'
    },
    pagination: {
      first: 'Бірінші бет',
      label: 'беттеу',
      last: 'Соңғы бет',
      next: 'Келесі бет',
      page: '{page}-бет',
      prev: 'Алдыңғы бет'
    },
    pricingTable: {
      caption: 'Баға жоспарларын салыстыру'
    },
    prose: {
      codeCollapse: {
        closeText: 'жасыру',
        label: '{name} {text}',
        name: 'Кодты',
        openText: 'көрсету'
      },
      collapsible: {
        closeText: 'жасыру',
        label: '{name} {text}',
        name: 'Қасиеттерді',
        openText: 'көрсету'
      },
      pre: {
        copy: 'Кодты алмасу буферіне көшіру',
        copied: 'Көшірілді'
      },
      prompt: {
        copy: 'Нұсқауды көшіру',
        copied: 'Көшірілді',
        openIn: '{name} ішінде ашу'
      }
    },
    chatApproval: {
      approve: 'Растау',
      reject: 'Қабылдамау',
      approved: 'Расталды',
      rejected: 'Қабылданбады',
      expired: 'Уақыт аяқталды',
      invalid: 'Тексеру қажет',
      pending: 'Күтілуде',
      running: 'Орындалуда',
      success: 'Орындалды',
      error: 'Қате',
      before: 'Бұрын',
      after: 'Кейін'
    },
    chatFindBar: {
      search: 'Чаттан іздеу',
      previous: 'Алдыңғы нәтиже',
      next: 'Келесі нәтиже',
      close: 'Іздеуді жабу',
      noMatches: 'Нәтиже жоқ'
    },
    copyButton: {
      copy: 'Көшіру',
      copied: 'Көшірілді',
      error: 'Көшіру мүмкін болмады',
      unavailable: 'Алмасу буфері қолжетімсіз'
    },
    chatAsk: {
      custom: 'Басқа жауап',
      send: 'Жауап беру',
      skip: 'Өткізу',
      skipped: 'Өткізілді',
      answered: 'Жауап берілді',
      expired: 'Уақыт аяқталды'
    },
    chatTurn: {
      pending: 'Жауап күтілуде',
      running: 'Орындалуда',
      completed: 'Дайын',
      stopped: 'Тоқтатылды',
      error: 'Қате',
      tools: 'Құралдар: {count}'
    },
    chatReasoning: {
      thinking: 'Ойлануда…',
      thought: 'Ойлану аяқталды',
      thoughtFor: 'Ойлану {duration} созылды'
    },
    sidebar: {
      close: 'Жабу',
      toggle: 'Ауыстыру'
    },
    selectMenu: {
      clear: 'Таңдауды тазалау (Delete)',
      create: '"{label}" жасау',
      noData: 'Дерек жоқ',
      noMatch: 'Сәйкестіктер табылмады',
      search: 'Іздеу…'
    },
    slideover: {
      close: 'Жабу'
    },
    table: {
      noData: 'Дерек жоқ'
    },
    toast: {
      close: 'Жабу'
    },
    sidebarLayout: {
      open: 'Навигацияны ашу',
      close: 'Навигацияны жабу',
      slideoverTitle: 'Навигация',
      slideoverDescription: 'Мазмұн навигациясы'
    },
    breadcrumb: {
      label: 'навигациялық жол'
    },
    inputDate: {
      day: 'күн',
      dayPeriod: 'AM/PM',
      empty: 'Бос',
      era: 'дәуір',
      hour: 'сағат',
      minute: 'минут',
      month: 'ай',
      second: 'секунд',
      timeZoneName: 'уақыт белдеуі',
      year: 'жыл'
    },
    inputRating: {
      rate: '{length} ішінен {value} деп бағалау'
    },
    inputTime: {
      dayPeriod: 'AM/PM',
      hour: 'сағат',
      minute: 'минут',
      second: 'секунд',
      timeZoneName: 'уақыт белдеуі'
    },
    pinInput: {
      input: 'PIN код, {length} ішінен {index}-таңба'
    },
    skeleton: {
      label: 'жүктелуде'
    },
    range: {
      max: 'Максимум',
      min: 'Минимум',
      thumb: 'Жүгірткі',
      value: '{total} ішінен {index}-мән'
    },
    stepper: {
      announcement: '{total} ішінен {step}-қадам',
      label: 'прогресс'
    },
    toaster: {
      label: 'Хабарландыру',
      viewport: 'Хабарландырулар ({hotkey})'
    }
  }
})
