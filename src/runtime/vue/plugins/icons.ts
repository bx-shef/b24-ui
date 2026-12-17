// @ts-expect-error virtual module, built by the `bitrix24:b24ui:plugins` unplugin
import dictionary from 'virtual:bitrix24-ui-icons'
import type { Plugin } from 'vue'
import { addCollection } from '@iconify/vue'

/**
 * Registers the default dictionary, component glyphs and file icons supplied by the Vite plugin.
 * Applications can use `addCollection` to register additional `bx24` icons locally.
 */
export default {
  install() {
    addCollection(dictionary as Parameters<typeof addCollection>[0])
  }
} satisfies Plugin
