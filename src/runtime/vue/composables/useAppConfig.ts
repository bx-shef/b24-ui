import { hasInjectionContext, inject } from 'vue'
import { appConfigKey, buildConfig } from '../app-config'

export const useAppConfig = () => hasInjectionContext() ? inject(appConfigKey, buildConfig) : buildConfig
