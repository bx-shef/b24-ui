/** Internal marker, never accepted from serialized application data. */
export const themeLevels = Symbol('B24Theme.levels')

type Level = { slots?: Record<string, any>, variants?: Record<string, any> }

/** Keep component defaults readable while retaining the order of each scoped override. */
export function withThemeLevel(parent: Record<string, any> & { [themeLevels]?: Level[] } = {}, level: Level) {
  return { ...parent, [themeLevels]: [...(parent[themeLevels] ?? []), level] }
}
