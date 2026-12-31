import { prefixClasses } from '../utils/prefix'
import { useAppConfig } from '#imports'

/**
 * Prefixes Tailwind utility class strings with the configured `theme.prefix`,
 * so static utility classes inside Bitrix24 UI components match the consumer's
 * Tailwind `prefix(...)` configuration.
 */
export function usePrefix() {
  const appConfig = useAppConfig()
  const prefix = appConfig.b24ui?.prefix

  return (classString: string) => prefixClasses(classString, prefix)
}
