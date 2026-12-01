import json5 from 'json5'
import { kebabCase } from 'scule'

/**
 * Код блока `::component-code` для Markdown (`/raw/**.md`, MCP `b24-ui-get-component`) — как у nuxt/ui
 * (`docs/server/utils/transformMDC.ts` апстрима, `generateComponentCode`), с префиксом `B24` и пакетом
 * `@bxshefby/b24ui-nuxt`. Без рантайма Nitro: проверяет `test/utils/docs-component-code.spec.ts`.
 * Иконки в примерах — строки `i-bx24-…`, как любой строковый пропс.
 */

export type CodeConfig = {
  props: Record<string, any>
  external: string[]
  externalTypes: string[]
  ignore: string[]
  hide: string[]
  componentName: string
  slots?: Record<string, string>
  model?: string[]
  cast?: Record<string, string>
  prose?: boolean
}

// Code for a `cast` prop, as `ComponentCode` writes it on the page
// (`app/components/content/ComponentCodeBody.vue`, `castMap`).
export const CAST_TEMPLATES: Record<string, (raw: any) => string> = {
  'DateValue': (raw) => {
    if (!raw || !Array.isArray(raw)) return 'null'
    const [y, m, d] = raw
    return `new CalendarDate(${y}, ${m}, ${d})`
  },
  'DateTimeValue': (raw) => {
    if (!raw || !Array.isArray(raw)) return 'null'
    const [y, m, d, h, min] = raw
    return `new CalendarDateTime(${y}, ${m}, ${d}, ${h}, ${min})`
  },
  'DateValue[]': (raw) => {
    if (!Array.isArray(raw)) return '[]'
    return `[${raw.map(([y, m, d]: number[]) => `new CalendarDate(${y}, ${m}, ${d})`).join(', ')}]`
  },
  'DateRange': (raw) => {
    if (!raw?.start || !raw?.end) return '{ start: null, end: null }'
    const [sy, sm, sd] = raw.start
    const [ey, em, ed] = raw.end
    return `{ start: new CalendarDate(${sy}, ${sm}, ${sd}), end: new CalendarDate(${ey}, ${em}, ${ed}) }`
  },
  'TimeValue': (raw) => {
    if (!raw || !Array.isArray(raw)) return 'null'
    const [h, m, sec] = raw
    return `new Time(${h}, ${m}, ${sec})`
  },
  'TimeRangeValue': (raw) => {
    if (!raw?.start || !raw?.end) return 'null'
    const [sh, sm, ss] = raw.start
    const [eh, em, es] = raw.end
    return `{ start: new Time(${sh}, ${sm}, ${ss}), end: new Time(${eh}, ${em}, ${es}) }`
  }
}

const CAST_IMPORTS: Record<string, { name: string, from: string }> = {
  'DateValue': { name: 'CalendarDate', from: '@internationalized/date' },
  'DateTimeValue': { name: 'CalendarDateTime', from: '@internationalized/date' },
  'DateValue[]': { name: 'CalendarDate', from: '@internationalized/date' },
  'DateRange': { name: 'CalendarDate', from: '@internationalized/date' },
  'TimeValue': { name: 'Time', from: '@internationalized/date' },
  'TimeRangeValue': { name: 'Time', from: '@internationalized/date' }
}

function stringifyValue(value: any, quote: string = '"'): string {
  return json5.stringify(value, { quote, space: 2 })?.replace(/,([ |\t\n]+[}|\]])/g, '$1') ?? ''
}

/**
 * Code of a `::component-code` block for `/raw/**.md` and MCP, as upstream builds it.
 * @see docs/app/components/content/ComponentCodeBody.vue -> buildCode
 */
export const generateComponentCode = ({
  props,
  external,
  externalTypes,
  hide,
  componentName,
  slots,
  model,
  cast,
  prose
}: CodeConfig) => {
  const pascalCaseName = componentName.charAt(0).toUpperCase() + componentName.slice(1)

  if (prose) {
    const entries = Object.entries(props)
      .filter(([key, value]) => !hide.includes(key) && value !== undefined && value !== null && value !== '')

    // A multiline value can't be written inline, it goes in the YAML block.
    const isMultiline = (value: unknown) => typeof value === 'string' && value.includes('\n')

    const proseProps = entries.filter(([, value]) => !isMultiline(value)).map(([key, value]) => `${key}="${value}"`).join(' ')
    const blockProps = entries.filter(([, value]) => isMultiline(value)).map(([key, value]) => {
      return `${key}: |\n${value.trim().replace(/^(?=.)/gm, '  ')}`
    }).join('\n')
    const defaultSlot = slots?.default?.trim() ?? ''

    return [
      `::${componentName}${proseProps ? `{${proseProps}}` : ''}`,
      blockProps && `---\n${blockProps}\n---`,
      defaultSlot,
      '::'
    ].filter(Boolean).join('\n')
  }

  const externalSet = new Set(external)
  const modelSet = new Set(model || [])

  const propAttributes: string[] = []

  for (const [key, value] of Object.entries(props)) {
    if (hide.includes(key)) continue
    if (value === undefined || value === null || value === '') continue

    if (key === 'modelValue') {
      propAttributes.push(`v-model="value"`)
      continue
    }

    if (modelSet.has(key)) {
      propAttributes.push(`v-model:${kebabCase(key)}="${key}"`)
      continue
    }

    const name = kebabCase(key)

    if (typeof value === 'boolean') {
      propAttributes.push(value ? name : `:${name}="false"`)
      continue
    }

    if (typeof value === 'object') {
      if (externalSet.has(key)) {
        propAttributes.push(`:${name}="${key}"`)
      } else {
        propAttributes.push(`:${name}="${stringifyValue(value, '\'')}"`)
      }
      continue
    }

    if (typeof value === 'number') {
      propAttributes.push(`:${name}="${value}"`)
      continue
    }

    propAttributes.push(`${name}="${value}"`)
  }

  // Build <script setup>
  const importsBySource = new Map<string, Set<string>>()
  const refDeclarations: string[] = []

  if (cast) {
    for (const key of external) {
      const castType = cast[key]
      if (castType && CAST_IMPORTS[castType]) {
        const imp = CAST_IMPORTS[castType]
        if (!importsBySource.has(imp.from)) importsBySource.set(imp.from, new Set())
        importsBySource.get(imp.from)!.add(imp.name)
      }
    }
  }

  const typeImports: string[] = []
  if (externalTypes?.length) {
    const removeBrackets = (t: string): string => t.endsWith('[]') ? removeBrackets(t.slice(0, -2)) : t
    const types = externalTypes
      .filter(t => t && t !== 'undefined')
      .map(removeBrackets)
    if (types.length) {
      typeImports.push(`import type { ${types.join(', ')} } from '@bxshefby/b24ui-nuxt'`)
    }
  }

  for (const [i, key] of external.entries()) {
    if (!(key in props)) continue
    const castType = cast?.[key]
    const refType = castType ? 'shallowRef' : 'ref'
    const typeAnnotation = externalTypes?.[i] && externalTypes[i] !== 'undefined' ? `<${externalTypes[i]}>` : ''
    const value = castType && CAST_TEMPLATES[castType]
      ? CAST_TEMPLATES[castType](props[key])
      : stringifyValue(props[key])
    const varName = key === 'modelValue' ? 'value' : key
    refDeclarations.push(`const ${varName} = ${refType}${typeAnnotation}(${value})`)
  }

  let scriptSetup = ''
  const hasScript = importsBySource.size > 0 || typeImports.length > 0 || refDeclarations.length > 0
  if (hasScript) {
    scriptSetup = '<script setup lang="ts">\n'
    for (const [source, names] of importsBySource) {
      scriptSetup += `import { ${Array.from(names).join(', ')} } from '${source}'\n`
    }
    for (const line of typeImports) {
      scriptSetup += `${line}\n`
    }
    if ((importsBySource.size > 0 || typeImports.length > 0) && refDeclarations.length > 0) {
      scriptSetup += '\n'
    }
    for (const line of refDeclarations) {
      scriptSetup += `${line}\n`
    }
    scriptSetup += '</script>\n\n'
  }

  // Slots
  let componentContent = ''
  let slotContent = ''

  if (slots && Object.keys(slots).length > 0) {
    const defaultSlot = slots.default?.trim()
    if (defaultSlot) {
      const indentedContent = defaultSlot
        .split('\n')
        .map(line => line.trim() ? `    ${line}` : line)
        .join('\n')
      componentContent = `\n${indentedContent}\n  `
    }

    Object.entries(slots).forEach(([slotName, content]) => {
      if (slotName !== 'default' && content?.trim()) {
        const indentedSlotContent = content.trim()
          .split('\n')
          .map(line => line.trim() ? `      ${line}` : line)
          .join('\n')
        slotContent += `\n    <template #${slotName}>\n${indentedSlotContent}\n    </template>`
      }
    })
  }

  const formattedProps = propAttributes.length ? ` ${propAttributes.join(' ')}` : ''

  const componentTemplate = (componentContent || slotContent)
    ? `<B24${pascalCaseName}${formattedProps}>${componentContent}${slotContent}</B24${pascalCaseName}>`
    : `<B24${pascalCaseName}${formattedProps} />`

  return `${scriptSetup}<template>
  ${componentTemplate}
</template>`
}
