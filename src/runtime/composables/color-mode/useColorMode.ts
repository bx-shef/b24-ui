import { useColorMode as useColorModeVueUse } from '@vueuse/core'
import { useAppConfig } from '#imports'
import { isColorModeApplied } from '../../utils/color-mode'

/**
 * `@vueuse/core` color-mode integration
 * @memo We not use `@nuxtjs/color-mode`
 */
export const useColorMode = () => {
  const appConfig = useAppConfig()
  if (!appConfig.colorMode) {
    return {
      forced: true
    }
  }

  const colorModeTypeLight = (appConfig?.colorModeTypeLight || 'light') as string
  const colorModeInitialValue = (appConfig?.colorModeInitialValue || 'light') as string
  const storageKey = (
    typeof appConfig.colorModeStorageKey === 'undefined'
      ? 'vueuse-color-scheme'
      : (
          appConfig.colorModeStorageKey === null
            ? null
            : appConfig.colorModeStorageKey as string
        )
  )
  const modes = {
    'auto': 'auto',
    'light': colorModeTypeLight,
    'edge-dark': 'edge-dark',
    'edge-light': 'edge-light',
    'dark': 'dark'
  } as const

  const modeKeysList = Object.keys(modes) as (keyof typeof modes)[]
  const { store, system } = useColorModeVueUse({
    attribute: 'class',
    initialValue: colorModeInitialValue,
    modes,
    storageKey,
    // The class is already set by SSR/the inline script: skip the no-op rewrite, it forces a
    // style recalculation of the whole page per instance (bx-shef/b24-ui#193)
    onChanged: (mode, defaultHandler) => {
      const value = (modes as Record<string, string>)[mode] ?? mode
      if (typeof document !== 'undefined' && isColorModeApplied(document.documentElement, value, Object.values(modes))) {
        return
      }
      defaultHandler(mode)
    }
  })

  return {
    modeKeysList,
    colorModeInitialValue: colorModeInitialValue,
    colorModeTypeLight: colorModeTypeLight,
    get preference() { return store.value === 'auto' ? 'system' : store.value },
    set preference(value) { store.value = value === 'system' ? 'auto' : value },
    get value() { return store.value === 'auto' ? system.value : store.value },
    forced: false
  }
}
