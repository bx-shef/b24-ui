import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'Italiano',
  code: 'it',
  locale: 'it',
  messages: {
    alert: {
      close: 'Chiudi'
    },
    authForm: {
      hidePassword: 'Nascondi password',
      separator: 'o',
      showPassword: 'Mostra password',
      submit: 'Continua'
    },
    banner: {
      close: 'Chiudi'
    },
    calendar: {
      label: 'Data dell\'evento',
      monthPicker: 'Selettore del mese',
      nextMonth: 'Mese successivo',
      nextYear: 'Anno successivo',
      prevMonth: 'Mese precedente',
      prevYear: 'Anno precedente',
      yearPicker: 'Selettore dell\'anno'
    },
    carousel: {
      roledescription: 'carosello',
      slide: 'diapositiva',
      slideLabel: '{slide} di {total}',
      dots: 'Seleziona la diapositiva da mostrare',
      goto: 'Vai a {slide}',
      next: 'Successivo',
      prev: 'Precedente'
    },
    chatAttachment: {
      uploading: 'Caricamento',
      error: 'Caricamento non riuscito'
    },
    chatMessages: {
      autoScroll: 'Scorri in fondo'
    },
    chatPrompt: {
      placeholder: 'Scrivi il tuo messaggio qui…',
      queue: 'Messaggi in coda',
      sendNow: 'Invia ora',
      edit: 'Modifica',
      remove: 'Rimuovi'
    },
    chatPromptSubmit: {
      label: 'Invia',
      reload: 'Riprova',
      stop: 'Interrompi generazione'
    },
    colorMode: {
      dark: 'Scuro',
      light: 'Chiaro',
      switchToDark: 'Passa alla modalità scura',
      switchToLight: 'Passa alla modalità chiara',
      system: 'Sistema'
    },
    commandPalette: {
      back: 'Indietro',
      close: 'Chiudi',
      noData: 'Nessun dato',
      noMatch: 'Nessun risultato trovato',
      placeholder: 'Inserisci comando o cerca…',
      results: 'Risultati'
    },
    contentSearch: {
      links: 'Risultati',
      search: 'Risultati',
      theme: 'Tema'
    },
    contentSearchButton: {
      label: 'Cerca…'
    },
    contentToc: {
      title: 'In questa pagina'
    },
    dateTimePicker: {
      backToDate: 'Torna alla data',
      openPicker: 'Apri selettore',
      hours: 'Ore',
      minutes: 'Minuti',
      presets: {
        today: 'Oggi',
        tomorrow: 'Domani',
        endOfWeek: 'Fine della settimana',
        inAWeek: 'Tra una settimana',
        endOfMonth: 'Fine mese'
      }
    },
    dropdownMenu: {
      noMatch: 'Nessun dato corrispondente',
      search: 'Cerca…'
    },
    dashboardSearch: {
      theme: 'Tema'
    },
    dashboardSearchButton: {
      label: 'Cerca…'
    },
    dashboardSidebarCollapse: {
      collapse: 'Comprimi sidebar',
      expand: 'Espandi sidebar'
    },
    dashboardSidebarToggle: {
      close: 'Chiudi sidebar',
      open: 'Apri sidebar'
    },
    error: {
      clear: 'Riprova'
    },
    fileUpload: {
      removeFile: 'Rimuovi {filename}'
    },
    header: {
      close: 'Chiudi menu',
      open: 'Apri menu'
    },
    inputMenu: {
      create: 'Crea "{label}"',
      noData: 'Nessun dato',
      noMatch: 'Nessun risultato trovato',
      trigger: 'Mostra opzioni'
    },
    inputNumber: {
      decrement: 'Decrementa',
      increment: 'Incrementa',
      roledescription: 'campo numerico'
    },
    listbox: {
      noData: 'Nessun dato',
      noMatch: 'Nessun dato corrispondente',
      search: 'Cerca…'
    },
    modal: {
      close: 'Chiudi'
    },
    drawer: {
      close: 'Chiudi'
    },
    editorEmojiMenu: {
      label: 'Emoji'
    },
    editorMentionMenu: {
      label: 'Menzioni'
    },
    editorSuggestionMenu: {
      label: 'Suggerimenti'
    },
    pagination: {
      first: 'Prima pagina',
      label: 'paginazione',
      last: 'Ultima pagina',
      next: 'Pagina seguente',
      page: 'Pagina {page}',
      prev: 'Pagina precedente'
    },
    pricingTable: {
      caption: 'Confronto piani tariffari'
    },
    prose: {
      codeCollapse: {
        closeText: 'Nascondi',
        label: '{text} {name}',
        name: 'codice',
        openText: 'Mostra'
      },
      collapsible: {
        closeText: 'Nascondi',
        label: '{text} {name}',
        name: 'proprietà',
        openText: 'Mostra'
      },
      pre: {
        copy: 'Copia il codice negli appunti',
        copied: 'Copiato'
      },
      prompt: {
        copy: 'Copia prompt',
        copied: 'Copiato',
        openIn: 'Apri in {name}'
      }
    },
    chatApproval: {
      approve: 'Approva',
      reject: 'Rifiuta',
      approved: 'Approvato',
      rejected: 'Rifiutato',
      expired: 'Tempo scaduto',
      invalid: 'Verifica necessaria',
      pending: 'In attesa',
      running: 'In corso',
      success: 'Completato',
      error: 'Errore',
      before: 'Prima',
      after: 'Dopo'
    },
    chatFindBar: {
      search: 'Cerca nella conversazione',
      previous: 'Risultato precedente',
      next: 'Risultato successivo',
      close: 'Chiudi ricerca',
      noMatches: 'Nessun risultato'
    },
    copyButton: {
      copy: 'Copia',
      copied: 'Copiato',
      error: 'Copia non riuscita',
      unavailable: 'Appunti non disponibili'
    },
    chatAsk: {
      custom: 'Altra risposta',
      send: 'Rispondi',
      skip: 'Salta',
      skipped: 'Saltato',
      answered: 'Risposta inviata',
      expired: 'Tempo scaduto'
    },
    chatTurn: {
      pending: 'In attesa di risposta',
      running: 'In corso',
      completed: 'Completato',
      stopped: 'Interrotto',
      error: 'Errore',
      tools: 'Strumenti: {count}'
    },
    chatReasoning: {
      thinking: 'Sta pensando…',
      thought: 'Ragionamento completato',
      thoughtFor: 'Il ragionamento ha impiegato {duration}'
    },
    sidebar: {
      close: 'Chiudi',
      toggle: 'Commuta'
    },
    selectMenu: {
      clear: 'Cancella selezione (Delete)',
      create: 'Crea "{label}"',
      noData: 'Nessun dato',
      noMatch: 'Nessun risultato trovato',
      search: 'Cerca…'
    },
    slideover: {
      close: 'Chiudi'
    },
    table: {
      noData: 'Nessun dato'
    },
    toast: {
      close: 'Chiudi'
    },
    sidebarLayout: {
      open: 'Apri navigazione',
      close: 'Chiudi navigazione',
      slideoverTitle: 'Navigazione',
      slideoverDescription: 'Navigazione contenuti'
    },
    breadcrumb: {
      label: 'percorso di navigazione'
    },
    inputDate: {
      day: 'giorno',
      dayPeriod: 'AM/PM',
      empty: 'Vuoto',
      era: 'era',
      hour: 'ora',
      minute: 'minuto',
      month: 'mese',
      second: 'secondo',
      timeZoneName: 'fuso orario',
      year: 'anno'
    },
    inputRating: {
      rate: 'Valuta {value} su {length}'
    },
    inputTime: {
      dayPeriod: 'AM/PM',
      hour: 'ora',
      minute: 'minuto',
      second: 'secondo',
      timeZoneName: 'fuso orario'
    },
    pinInput: {
      input: 'codice PIN, carattere {index} di {length}'
    },
    skeleton: {
      label: 'caricamento'
    },
    range: {
      max: 'Massimo',
      min: 'Minimo',
      thumb: 'Cursore',
      value: 'Valore {index} di {total}'
    },
    stepper: {
      announcement: 'Passaggio {step} di {total}',
      label: 'avanzamento'
    },
    toaster: {
      label: 'Notifica',
      viewport: 'Notifiche ({hotkey})'
    }
  }
})
