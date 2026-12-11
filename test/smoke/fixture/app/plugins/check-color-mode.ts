import { defineNuxtPlugin, useAppConfig } from '#app'

export default defineNuxtPlugin({
  name: 'check-early-color-mode',
  order: -30,
  setup() {
    if (useAppConfig().colorModeStorageKey !== null) {
      throw new Error('Early plugins must see the storage opt-out from app.config')
    }
  }
})
