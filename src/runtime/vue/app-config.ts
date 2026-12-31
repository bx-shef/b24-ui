import { reactive } from 'vue'
import type { InjectionKey } from 'vue'
import appConfig from '#build/app.config'

export const buildConfig = reactive(appConfig)
export const appConfigKey: InjectionKey<typeof buildConfig> = Symbol('b24ui.app-config')
