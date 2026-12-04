// @ts-expect-error virtual module, built by the `bitrix24:b24ui:plugins` unplugin
import dictionary from 'virtual:bitrix24-ui-icons'
import type { Plugin } from 'vue'
import { addCollection } from '@iconify/vue'

/**
 * Registers the `bx24` icons of the default dictionary (`dictionary/icons.ts`), only those, not the
 * whole collection (~1.2 MB). Other `bx24` icons are registered by the application with `addCollection`.
 */
export default {
  install() {
    addCollection(dictionary as Parameters<typeof addCollection>[0])
  }
} satisfies Plugin
