import { themeLevels } from './themeLevels'

type Config = Record<string, any> & { slots?: Record<string, any>, [themeLevels]?: Config[] }

function aliasSlot(value: any) {
  if (!value || typeof value !== 'object' || !Object.hasOwn(value, 'filter')) return value
  const { filter, ...slots } = value
  return { ...slots, input: filter }
}

function mapEntries(values: Config, transform: (value: any) => any) {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, transform(value)]))
}

function aliasCompound(rule: any): any {
  if (Array.isArray(rule)) return rule.map(aliasCompound)
  if (!rule || typeof rule !== 'object') return rule
  return { ...rule, class: aliasSlot(rule.class), className: aliasSlot(rule.className) }
}

function aliasLevel(config: Config): Config {
  const result = { ...config }
  if (config.slots) result.slots = aliasSlot(config.slots)
  if (config.variants) {
    result.variants = mapEntries(config.variants, choices => choices && typeof choices === 'object' ? mapEntries(choices, aliasSlot) : choices)
  }
  if (config.compoundVariants) result.compoundVariants = aliasCompound(config.compoundVariants)
  return result
}

/**
 * Resolve filter and input against the same Air defaults before tv compiles
 * replacers. Each nested scope can still replace the previous scope.
 */
export function filterTheme(config?: Config) {
  if (!config) return null
  const result = aliasLevel(config)
  if (config[themeLevels]) result[themeLevels] = config[themeLevels].map(aliasLevel)
  return result
}
