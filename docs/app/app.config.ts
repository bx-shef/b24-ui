export default defineAppConfig({
  toaster: {
    position: 'top-right' as const,
    duration: 5000,
    max: 5,
    expand: true
  },
  b24ui: {
    prose: {
      // Ссылка внутри текста отличается не только цветом (axe `link-in-text-block`)
      a: { slots: { base: 'underline underline-offset-2' } },
      // Свёрнутые блоки кода примеров вне экрана не стилизуются и не раскладываются (#193): на странице Table
      // их 29 (~30 тыс. узлов подсветки) — секунды «Style & Layout» на мобильном. Только в свёрнутом блоке:
      // его высота — 200px при любом размере кода, поэтому оценка размера до отрисовки не сдвигает страницу
      // (у обычного блока кода в первом экране оценка давала CLS). Поиск по странице и якоря работают.
      codeCollapse: { slots: { root: '[&_pre]:[content-visibility:auto] [&_pre]:[contain-intrinsic-block-size:auto_80vh]' } }
    }
  },
  colorMode: true,
  colorModeInitialValue: 'auto' as const, // системная тема; выбор хранится в localStorage
  colorModeTypeLight: 'edge-light' as const // светлая тема сайта: .edge-light с подложкой «Василька»
})
