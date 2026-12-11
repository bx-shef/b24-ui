export default defineNuxtConfig({
  modules: [['../../../src/module', { colorModeStorageKey: null }]],
  devtools: { enabled: false },
  compatibilityDate: '2024-07-09',
  b24ui: { colorModeStorageKey: 'from-section' }
})
