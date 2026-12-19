import type { Air } from '../../utils/buildAir'

export function airLibrary(value: string = useRuntimeConfig().playSkills.air): Air {
  return value ? JSON.parse(value) : { patterns: [], tokens: '' }
}

export function airPattern(id: string) {
  const pattern = airLibrary().patterns.find(item => item.id === id)
  if (!pattern) throw createError({ statusCode: 404, message: 'Unknown Air pattern. Use b24-ui-search-design-patterns.' })
  return pattern
}
