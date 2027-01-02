import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: '中文（繁體）',
  code: 'tc',
  locale: 'zh-TW',
  messages: {
    alert: {
      close: '關閉'
    },
    authForm: {
      hidePassword: '隱藏密碼',
      separator: '或',
      showPassword: '顯示密碼',
      submit: '繼續'
    },
    banner: {
      close: '關閉'
    },
    calendar: {
      label: '事件日期',
      monthPicker: '月份選擇器',
      nextMonth: '下一個月',
      nextYear: '下一年',
      prevMonth: '上一個月',
      prevYear: '上一年',
      yearPicker: '年份選擇器'
    },
    carousel: {
      roledescription: '輪播',
      slide: '投影片',
      slideLabel: '第 {slide} 張，共 {total} 張',
      dots: '選擇要顯示的投影片',
      goto: '前往第 {slide} 張',
      next: '下一張',
      prev: '上一張'
    },
    chatAttachment: {
      uploading: '正在上傳',
      error: '上傳失敗'
    },
    chatMessages: {
      autoScroll: '捲動到底部'
    },
    chatPrompt: {
      placeholder: '在此輸入您的訊息…',
      queue: '排隊中的訊息',
      sendNow: '立即傳送',
      edit: '編輯',
      remove: '移除'
    },
    chatPromptSubmit: {
      label: '傳送',
      reload: '重試',
      stop: '停止生成'
    },
    colorMode: {
      dark: '深色',
      light: '淺色',
      switchToDark: '切換到深色模式',
      switchToLight: '切換到淺色模式',
      system: '系統'
    },
    commandPalette: {
      back: '返回',
      close: '關閉',
      noData: '無資料',
      noMatch: '未找到相符項目',
      placeholder: '輸入指令或搜尋…',
      results: '搜尋結果'
    },
    contentSearch: {
      links: '結果',
      search: '搜尋結果',
      theme: '主題'
    },
    contentSearchButton: {
      label: '搜尋…'
    },
    contentToc: {
      title: '此頁內容'
    },
    dateTimePicker: {
      backToDate: '返回日期',
      openPicker: '開啟選擇器',
      hours: '小時',
      minutes: '分鐘',
      presets: {
        today: '今天',
        tomorrow: '明天',
        endOfWeek: '本週結束',
        inAWeek: '一週後',
        endOfMonth: '月末'
      }
    },
    dropdownMenu: {
      noMatch: '無相符資料',
      search: '搜尋…'
    },
    dashboardSearch: {
      theme: '主題'
    },
    dashboardSearchButton: {
      label: '搜尋…'
    },
    dashboardSidebarCollapse: {
      collapse: '收起側邊欄',
      expand: '展開側邊欄'
    },
    dashboardSidebarToggle: {
      close: '關閉側邊欄',
      open: '開啟側邊欄'
    },
    error: {
      clear: '重試'
    },
    fileUpload: {
      removeFile: '移除 {filename}'
    },
    header: {
      close: '關閉選單',
      open: '開啟選單'
    },
    inputMenu: {
      create: '建立「{label}」',
      noData: '無資料',
      noMatch: '未找到相符項目',
      trigger: '顯示選項'
    },
    inputNumber: {
      decrement: '減少',
      increment: '增加',
      roledescription: '數字輸入欄位'
    },
    listbox: {
      noData: '無資料',
      noMatch: '無相符資料',
      search: '搜尋…'
    },
    modal: {
      close: '關閉'
    },
    drawer: {
      close: '關閉'
    },
    editorEmojiMenu: {
      label: '表情符號'
    },
    editorMentionMenu: {
      label: '提及'
    },
    editorSuggestionMenu: {
      label: '建議'
    },
    pagination: {
      first: '第一頁',
      label: '分頁',
      last: '最後一頁',
      next: '下一頁',
      page: '第 {page} 頁',
      prev: '上一頁'
    },
    pricingTable: {
      caption: '方案價格比較'
    },
    prose: {
      codeCollapse: {
        closeText: '隱藏',
        label: '{text}{name}',
        name: '程式碼',
        openText: '顯示'
      },
      collapsible: {
        closeText: '隱藏',
        label: '{text}{name}',
        name: '屬性',
        openText: '顯示'
      },
      pre: {
        copy: '複製程式碼至剪貼簿',
        copied: '已複製'
      },
      prompt: {
        copy: '複製提示詞',
        copied: '已複製',
        openIn: '在 {name} 中開啟'
      }
    },
    chatApproval: {
      approve: '核准',
      reject: '拒絕',
      approved: '已核准',
      rejected: '已拒絕',
      expired: '已逾時',
      invalid: '需要審核',
      pending: '等待中',
      running: '進行中',
      success: '已完成',
      error: '失敗',
      before: '之前',
      after: '之後'
    },
    chatFindBar: {
      search: '在對話中搜尋',
      previous: '上一個相符項目',
      next: '下一個相符項目',
      close: '關閉搜尋',
      noMatches: '沒有相符項目'
    },
    copyButton: {
      copy: '複製',
      copied: '已複製',
      error: '複製失敗',
      unavailable: '剪貼簿無法使用'
    },
    chatAsk: {
      custom: '其他回答',
      send: '提交回答',
      skip: '略過',
      skipped: '已略過',
      answered: '已回答',
      expired: '已逾時'
    },
    chatTurn: {
      pending: '等待回覆',
      running: '處理中',
      completed: '已完成',
      stopped: '已停止',
      error: '錯誤',
      tools: '工具數：{count}'
    },
    chatReasoning: {
      thinking: '思考中…',
      thought: '思考完成',
      thoughtFor: '思考時間 {duration}'
    },
    sidebar: {
      close: '關閉',
      toggle: '切換'
    },
    selectMenu: {
      clear: '清除選取 (Delete)',
      create: '建立「{label}」',
      noData: '無資料',
      noMatch: '未找到相符項目',
      search: '搜尋…'
    },
    slideover: {
      close: '關閉'
    },
    table: {
      noData: '無資料'
    },
    toast: {
      close: '關閉'
    },
    sidebarLayout: {
      open: '開啟導覽',
      close: '關閉導覽',
      slideoverTitle: '導覽',
      slideoverDescription: '內容導覽'
    },
    breadcrumb: {
      label: '導覽路徑'
    },
    inputDate: {
      day: '日',
      dayPeriod: '上午/下午',
      empty: '空白',
      era: '紀元',
      hour: '小時',
      minute: '分鐘',
      month: '月',
      second: '秒',
      timeZoneName: '時區',
      year: '年'
    },
    inputRating: {
      rate: '評分 {value} 分，滿分 {length} 分'
    },
    inputTime: {
      dayPeriod: '上午/下午',
      hour: '小時',
      minute: '分鐘',
      second: '秒',
      timeZoneName: '時區'
    },
    pinInput: {
      input: 'PIN 碼，第 {index} 位，共 {length} 位'
    },
    skeleton: {
      label: '載入中'
    },
    range: {
      max: '最大值',
      min: '最小值',
      thumb: '滑桿',
      value: '第 {index} 個值，共 {total} 個'
    },
    stepper: {
      announcement: '第 {step} 步，共 {total} 步',
      label: '進度'
    },
    toaster: {
      label: '通知',
      viewport: '通知（{hotkey}）'
    }
  }
})
