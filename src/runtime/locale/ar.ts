import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'العربية',
  code: 'ar',
  locale: 'ar',
  dir: 'rtl',
  messages: {
    alert: {
      close: 'إغلاق'
    },
    authForm: {
      hidePassword: 'إخفاء كلمة المرور',
      separator: 'أو',
      showPassword: 'إظهار كلمة المرور',
      submit: 'متابعة'
    },
    banner: {
      close: 'إغلاق'
    },
    calendar: {
      label: 'تاريخ الحدث',
      monthPicker: 'منتقي الشهر',
      nextMonth: 'الشهر التالي',
      nextYear: 'السنة القادمة',
      prevMonth: 'الشهر السابق',
      prevYear: 'السنة السابقة',
      yearPicker: 'منتقي السنة'
    },
    carousel: {
      roledescription: 'عرض شرائح',
      slide: 'شريحة',
      slideLabel: '{slide} من {total}',
      dots: 'اختر الشريحة لعرضها',
      goto: 'انتقل إلى {slide}',
      next: 'التالي',
      prev: 'السابق'
    },
    chatAttachment: {
      uploading: 'جارٍ الرفع',
      error: 'فشل الرفع'
    },
    chatMessages: {
      autoScroll: 'التمرير إلى الأسفل'
    },
    chatPrompt: {
      placeholder: 'أدخل رسالتك هنا…',
      queue: 'الرسائل في قائمة الانتظار',
      sendNow: 'إرسال الآن',
      edit: 'تعديل',
      remove: 'إزالة'
    },
    chatPromptSubmit: {
      label: 'إرسال',
      reload: 'إعادة المحاولة',
      stop: 'إيقاف التوليد'
    },
    colorMode: {
      dark: 'داكن',
      light: 'فاتح',
      switchToDark: 'التبديل إلى الوضع الداكن',
      switchToLight: 'التبديل إلى الوضع الفاتح',
      system: 'النظام'
    },
    commandPalette: {
      back: 'رجوع',
      close: 'إغلاق',
      noData: 'لا توجد بيانات',
      noMatch: 'لم يتم العثور على نتائج',
      placeholder: 'أدخل أمرًا أو ابحث…',
      results: 'النتائج'
    },
    contentSearch: {
      links: 'النتائج',
      search: 'النتائج',
      theme: 'السمة'
    },
    contentSearchButton: {
      label: 'بحث…'
    },
    contentToc: {
      title: 'في هذه الصفحة'
    },
    dateTimePicker: {
      backToDate: 'العودة إلى التاريخ',
      openPicker: 'افتح المنتقي',
      hours: 'ساعات',
      minutes: 'دقائق',
      presets: {
        today: 'اليوم',
        tomorrow: 'غدًا',
        endOfWeek: 'نهاية الأسبوع',
        inAWeek: 'بعد أسبوع',
        endOfMonth: 'نهاية الشهر'
      }
    },
    dropdownMenu: {
      noMatch: 'لا توجد بيانات مطابقة',
      search: 'بحث…'
    },
    dashboardSearch: {
      theme: 'السمة'
    },
    dashboardSearchButton: {
      label: 'بحث…'
    },
    dashboardSidebarCollapse: {
      collapse: 'طي الشريط الجانبي',
      expand: 'توسيع الشريط الجانبي'
    },
    dashboardSidebarToggle: {
      close: 'إغلاق الشريط الجانبي',
      open: 'فتح الشريط الجانبي'
    },
    error: {
      clear: 'حاول مرة أخرى'
    },
    fileUpload: {
      removeFile: 'إزالة {filename}'
    },
    header: {
      close: 'إغلاق القائمة',
      open: 'فتح القائمة'
    },
    inputMenu: {
      create: 'إنشاء "{label}"',
      noData: 'لا توجد بيانات',
      noMatch: 'لم يتم العثور على نتائج',
      trigger: 'إظهار الخيارات'
    },
    inputNumber: {
      decrement: 'إنقاص',
      increment: 'زيادة',
      roledescription: 'حقل رقمي'
    },
    listbox: {
      noData: 'لا توجد بيانات',
      noMatch: 'لا توجد بيانات مطابقة',
      search: 'بحث…'
    },
    modal: {
      close: 'إغلاق'
    },
    drawer: {
      close: 'إغلاق'
    },
    editorEmojiMenu: {
      label: 'الرموز التعبيرية'
    },
    editorMentionMenu: {
      label: 'الإشارات'
    },
    editorSuggestionMenu: {
      label: 'الاقتراحات'
    },
    pagination: {
      first: 'الصفحة الأولى',
      label: 'ترقيم الصفحات',
      last: 'الصفحة الأخيرة',
      next: 'الصفحة التالية',
      page: 'الصفحة {page}',
      prev: 'الصفحة السابقة'
    },
    pricingTable: {
      caption: 'مقارنة خطط الأسعار'
    },
    prose: {
      codeCollapse: {
        closeText: 'إخفاء',
        label: '{text} {name}',
        name: 'الرمز',
        openText: 'إظهار'
      },
      collapsible: {
        closeText: 'إخفاء',
        label: '{text} {name}',
        name: 'الخصائص',
        openText: 'إظهار'
      },
      pre: {
        copy: 'نسخ الرمز إلى الحافظة',
        copied: 'تم النسخ'
      },
      prompt: {
        copy: 'نسخ الموجه',
        copied: 'تم النسخ',
        openIn: 'فتح في {name}'
      }
    },
    chatApproval: {
      approve: 'موافقة',
      reject: 'رفض',
      approved: 'تمت الموافقة',
      rejected: 'تم الرفض',
      expired: 'انتهى الوقت',
      invalid: 'المراجعة مطلوبة',
      pending: 'قيد الانتظار',
      running: 'قيد التنفيذ',
      success: 'مكتمل',
      error: 'فشل',
      before: 'قبل',
      after: 'بعد'
    },
    chatFindBar: {
      search: 'البحث في المحادثة',
      previous: 'التطابق السابق',
      next: 'التطابق التالي',
      close: 'إغلاق البحث',
      noMatches: 'لا توجد نتائج'
    },
    copyButton: {
      copy: 'نسخ',
      copied: 'تم النسخ',
      error: 'تعذر النسخ',
      unavailable: 'الحافظة غير متاحة'
    },
    chatAsk: {
      custom: 'إجابة أخرى',
      send: 'إرسال الإجابة',
      skip: 'تخطّي',
      skipped: 'تم التخطي',
      answered: 'تمت الإجابة',
      expired: 'انتهى الوقت'
    },
    chatTurn: {
      pending: 'في انتظار الرد',
      running: 'قيد التنفيذ',
      completed: 'اكتمل',
      stopped: 'توقف',
      error: 'خطأ',
      tools: 'الأدوات: {count}'
    },
    chatReasoning: {
      thinking: 'يفكر…',
      thought: 'تم التفكير',
      thoughtFor: 'استغرق التفكير {duration}'
    },
    sidebar: {
      close: 'إغلاق',
      toggle: 'تبديل'
    },
    selectMenu: {
      clear: 'مسح التحديد (Delete)',
      create: 'إنشاء "{label}"',
      noData: 'لا توجد بيانات',
      noMatch: 'لم يتم العثور على نتائج',
      search: 'بحث…'
    },
    slideover: {
      close: 'إغلاق'
    },
    table: {
      noData: 'لا توجد بيانات'
    },
    toast: {
      close: 'إغلاق'
    },
    sidebarLayout: {
      open: 'فتح التنقل',
      close: 'إغلاق التنقل',
      slideoverTitle: 'التنقل',
      slideoverDescription: 'تنقل المحتوى'
    },
    breadcrumb: {
      label: 'مسار التنقل'
    },
    inputDate: {
      day: 'اليوم',
      dayPeriod: 'ص/م',
      empty: 'فارغ',
      era: 'العصر',
      hour: 'الساعة',
      minute: 'الدقيقة',
      month: 'الشهر',
      second: 'الثانية',
      timeZoneName: 'المنطقة الزمنية',
      year: 'السنة'
    },
    inputRating: {
      rate: 'تقييم {value} من {length}'
    },
    inputTime: {
      dayPeriod: 'ص/م',
      hour: 'الساعة',
      minute: 'الدقيقة',
      second: 'الثانية',
      timeZoneName: 'المنطقة الزمنية'
    },
    pinInput: {
      input: 'رمز PIN، الخانة {index} من {length}'
    },
    skeleton: {
      label: 'جارٍ التحميل'
    },
    range: {
      max: 'الحد الأقصى',
      min: 'الحد الأدنى',
      thumb: 'مقبض',
      value: 'القيمة {index} من {total}'
    },
    stepper: {
      announcement: 'الخطوة {step} من {total}',
      label: 'التقدم'
    },
    toaster: {
      label: 'إشعار',
      viewport: 'الإشعارات ({hotkey})'
    }
  }
})
