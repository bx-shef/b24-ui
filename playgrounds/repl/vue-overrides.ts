import { resolve } from 'node:path'
import type { Plugin } from 'vite'

const srcRuntime = resolve(__dirname, '../../src/runtime')

/**
 * Песочница собирается из исходников (`src/runtime`), а встроенный плагин Bitrix24 UI подменяет Nuxt-компоненты
 * Vue-совместимыми (`src/runtime/vue/components`) только для файлов из `dist/runtime`. Когда перед сборкой песочницы
 * выполнен `pnpm run build` (образ сайта, CI), `dist/` есть, плагин смотрит на него, а импорты идут из `src/` — Icon
 * остаётся Nuxt-овским и тянет `@nuxt/icon` с `#imports`, которых в заглушках Vue-сборки нет. Подмена здесь не зависит от `dist/`.
 */
export function vueOverrides(): Plugin {
  return {
    name: 'repl:vue-overrides',
    enforce: 'pre',
    async resolveId(id, importer, options) {
      if (!importer || !id.startsWith('.') || !/(?:Icon|Link)\.vue$/.test(id)) {
        return
      }
      const target = resolve(importer.split('?')[0]!, '..', id)
      if (target === resolve(srcRuntime, 'components/Link.vue')) {
        return this.resolve(resolve(srcRuntime, 'vue/overrides/none/Link.vue'), importer, { ...options, skipSelf: true })
      }
      if (target === resolve(srcRuntime, 'components/Icon.vue')) {
        return this.resolve(resolve(srcRuntime, 'vue/components/Icon.vue'), importer, { ...options, skipSelf: true })
      }
    }
  }
}
