import { expect, it } from 'vitest'
import { filterTheme } from '../../src/runtime/utils/filterTheme'
import { themeLevels, withThemeLevel } from '../../src/runtime/utils/themeLevels'

it('aliases filter at each theme level without mutating the app configuration', () => {
  const replace = () => 'custom'
  const config = withThemeLevel({
    slots: { input: 'legacy', filter: 'new' },
    variants: { disabled: undefined, size: { md: { filter: 'medium', root: 'root' } } },
    compoundVariants: [{ size: 'md', class: { filter: 'match' } }, null, [undefined]]
  }, { slots: { filter: replace }, variants: { size: { sm: { filter: 'small' } } } })
  const result = filterTheme(config)!
  expect(result.slots).toEqual({ input: 'new' })
  expect(result.variants.size.md).toEqual({ input: 'medium', root: 'root' })
  expect(result.variants.disabled).toBeUndefined()
  expect(result.compoundVariants[0].class).toEqual({ input: 'match' })
  expect(result.compoundVariants.slice(1)).toEqual([null, [undefined]])
  expect(result[themeLevels]?.[0]?.slots?.input).toBe(replace)
  expect(result[themeLevels]?.[0]?.variants.size.sm.input).toBe('small')
  expect(config).toMatchObject({ slots: { input: 'legacy', filter: 'new' } })
})
