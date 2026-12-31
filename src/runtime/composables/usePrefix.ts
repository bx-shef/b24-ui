import { prefixClasses } from '../utils/prefix'
import { useThemeConfig } from './useComponentProps'

/**
 * Prefixes Tailwind utility class strings with the configured `tailwindPrefix`,
 * so static utility classes inside Bitrix24 UI components match the consumer's
 * Tailwind `prefix(...)` configuration.
 */
export function usePrefix() {
  const appConfig = useThemeConfig()
  const prefix = appConfig.b24ui?.prefix

  return (classString: string) => prefixClasses(classString, prefix)
}
