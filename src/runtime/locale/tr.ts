import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'Türkçe',
  code: 'tr',
  locale: 'tr',
  messages: {
    alert: {
      close: 'Kapat'
    },
    authForm: {
      hidePassword: 'Şifreyi gizle',
      separator: 'veya',
      showPassword: 'Şifreyi göster',
      submit: 'Devam et'
    },
    banner: {
      close: 'Kapat'
    },
    calendar: {
      label: 'Etkinlik tarihi',
      monthPicker: 'Ay seçici',
      nextMonth: 'Sonraki ay',
      nextYear: 'Sonraki yıl',
      prevMonth: 'Önceki ay',
      prevYear: 'Önceki yıl',
      yearPicker: 'Yıl seçici'
    },
    carousel: {
      roledescription: 'karusel',
      slide: 'slayt',
      slideLabel: '{slide} / {total}',
      dots: 'Görüntülenecek slaytı seç',
      goto: '{slide} slaydına git',
      next: 'Sonraki',
      prev: 'Önceki'
    },
    chatAttachment: {
      uploading: 'Yükleniyor',
      error: 'Yükleme başarısız'
    },
    chatMessages: {
      autoScroll: 'Aşağı kaydır'
    },
    chatPrompt: {
      placeholder: 'Mesajınızı buraya yazın…',
      queue: 'Sıradaki mesajlar',
      sendNow: 'Şimdi gönder',
      edit: 'Düzenle',
      remove: 'Kaldır'
    },
    chatPromptSubmit: {
      label: 'Gönder',
      reload: 'Tekrar dene',
      stop: 'Oluşturmayı durdur'
    },
    colorMode: {
      dark: 'Koyu',
      light: 'Açık',
      switchToDark: 'Koyu moda geç',
      switchToLight: 'Açık moda geç',
      system: 'Sistem'
    },
    commandPalette: {
      back: 'Geri',
      close: 'Kapat',
      noData: 'Veri yok',
      noMatch: 'Eşleşme bulunamadı',
      placeholder: 'Komut girin veya arayın…',
      results: 'Sonuçlar'
    },
    contentSearch: {
      links: 'Sonuçlar',
      search: 'Sonuçlar',
      theme: 'Tema'
    },
    contentSearchButton: {
      label: 'Ara…'
    },
    contentToc: {
      title: 'Bu sayfada'
    },
    dateTimePicker: {
      backToDate: 'Tarihe dön',
      openPicker: 'Seçiciyi aç',
      hours: 'Saat',
      minutes: 'Dakika',
      presets: {
        today: 'Bugün',
        tomorrow: 'Yarın',
        endOfWeek: 'Haftanın sonu',
        inAWeek: 'Bir hafta sonra',
        endOfMonth: 'Ay sonu'
      }
    },
    dropdownMenu: {
      noMatch: 'Eşleşen veri yok',
      search: 'Ara…'
    },
    dashboardSearch: {
      theme: 'Tema'
    },
    dashboardSearchButton: {
      label: 'Ara…'
    },
    dashboardSidebarCollapse: {
      collapse: 'Kenar çubuğunu daralt',
      expand: 'Kenar çubuğunu genişlet'
    },
    dashboardSidebarToggle: {
      close: 'Kenar çubuğunu kapat',
      open: 'Kenar çubuğunu aç'
    },
    error: {
      clear: 'Tekrar dene'
    },
    fileUpload: {
      removeFile: '{filename} dosyasını kaldır'
    },
    header: {
      close: 'Menüyü kapat',
      open: 'Menüyü aç'
    },
    inputMenu: {
      create: '"{label}" oluştur',
      noData: 'Veri yok',
      noMatch: 'Eşleşme bulunamadı',
      trigger: 'Seçenekleri göster'
    },
    inputNumber: {
      decrement: 'Azalt',
      increment: 'Artır',
      roledescription: 'sayı alanı'
    },
    listbox: {
      noData: 'Veri yok',
      noMatch: 'Eşleşen veri yok',
      search: 'Ara…'
    },
    modal: {
      close: 'Kapat'
    },
    drawer: {
      close: 'Kapat'
    },
    editorEmojiMenu: {
      label: 'Emojiler'
    },
    editorMentionMenu: {
      label: 'Bahsetmeler'
    },
    editorSuggestionMenu: {
      label: 'Öneriler'
    },
    pagination: {
      first: 'İlk sayfa',
      label: 'sayfalama',
      last: 'Son sayfa',
      next: 'Sonraki sayfa',
      page: 'Sayfa {page}',
      prev: 'Önceki sayfa'
    },
    pricingTable: {
      caption: 'Fiyat planları karşılaştırması'
    },
    prose: {
      codeCollapse: {
        closeText: 'gizle',
        label: '{name} {text}',
        name: 'Kodu',
        openText: 'göster'
      },
      collapsible: {
        closeText: 'gizle',
        label: '{name} {text}',
        name: 'Özellikleri',
        openText: 'göster'
      },
      pre: {
        copy: 'Kodu panoya kopyala',
        copied: 'Kopyalandı'
      },
      prompt: {
        copy: 'Komut istemini kopyala',
        copied: 'Kopyalandı',
        openIn: '{name} ile aç'
      }
    },
    chatApproval: {
      approve: 'Onayla',
      reject: 'Reddet',
      approved: 'Onaylandı',
      rejected: 'Reddedildi',
      expired: 'Süre doldu',
      invalid: 'İnceleme gerekli',
      pending: 'Bekliyor',
      running: 'Devam ediyor',
      success: 'Tamamlandı',
      error: 'Hata',
      before: 'Önce',
      after: 'Sonra'
    },
    chatFindBar: {
      search: 'Sohbette ara',
      previous: 'Önceki eşleşme',
      next: 'Sonraki eşleşme',
      close: 'Aramayı kapat',
      noMatches: 'Eşleşme yok'
    },
    copyButton: {
      copy: 'Kopyala',
      copied: 'Kopyalandı',
      error: 'Kopyalanamadı',
      unavailable: 'Pano kullanılamıyor'
    },
    chatAsk: {
      custom: 'Diğer yanıt',
      send: 'Yanıtla',
      skip: 'Atla',
      skipped: 'Atlandı',
      answered: 'Yanıtlandı',
      expired: 'Süre doldu'
    },
    chatTurn: {
      pending: 'Yanıt bekleniyor',
      running: 'İşleniyor',
      completed: 'Tamamlandı',
      stopped: 'Durduruldu',
      error: 'Hata',
      tools: 'Araçlar: {count}'
    },
    chatReasoning: {
      thinking: 'Düşünüyor…',
      thought: 'Düşünüldü',
      thoughtFor: '{duration} düşünüldü'
    },
    sidebar: {
      close: 'Kapat',
      toggle: 'Aç/kapat'
    },
    selectMenu: {
      clear: 'Seçimi temizle (Delete)',
      create: '"{label}" oluştur',
      noData: 'Veri yok',
      noMatch: 'Eşleşme bulunamadı',
      search: 'Ara…'
    },
    slideover: {
      close: 'Kapat'
    },
    table: {
      noData: 'Veri yok'
    },
    toast: {
      close: 'Kapat'
    },
    sidebarLayout: {
      open: 'Navigasyonu aç',
      close: 'Navigasyonu kapat',
      slideoverTitle: 'Navigasyon',
      slideoverDescription: 'İçerik navigasyonu'
    },
    breadcrumb: {
      label: 'içerik haritası'
    },
    inputDate: {
      day: 'gün',
      dayPeriod: 'ÖÖ/ÖS',
      empty: 'Boş',
      era: 'çağ',
      hour: 'saat',
      minute: 'dakika',
      month: 'ay',
      second: 'saniye',
      timeZoneName: 'saat dilimi',
      year: 'yıl'
    },
    inputRating: {
      rate: '{length} üzerinden {value} puan ver'
    },
    inputTime: {
      dayPeriod: 'ÖÖ/ÖS',
      hour: 'saat',
      minute: 'dakika',
      second: 'saniye',
      timeZoneName: 'saat dilimi'
    },
    pinInput: {
      input: 'PIN kodu, {index}. karakter (toplam {length})'
    },
    skeleton: {
      label: 'yükleniyor'
    },
    range: {
      max: 'Maksimum',
      min: 'Minimum',
      thumb: 'Kaydırıcı',
      value: '{index}. değer (toplam {total})'
    },
    stepper: {
      announcement: 'Adım {step}/{total}',
      label: 'ilerleme'
    },
    toaster: {
      label: 'Bildirim',
      viewport: 'Bildirimler ({hotkey})'
    }
  }
})
