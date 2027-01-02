import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: '日本語',
  code: 'ja',
  locale: 'ja',
  messages: {
    alert: {
      close: '閉じる'
    },
    authForm: {
      hidePassword: 'パスワードを非表示',
      separator: 'または',
      showPassword: 'パスワードを表示',
      submit: '続行'
    },
    banner: {
      close: '閉じる'
    },
    calendar: {
      label: 'イベントの日付',
      monthPicker: '月の選択',
      nextMonth: '翌月',
      nextYear: '翌年',
      prevMonth: '前月',
      prevYear: '前年',
      yearPicker: '年の選択'
    },
    carousel: {
      roledescription: 'カルーセル',
      slide: 'スライド',
      slideLabel: '{slide} / {total}',
      dots: '表示するスライドを選択',
      goto: '{slide} に移動',
      next: '次へ',
      prev: '前へ'
    },
    chatAttachment: {
      uploading: 'アップロード中',
      error: 'アップロードに失敗しました'
    },
    chatMessages: {
      autoScroll: '一番下までスクロール'
    },
    chatPrompt: {
      placeholder: 'メッセージを入力してください…',
      queue: 'キュー内のメッセージ',
      sendNow: '今すぐ送信',
      edit: '編集',
      remove: '削除'
    },
    chatPromptSubmit: {
      label: '送信',
      reload: '再試行',
      stop: '生成を停止'
    },
    colorMode: {
      dark: 'ダーク',
      light: 'ライト',
      switchToDark: 'ダークモードに切り替え',
      switchToLight: 'ライトモードに切り替え',
      system: 'システム'
    },
    commandPalette: {
      back: '戻る',
      close: '閉じる',
      noData: 'データがありません',
      noMatch: '一致する結果がありません',
      placeholder: 'コマンドを入力または検索…',
      results: '検索結果'
    },
    contentSearch: {
      links: '結果',
      search: '検索結果',
      theme: 'テーマ'
    },
    contentSearchButton: {
      label: '検索…'
    },
    contentToc: {
      title: 'このページの内容'
    },
    dateTimePicker: {
      backToDate: '日付に戻る',
      openPicker: 'ピッカーを開く',
      hours: '時',
      minutes: '分',
      presets: {
        today: '今日',
        tomorrow: '明日',
        endOfWeek: '週の終わり',
        inAWeek: '1週間後',
        endOfMonth: '月末'
      }
    },
    dropdownMenu: {
      noMatch: '一致するデータがありません',
      search: '検索…'
    },
    dashboardSearch: {
      theme: 'テーマ'
    },
    dashboardSearchButton: {
      label: '検索…'
    },
    dashboardSidebarCollapse: {
      collapse: 'サイドバーを折りたたむ',
      expand: 'サイドバーを展開'
    },
    dashboardSidebarToggle: {
      close: 'サイドバーを閉じる',
      open: 'サイドバーを開く'
    },
    error: {
      clear: '再試行'
    },
    fileUpload: {
      removeFile: '{filename} を削除'
    },
    header: {
      close: 'メニューを閉じる',
      open: 'メニューを開く'
    },
    inputMenu: {
      create: '"{label}" を作成',
      noData: 'データがありません',
      noMatch: '一致する結果がありません',
      trigger: 'オプションを表示'
    },
    inputNumber: {
      decrement: '減らす',
      increment: '増やす',
      roledescription: '数値フィールド'
    },
    listbox: {
      noData: 'データがありません',
      noMatch: '一致するデータがありません',
      search: '検索…'
    },
    modal: {
      close: '閉じる'
    },
    drawer: {
      close: '閉じる'
    },
    editorEmojiMenu: {
      label: '絵文字'
    },
    editorMentionMenu: {
      label: 'メンション'
    },
    editorSuggestionMenu: {
      label: '候補'
    },
    pagination: {
      first: '最初のページ',
      label: 'ページネーション',
      last: '最後のページ',
      next: '次のページ',
      page: '{page}ページ',
      prev: '前のページ'
    },
    pricingTable: {
      caption: '料金プランの比較'
    },
    prose: {
      codeCollapse: {
        closeText: '隠す',
        label: '{name}を{text}',
        name: 'コード',
        openText: '表示'
      },
      collapsible: {
        closeText: '隠す',
        label: '{name}を{text}',
        name: 'プロパティ',
        openText: '表示'
      },
      pre: {
        copy: 'コードをクリップボードにコピー',
        copied: 'コピーしました'
      },
      prompt: {
        copy: 'プロンプトをコピー',
        copied: 'コピーしました',
        openIn: '{name} で開く'
      }
    },
    chatApproval: {
      approve: '承認',
      reject: '拒否',
      approved: '承認済み',
      rejected: '拒否済み',
      expired: '時間切れ',
      invalid: '要確認',
      pending: '待機中',
      running: '実行中',
      success: '完了',
      error: '失敗',
      before: '変更前',
      after: '変更後'
    },
    chatFindBar: {
      search: '会話内を検索',
      previous: '前の一致',
      next: '次の一致',
      close: '検索を閉じる',
      noMatches: '一致なし'
    },
    copyButton: {
      copy: 'コピー',
      copied: 'コピーしました',
      error: 'コピーできませんでした',
      unavailable: 'クリップボードを利用できません'
    },
    chatAsk: {
      custom: 'その他の回答',
      send: '回答を送信',
      skip: 'スキップ',
      skipped: 'スキップ済み',
      answered: '回答済み',
      expired: '時間切れ'
    },
    chatTurn: {
      pending: '応答待ち',
      running: '処理中',
      completed: '完了',
      stopped: '停止',
      error: 'エラー',
      tools: 'ツール数: {count}'
    },
    chatReasoning: {
      thinking: '思考中…',
      thought: '思考完了',
      thoughtFor: '思考時間: {duration}'
    },
    sidebar: {
      close: '閉じる',
      toggle: '切り替え'
    },
    selectMenu: {
      clear: '選択を解除 (Delete)',
      create: '"{label}" を作成',
      noData: 'データがありません',
      noMatch: '一致する結果がありません',
      search: '検索…'
    },
    slideover: {
      close: '閉じる'
    },
    table: {
      noData: 'データがありません'
    },
    toast: {
      close: '閉じる'
    },
    sidebarLayout: {
      open: 'ナビゲーションを開く',
      close: 'ナビゲーションを閉じる',
      slideoverTitle: 'ナビゲーション',
      slideoverDescription: 'コンテンツナビゲーション'
    },
    breadcrumb: {
      label: 'パンくずリスト'
    },
    inputDate: {
      day: '日',
      dayPeriod: '午前/午後',
      empty: '未入力',
      era: '時代',
      hour: '時',
      minute: '分',
      month: '月',
      second: '秒',
      timeZoneName: 'タイムゾーン',
      year: '年'
    },
    inputRating: {
      rate: '{length}段階中{value}で評価'
    },
    inputTime: {
      dayPeriod: '午前/午後',
      hour: '時',
      minute: '分',
      second: '秒',
      timeZoneName: 'タイムゾーン'
    },
    pinInput: {
      input: 'PINコード、{length}文字中{index}文字目'
    },
    skeleton: {
      label: '読み込み中'
    },
    range: {
      max: '最大',
      min: '最小',
      thumb: 'つまみ',
      value: '{total}個中{index}番目の値'
    },
    stepper: {
      announcement: '{total}ステップ中{step}番目のステップ',
      label: '進捗'
    },
    toaster: {
      label: '通知',
      viewport: '通知 ({hotkey})'
    }
  }
})
