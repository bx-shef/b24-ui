import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'Polski',
  code: 'pl',
  locale: 'pl',
  messages: {
    alert: {
      close: 'Zamknij'
    },
    authForm: {
      hidePassword: 'Ukryj hasło',
      separator: 'lub',
      showPassword: 'Pokaż hasło',
      submit: 'Kontynuuj'
    },
    banner: {
      close: 'Zamknij'
    },
    calendar: {
      label: 'Data wydarzenia',
      monthPicker: 'Wybór miesiąca',
      nextMonth: 'Następny miesiąc',
      nextYear: 'Następny rok',
      prevMonth: 'Poprzedni miesiąc',
      prevYear: 'Poprzedni rok',
      yearPicker: 'Wybór roku'
    },
    carousel: {
      roledescription: 'karuzela',
      slide: 'slajd',
      slideLabel: '{slide} z {total}',
      dots: 'Wybierz slajd do wyświetlenia',
      goto: 'Przejdź do {slide}',
      next: 'Następny',
      prev: 'Poprzedni'
    },
    chatAttachment: {
      uploading: 'Przesyłanie',
      error: 'Nie udało się przesłać'
    },
    chatMessages: {
      autoScroll: 'Przewiń na dół'
    },
    chatPrompt: {
      placeholder: 'Wpisz swoją wiadomość…',
      queue: 'Wiadomości w kolejce',
      sendNow: 'Wyślij teraz',
      edit: 'Edytuj',
      remove: 'Usuń'
    },
    chatPromptSubmit: {
      label: 'Wyślij',
      reload: 'Spróbuj ponownie',
      stop: 'Zatrzymaj generowanie'
    },
    colorMode: {
      dark: 'Ciemny',
      light: 'Jasny',
      switchToDark: 'Przełącz na tryb ciemny',
      switchToLight: 'Przełącz na tryb jasny',
      system: 'Systemowy'
    },
    commandPalette: {
      back: 'Wstecz',
      close: 'Zamknij',
      noData: 'Brak danych',
      noMatch: 'Nie znaleziono pasujących wyników',
      placeholder: 'Wpisz polecenie lub szukaj…',
      results: 'Wyniki'
    },
    contentSearch: {
      links: 'Wyniki',
      search: 'Wyniki',
      theme: 'Motyw'
    },
    contentSearchButton: {
      label: 'Szukaj…'
    },
    contentToc: {
      title: 'Na tej stronie'
    },
    dateTimePicker: {
      backToDate: 'Wróć do daty',
      openPicker: 'Otwórz selektor',
      hours: 'Godziny',
      minutes: 'Minuty',
      presets: {
        today: 'Dzisiaj',
        tomorrow: 'Jutro',
        endOfWeek: 'Koniec tygodnia',
        inAWeek: 'Za tydzień',
        endOfMonth: 'Koniec miesiąca'
      }
    },
    dropdownMenu: {
      noMatch: 'Brak pasujących danych',
      search: 'Szukaj…'
    },
    dashboardSearch: {
      theme: 'Motyw'
    },
    dashboardSearchButton: {
      label: 'Szukaj…'
    },
    dashboardSidebarCollapse: {
      collapse: 'Zwiń panel boczny',
      expand: 'Rozwiń panel boczny'
    },
    dashboardSidebarToggle: {
      close: 'Zamknij panel boczny',
      open: 'Otwórz panel boczny'
    },
    error: {
      clear: 'Spróbuj ponownie'
    },
    fileUpload: {
      removeFile: 'Usuń {filename}'
    },
    header: {
      close: 'Zamknij menu',
      open: 'Otwórz menu'
    },
    inputMenu: {
      create: 'Utwórz "{label}"',
      noData: 'Brak danych',
      noMatch: 'Nie znaleziono pasujących wyników',
      trigger: 'Pokaż opcje'
    },
    inputNumber: {
      decrement: 'Zmniejsz',
      increment: 'Zwiększ',
      roledescription: 'pole liczbowe'
    },
    listbox: {
      noData: 'Brak danych',
      noMatch: 'Brak pasujących danych',
      search: 'Szukaj…'
    },
    modal: {
      close: 'Zamknij'
    },
    drawer: {
      close: 'Zamknij'
    },
    editorEmojiMenu: {
      label: 'Emoji'
    },
    editorMentionMenu: {
      label: 'Wzmianki'
    },
    editorSuggestionMenu: {
      label: 'Sugestie'
    },
    pagination: {
      first: 'Pierwsza strona',
      label: 'paginacja',
      last: 'Ostatnia strona',
      next: 'Następna strona',
      page: 'Strona {page}',
      prev: 'Poprzednia strona'
    },
    pricingTable: {
      caption: 'Porównanie planów cenowych'
    },
    prose: {
      codeCollapse: {
        closeText: 'Ukryj',
        label: '{text} {name}',
        name: 'kod',
        openText: 'Pokaż'
      },
      collapsible: {
        closeText: 'Ukryj',
        label: '{text} {name}',
        name: 'właściwości',
        openText: 'Pokaż'
      },
      pre: {
        copy: 'Skopiuj kod do schowka',
        copied: 'Skopiowano'
      },
      prompt: {
        copy: 'Skopiuj prompt',
        copied: 'Skopiowano',
        openIn: 'Otwórz w {name}'
      }
    },
    chatApproval: {
      approve: 'Zatwierdź',
      reject: 'Odrzuć',
      approved: 'Zatwierdzono',
      rejected: 'Odrzucono',
      expired: 'Czas minął',
      invalid: 'Wymaga sprawdzenia',
      pending: 'Oczekuje',
      running: 'W toku',
      success: 'Zakończono',
      error: 'Błąd',
      before: 'Przed',
      after: 'Po'
    },
    chatFindBar: {
      search: 'Znajdź w rozmowie',
      previous: 'Poprzedni wynik',
      next: 'Następny wynik',
      close: 'Zamknij wyszukiwanie',
      noMatches: 'Brak wyników'
    },
    copyButton: {
      copy: 'Kopiuj',
      copied: 'Skopiowano',
      error: 'Nie udało się skopiować',
      unavailable: 'Schowek niedostępny'
    },
    chatAsk: {
      custom: 'Inna odpowiedź',
      send: 'Odpowiedz',
      skip: 'Pomiń',
      skipped: 'Pominięto',
      answered: 'Odpowiedziano',
      expired: 'Czas minął'
    },
    chatTurn: {
      pending: 'Oczekiwanie na odpowiedź',
      running: 'W toku',
      completed: 'Gotowe',
      stopped: 'Zatrzymano',
      error: 'Błąd',
      tools: 'Narzędzia: {count}'
    },
    chatReasoning: {
      thinking: 'Myśli…',
      thought: 'Myślenie zakończone',
      thoughtFor: 'Myślenie zajęło {duration}'
    },
    sidebar: {
      close: 'Zamknij',
      toggle: 'Przełącz'
    },
    selectMenu: {
      clear: 'Wyczyść wybór (Delete)',
      create: 'Utwórz "{label}"',
      noData: 'Brak danych',
      noMatch: 'Nie znaleziono pasujących wyników',
      search: 'Szukaj…'
    },
    slideover: {
      close: 'Zamknij'
    },
    table: {
      noData: 'Brak danych'
    },
    toast: {
      close: 'Zamknij'
    },
    sidebarLayout: {
      open: 'Otwórz nawigację',
      close: 'Zamknij nawigację',
      slideoverTitle: 'Nawigacja',
      slideoverDescription: 'Nawigacja po treści'
    },
    breadcrumb: {
      label: 'ścieżka nawigacji'
    },
    inputDate: {
      day: 'dzień',
      dayPeriod: 'AM/PM',
      empty: 'Puste',
      era: 'era',
      hour: 'godzina',
      minute: 'minuta',
      month: 'miesiąc',
      second: 'sekunda',
      timeZoneName: 'strefa czasowa',
      year: 'rok'
    },
    inputRating: {
      rate: 'Oceń na {value} z {length}'
    },
    inputTime: {
      dayPeriod: 'AM/PM',
      hour: 'godzina',
      minute: 'minuta',
      second: 'sekunda',
      timeZoneName: 'strefa czasowa'
    },
    pinInput: {
      input: 'kod PIN, znak {index} z {length}'
    },
    skeleton: {
      label: 'ładowanie'
    },
    range: {
      max: 'Maksimum',
      min: 'Minimum',
      thumb: 'Suwak',
      value: 'Wartość {index} z {total}'
    },
    stepper: {
      announcement: 'Krok {step} z {total}',
      label: 'postęp'
    },
    toaster: {
      label: 'Powiadomienie',
      viewport: 'Powiadomienia ({hotkey})'
    }
  }
})
