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
      a: { slots: { base: 'underline underline-offset-2' } }
    }
  },
  colorMode: true,
  colorModeInitialValue: 'auto' as const, // системная тема; выбор хранится в localStorage
  colorModeTypeLight: 'edge-light' as const // светлая тема сайта: .edge-light с подложкой «Василька»
})
