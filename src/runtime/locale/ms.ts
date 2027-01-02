import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'Bahasa Melayu',
  code: 'ms',
  locale: 'ms',
  messages: {
    alert: {
      close: 'Tutup'
    },
    authForm: {
      hidePassword: 'Sembunyi kata laluan',
      separator: 'atau',
      showPassword: 'Tunjuk kata laluan',
      submit: 'Teruskan'
    },
    banner: {
      close: 'Tutup'
    },
    calendar: {
      label: 'Tarikh acara',
      monthPicker: 'Pemilih bulan',
      nextMonth: 'Bulan depan',
      nextYear: 'Tahun depan',
      prevMonth: 'Bulan lepas',
      prevYear: 'Tahun lepas',
      yearPicker: 'Pemilih tahun'
    },
    carousel: {
      roledescription: 'karusel',
      slide: 'slaid',
      slideLabel: '{slide} daripada {total}',
      dots: 'Pilih slaid untuk dipaparkan',
      goto: 'Pergi ke {slide}',
      next: 'Seterusnya',
      prev: 'Sebelumnya'
    },
    chatAttachment: {
      uploading: 'Memuat naik',
      error: 'Gagal memuat naik'
    },
    chatMessages: {
      autoScroll: 'Tatal ke bawah'
    },
    chatPrompt: {
      placeholder: 'Taip mesej anda di sini…',
      queue: 'Mesej dalam baris gilir',
      sendNow: 'Hantar sekarang',
      edit: 'Sunting',
      remove: 'Alih keluar'
    },
    chatPromptSubmit: {
      label: 'Hantar',
      reload: 'Cuba lagi',
      stop: 'Hentikan penjanaan'
    },
    colorMode: {
      dark: 'Gelap',
      light: 'Terang',
      switchToDark: 'Tukar ke mod gelap',
      switchToLight: 'Tukar ke mod terang',
      system: 'Sistem'
    },
    commandPalette: {
      back: 'Kembali',
      close: 'Tutup',
      noData: 'Tiada data',
      noMatch: 'Tiada padanan ditemui',
      placeholder: 'Masukkan arahan atau cari…',
      results: 'Keputusan'
    },
    contentSearch: {
      links: 'Keputusan',
      search: 'Keputusan',
      theme: 'Tema'
    },
    contentSearchButton: {
      label: 'Cari…'
    },
    contentToc: {
      title: 'Di halaman ini'
    },
    dateTimePicker: {
      backToDate: 'Kembali ke tarikh',
      openPicker: 'Buka pemilih',
      hours: 'Jam',
      minutes: 'Minit',
      presets: {
        today: 'Hari ini',
        tomorrow: 'Esok',
        endOfWeek: 'Akhir minggu',
        inAWeek: 'Seminggu lagi',
        endOfMonth: 'Akhir bulan'
      }
    },
    dropdownMenu: {
      noMatch: 'Tiada data yang sepadan',
      search: 'Cari…'
    },
    dashboardSearch: {
      theme: 'Tema'
    },
    dashboardSearchButton: {
      label: 'Cari…'
    },
    dashboardSidebarCollapse: {
      collapse: 'Runtuhkan bar sisi',
      expand: 'Kembangkan bar sisi'
    },
    dashboardSidebarToggle: {
      close: 'Tutup bar sisi',
      open: 'Buka bar sisi'
    },
    error: {
      clear: 'Cuba lagi'
    },
    fileUpload: {
      removeFile: 'Buang {filename}'
    },
    header: {
      close: 'Tutup menu',
      open: 'Buka menu'
    },
    inputMenu: {
      create: 'Cipta "{label}"',
      noData: 'Tiada data',
      noMatch: 'Tiada padanan ditemui',
      trigger: 'Tunjukkan pilihan'
    },
    inputNumber: {
      decrement: 'Kurangkan',
      increment: 'Tambahkan',
      roledescription: 'medan nombor'
    },
    listbox: {
      noData: 'Tiada data',
      noMatch: 'Tiada data yang sepadan',
      search: 'Cari…'
    },
    modal: {
      close: 'Tutup'
    },
    drawer: {
      close: 'Tutup'
    },
    editorEmojiMenu: {
      label: 'Emoji'
    },
    editorMentionMenu: {
      label: 'Sebutan'
    },
    editorSuggestionMenu: {
      label: 'Cadangan'
    },
    pagination: {
      first: 'Halaman pertama',
      label: 'penomboran halaman',
      last: 'Halaman terakhir',
      next: 'Halaman seterusnya',
      page: 'Halaman {page}',
      prev: 'Halaman sebelumnya'
    },
    pricingTable: {
      caption: 'Perbandingan pelan harga'
    },
    prose: {
      codeCollapse: {
        closeText: 'Sembunyi',
        label: '{text} {name}',
        name: 'kod',
        openText: 'Tunjuk'
      },
      collapsible: {
        closeText: 'Sembunyi',
        label: '{text} {name}',
        name: 'sifat',
        openText: 'Tunjuk'
      },
      pre: {
        copy: 'Salin kod ke papan klip',
        copied: 'Disalin'
      },
      prompt: {
        copy: 'Salin arahan',
        copied: 'Disalin',
        openIn: 'Buka dalam {name}'
      }
    },
    chatApproval: {
      approve: 'Luluskan',
      reject: 'Tolak',
      approved: 'Diluluskan',
      rejected: 'Ditolak',
      expired: 'Masa tamat',
      invalid: 'Semakan diperlukan',
      pending: 'Menunggu',
      running: 'Sedang berjalan',
      success: 'Selesai',
      error: 'Gagal',
      before: 'Sebelum',
      after: 'Selepas'
    },
    chatFindBar: {
      search: 'Cari dalam perbualan',
      previous: 'Hasil sebelumnya',
      next: 'Hasil seterusnya',
      close: 'Tutup carian',
      noMatches: 'Tiada hasil'
    },
    copyButton: {
      copy: 'Salin',
      copied: 'Disalin',
      error: 'Gagal menyalin',
      unavailable: 'Papan klip tidak tersedia'
    },
    chatAsk: {
      custom: 'Jawapan lain',
      send: 'Hantar jawapan',
      skip: 'Langkau',
      skipped: 'Dilangkau',
      answered: 'Dijawab',
      expired: 'Masa tamat'
    },
    chatTurn: {
      pending: 'Menunggu respons',
      running: 'Sedang diproses',
      completed: 'Selesai',
      stopped: 'Dihentikan',
      error: 'Ralat',
      tools: 'Alat: {count}'
    },
    chatReasoning: {
      thinking: 'Berfikir…',
      thought: 'Selesai berfikir',
      thoughtFor: 'Berfikir selama {duration}'
    },
    sidebar: {
      close: 'Tutup',
      toggle: 'Togol'
    },
    selectMenu: {
      clear: 'Kosongkan pilihan (Delete)',
      create: 'Cipta "{label}"',
      noData: 'Tiada data',
      noMatch: 'Tiada padanan ditemui',
      search: 'Cari…'
    },
    slideover: {
      close: 'Tutup'
    },
    table: {
      noData: 'Tiada data'
    },
    toast: {
      close: 'Tutup'
    },
    sidebarLayout: {
      open: 'Buka navigasi',
      close: 'Tutup navigasi',
      slideoverTitle: 'Navigasi',
      slideoverDescription: 'Navigasi kandungan'
    },
    breadcrumb: {
      label: 'jejak navigasi'
    },
    inputDate: {
      day: 'hari',
      dayPeriod: 'AM/PM',
      empty: 'Kosong',
      era: 'era',
      hour: 'jam',
      minute: 'minit',
      month: 'bulan',
      second: 'saat',
      timeZoneName: 'zon waktu',
      year: 'tahun'
    },
    inputRating: {
      rate: 'Beri nilai {value} daripada {length}'
    },
    inputTime: {
      dayPeriod: 'AM/PM',
      hour: 'jam',
      minute: 'minit',
      second: 'saat',
      timeZoneName: 'zon waktu'
    },
    pinInput: {
      input: 'kod PIN, aksara {index} daripada {length}'
    },
    skeleton: {
      label: 'memuatkan'
    },
    range: {
      max: 'Maksimum',
      min: 'Minimum',
      thumb: 'Peluncur',
      value: 'Nilai {index} daripada {total}'
    },
    stepper: {
      announcement: 'Langkah {step} daripada {total}',
      label: 'kemajuan'
    },
    toaster: {
      label: 'Pemberitahuan',
      viewport: 'Pemberitahuan ({hotkey})'
    }
  }
})
