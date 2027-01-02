import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'Deutsch',
  code: 'de',
  locale: 'de',
  messages: {
    alert: {
      close: 'Schließen'
    },
    authForm: {
      hidePassword: 'Passwort ausblenden',
      separator: 'oder',
      showPassword: 'Passwort anzeigen',
      submit: 'Weiter'
    },
    banner: {
      close: 'Schließen'
    },
    calendar: {
      label: 'Ereignisdatum',
      monthPicker: 'Monatsauswahl',
      nextMonth: 'Nächster Monat',
      nextYear: 'Nächstes Jahr',
      prevMonth: 'Vorheriger Monat',
      prevYear: 'Vorheriges Jahr',
      yearPicker: 'Jahresauswahl'
    },
    carousel: {
      roledescription: 'Karussell',
      slide: 'Folie',
      slideLabel: '{slide} von {total}',
      dots: 'Slide zum Anzeigen auswählen',
      goto: 'Zu {slide} gehen',
      next: 'Weiter',
      prev: 'Zurück'
    },
    chatAttachment: {
      uploading: 'Wird hochgeladen',
      error: 'Hochladen fehlgeschlagen'
    },
    chatMessages: {
      autoScroll: 'Nach unten scrollen'
    },
    chatPrompt: {
      placeholder: 'Geben Sie Ihre Nachricht hier ein…',
      queue: 'Nachrichten in der Warteschlange',
      sendNow: 'Jetzt senden',
      edit: 'Bearbeiten',
      remove: 'Entfernen'
    },
    chatPromptSubmit: {
      label: 'Senden',
      reload: 'Erneut versuchen',
      stop: 'Generierung stoppen'
    },
    colorMode: {
      dark: 'Dunkel',
      light: 'Hell',
      switchToDark: 'Zu Dunkelmodus wechseln',
      switchToLight: 'Zu Hellmodus wechseln',
      system: 'System'
    },
    commandPalette: {
      back: 'Zurück',
      close: 'Schließen',
      noData: 'Keine Daten',
      noMatch: 'Keine Übereinstimmungen gefunden',
      placeholder: 'Befehl eingeben oder suchen…',
      results: 'Ergebnisse'
    },
    contentSearch: {
      links: 'Ergebnisse',
      search: 'Ergebnisse',
      theme: 'Design'
    },
    contentSearchButton: {
      label: 'Suchen…'
    },
    contentToc: {
      title: 'Auf dieser Seite'
    },
    dateTimePicker: {
      backToDate: 'Zurück zum Datum',
      openPicker: 'Auswahl öffnen',
      hours: 'Stunden',
      minutes: 'Minuten',
      presets: {
        today: 'Heute',
        tomorrow: 'Morgen',
        endOfWeek: 'Ende der Woche',
        inAWeek: 'In einer Woche',
        endOfMonth: 'Monatsende'
      }
    },
    dropdownMenu: {
      noMatch: 'Keine passenden Daten',
      search: 'Suchen…'
    },
    dashboardSearch: {
      theme: 'Design'
    },
    dashboardSearchButton: {
      label: 'Suchen…'
    },
    dashboardSidebarCollapse: {
      collapse: 'Sidebar einklappen',
      expand: 'Sidebar ausklappen'
    },
    dashboardSidebarToggle: {
      close: 'Sidebar schließen',
      open: 'Sidebar öffnen'
    },
    error: {
      clear: 'Erneut versuchen'
    },
    fileUpload: {
      removeFile: '{filename} entfernen'
    },
    header: {
      close: 'Menü schließen',
      open: 'Menü öffnen'
    },
    inputMenu: {
      create: '"{label}" erstellen',
      noData: 'Keine Daten',
      noMatch: 'Keine Übereinstimmungen gefunden',
      trigger: 'Optionen anzeigen'
    },
    inputNumber: {
      decrement: 'Verringern',
      increment: 'Erhöhen',
      roledescription: 'Zahlenfeld'
    },
    listbox: {
      noData: 'Keine Daten',
      noMatch: 'Keine übereinstimmenden Daten',
      search: 'Suchen…'
    },
    modal: {
      close: 'Schließen'
    },
    drawer: {
      close: 'Schließen'
    },
    editorEmojiMenu: {
      label: 'Emojis'
    },
    editorMentionMenu: {
      label: 'Erwähnungen'
    },
    editorSuggestionMenu: {
      label: 'Vorschläge'
    },
    pagination: {
      first: 'Erste Seite',
      label: 'Seitennavigation',
      last: 'Letzte Seite',
      next: 'Nächste Seite',
      page: 'Seite {page}',
      prev: 'Vorherige Seite'
    },
    pricingTable: {
      caption: 'Preisplan-Vergleich'
    },
    prose: {
      codeCollapse: {
        closeText: 'ausblenden',
        label: '{name} {text}',
        name: 'Code',
        openText: 'einblenden'
      },
      collapsible: {
        closeText: 'ausblenden',
        label: '{name} {text}',
        name: 'Eigenschaften',
        openText: 'einblenden'
      },
      pre: {
        copy: 'Code in die Zwischenablage kopieren',
        copied: 'Kopiert'
      },
      prompt: {
        copy: 'Prompt kopieren',
        copied: 'Kopiert',
        openIn: 'In {name} öffnen'
      }
    },
    chatApproval: {
      approve: 'Bestätigen',
      reject: 'Ablehnen',
      approved: 'Bestätigt',
      rejected: 'Abgelehnt',
      expired: 'Zeit abgelaufen',
      invalid: 'Prüfung erforderlich',
      pending: 'Ausstehend',
      running: 'In Arbeit',
      success: 'Abgeschlossen',
      error: 'Fehler',
      before: 'Vorher',
      after: 'Nachher'
    },
    chatFindBar: {
      search: 'Im Chat suchen',
      previous: 'Vorheriger Treffer',
      next: 'Nächster Treffer',
      close: 'Suche schließen',
      noMatches: 'Keine Treffer'
    },
    copyButton: {
      copy: 'Kopieren',
      copied: 'Kopiert',
      error: 'Kopieren fehlgeschlagen',
      unavailable: 'Zwischenablage nicht verfügbar'
    },
    chatAsk: {
      custom: 'Andere Antwort',
      send: 'Antwort senden',
      skip: 'Überspringen',
      skipped: 'Übersprungen',
      answered: 'Beantwortet',
      expired: 'Zeit abgelaufen'
    },
    chatTurn: {
      pending: 'Warte auf Antwort',
      running: 'In Arbeit',
      completed: 'Abgeschlossen',
      stopped: 'Gestoppt',
      error: 'Fehler',
      tools: 'Werkzeuge: {count}'
    },
    chatReasoning: {
      thinking: 'Denkt…',
      thought: 'Gedankengang beendet',
      thoughtFor: 'Gedankengang dauerte {duration}'
    },
    sidebar: {
      close: 'Schließen',
      toggle: 'Umschalten'
    },
    selectMenu: {
      clear: 'Auswahl löschen (Delete)',
      create: '"{label}" erstellen',
      noData: 'Keine Daten',
      noMatch: 'Keine Übereinstimmungen gefunden',
      search: 'Suchen…'
    },
    slideover: {
      close: 'Schließen'
    },
    table: {
      noData: 'Keine Daten'
    },
    toast: {
      close: 'Schließen'
    },
    sidebarLayout: {
      open: 'Navigation öffnen',
      close: 'Navigation schließen',
      slideoverTitle: 'Navigation',
      slideoverDescription: 'Inhaltsnavigation'
    },
    breadcrumb: {
      label: 'Brotkrümelnavigation'
    },
    inputDate: {
      day: 'Tag',
      dayPeriod: 'AM/PM',
      empty: 'Leer',
      era: 'Epoche',
      hour: 'Stunde',
      minute: 'Minute',
      month: 'Monat',
      second: 'Sekunde',
      timeZoneName: 'Zeitzone',
      year: 'Jahr'
    },
    inputRating: {
      rate: 'Mit {value} von {length} bewerten'
    },
    inputTime: {
      dayPeriod: 'AM/PM',
      hour: 'Stunde',
      minute: 'Minute',
      second: 'Sekunde',
      timeZoneName: 'Zeitzone'
    },
    pinInput: {
      input: 'PIN-Code, Zeichen {index} von {length}'
    },
    skeleton: {
      label: 'wird geladen'
    },
    range: {
      max: 'Maximum',
      min: 'Minimum',
      thumb: 'Schieberegler',
      value: 'Wert {index} von {total}'
    },
    stepper: {
      announcement: 'Schritt {step} von {total}',
      label: 'Fortschritt'
    },
    toaster: {
      label: 'Benachrichtigung',
      viewport: 'Benachrichtigungen ({hotkey})'
    }
  }
})
