import { themeLevels } from './themeLevels'

type Config = { slots?: Record<string, any>, [themeLevels]?: Config[] }

function aliasSlot(config: Config) {
  if (!config.slots || !Object.hasOwn(config.slots, 'filter')) return config
  const { filter, ...slots } = config.slots
  return { ...config, slots: { ...slots, input: filter } }
}

// Resolve both names against the same Air defaults before tv compiles
// replacers. Each nested scope can still replace the previous scope.
export function filterTheme(config?: Config) {
  if (!config) return config
  const levels = config[themeLevels]
  return levels ? { ...aliasSlot(config), [themeLevels]: levels.map(aliasSlot) } : aliasSlot(config)
}
