import { version } from '../../package.json'
// import { pick } from '../runtime/utils'
import type { ModuleOptions } from '../module'

export function resolveColors() {
  return []
}

export function getDefaultConfig(theme?: ModuleOptions['theme']) {
  return {
    // Keep application-only variants available for runtime resolution.
    ...(theme?.defaultVariants && { defaultVariants: { ...theme.defaultVariants } }),
    prefix: theme?.prefix,
    tv: {
      mergeConfig: {
        prefix: theme?.prefix
      }
    }
  }
}

export const defaultOptions = {
  colorMode: true,
  colorModeInitialValue: 'light' as const,
  colorModeTypeLight: 'light' as const,
  colorModeStorageKey: 'vueuse-color-scheme' as const,
  version,
  prose: true,
  mdc: true,
  content: false,
  eslint: undefined,
  tokens: 'full' as const
}
