import { reactive } from 'vue'
import type { Plugin } from 'vue'
import { createDefu } from 'defu'
import { appConfigKey, buildConfig } from '../app-config'

// Later classes win in tailwind-merge. Append application rules last.
const mergeTheme = createDefu((target, key, value) => {
  const defaults = target[key]
  if (Array.isArray(value) && Array.isArray(defaults)) {
    return Reflect.set(target, key, [...defaults, ...value])
  }
})

// defu can retain nested references. Copy theme data per app without serializing
// callbacks, including closures declared in the consuming application.
function copyTheme(value: unknown): any {
  if (Array.isArray(value)) return value.map(copyTheme)
  if (value && typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, copyTheme(child)]))
  }
  return value
}

export default {
  install(app, options) {
    if (!options?.b24ui) return

    const theme = { ...options.b24ui }
    delete theme.icons
    delete theme.prefix
    delete theme.tv
    const b24ui = copyTheme(mergeTheme(theme, buildConfig.b24ui))
    app.provide(appConfigKey, reactive({ ...buildConfig, b24ui }))
  }
} satisfies Plugin
