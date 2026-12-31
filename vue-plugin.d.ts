import type { Plugin } from 'vue'
import type { Bitrix24UIPluginOptions } from './dist/vite.mjs'

declare const plugin: Plugin<[Bitrix24UIPluginOptions?]>

export default plugin
