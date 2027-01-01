import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import type { Surface } from '../server/utils/playCatalog'

// Inherited models from the public Reka root declarations used by the library.
const inherited = new Map<string, readonly string[]>([
  ...['Dialog', 'Popover', 'Collapsible', 'ContextMenu', 'Toast', 'Tooltip'].map(name => [name + 'RootEmits', ['open']] as const),
  ...['Accordion', 'Tabs', 'Checkbox', 'Rating', 'TagsInput', 'Switch', 'ToggleGroup'].map(name => [name + 'RootEmits', ['modelValue']] as const),
  ['DropdownMenuRootEmits', ['open', 'searchTerm']],
  ['DrawerRootEmits', ['open', 'activeSnapPoint']],
  ['PaginationRootEmits', ['page']],
  ['ProgressRootEmits', ['modelValue', 'max']]
])

const inheritedModels = new Map([
  ['ChatTool', 'open'], ['ChatReasoning', 'open'], ['PromoModal', 'open'],
  ['Toggle', 'modelValue'], ['Calendar', 'placeholder']
])

// nuxt-component-meta doesn't publish pages for all primitives (e.g. ProseH1).
// Keep their explicitly declared members as a fallback, never infer arbitrary attrs.
export function playInventory(root: string, dataSlots?: Record<string, string[]>) {
  const catalog: Record<string, Surface> = {}
  for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    const name = file.split(/[/\\]/).at(-1)!.replace(/\.vue$/, '')
    if (!file.endsWith('.vue') || !/^[A-Z]\w*$/.test(name)) continue
    const prose = file.startsWith('prose')
    const tag = (prose ? 'Prose' : 'B24') + name
    const source = readFileSync(join(root, file), 'utf8')
    if (dataSlots) {
      const template = source.slice(source.indexOf('<template>'))
      dataSlots[tag] = [...new Set(Array.from(template.matchAll(/\sdata-slot="([\w-]+)"/g), match => match[1]!))]
    }
    const script = source.match(/<script lang="ts">([\s\S]*?)<\/script>/)?.[1] ?? ''
    const ast = ts.createSourceFile(name + '.ts', script, ts.ScriptTarget.Latest, true)
    const surface: Surface = { props: [], slots: [], emits: [] }
    for (const declaration of ast.statements) {
      if (!ts.isInterfaceDeclaration(declaration)) continue
      const prefix = prose ? tag : name
      if (declaration.name.text === prefix + 'Emits') {
        for (const clause of declaration.heritageClauses ?? []) {
          for (const type of clause.types) {
            for (const model of inherited.get(type.expression.getText(ast)) ?? []) {
              surface.emits.push({ name: 'update:' + model })
              // ContentNavigation forwards Accordion events but controls its own value.
              if (name === 'ContentNavigation' && model === 'modelValue') continue
              surface.props.push({ name: model, type: model === 'open' ? 'boolean' : undefined })
            }
          }
        }
      }
      for (const member of declaration.members) {
        if (!member.name || (!ts.isIdentifier(member.name) && !ts.isStringLiteral(member.name))) continue
        const field = member.name.text
        if (declaration.name.text === prefix + 'Props' && ts.isPropertySignature(member)) {
          surface.props.push({ name: field, type: member.type?.getText(ast).slice(0, 180), required: !member.questionToken })
        }
        if (declaration.name.text === prefix + 'Emits') surface.emits.push({ name: field })
        if (declaration.name.text === prefix + 'Slots') surface.slots.push({ name: field })
      }
    }
    // Models inherited through Pick/Omit on Props, verified against public metadata.
    const inheritedProp = inheritedModels.get(name)
    if (!prose && inheritedProp && surface.emits.some(event => event.name === 'update:' + inheritedProp) && !surface.props.some(prop => prop.name === inheritedProp)) {
      surface.props.push({ name: inheritedProp, type: inheritedProp === 'placeholder' ? undefined : 'boolean' })
    }
    const setup = source.match(/<script setup[^\n]*>\n([\s\S]*?)<\/script>/)?.[1] ?? ''
    const body = ts.createSourceFile(name + '.ts', setup, ts.ScriptTarget.Latest, true)
    for (const statement of body.statements) {
      if (!ts.isVariableStatement(statement)) continue
      for (const declaration of statement.declarationList.declarations) {
        const call = declaration.initializer
        if (!call || !ts.isCallExpression(call) || call.expression.getText(body) !== 'defineModel') continue
        const arg = call.arguments[0]
        const model = arg && ts.isStringLiteral(arg) ? arg.text : 'modelValue'
        if (!surface.props.some(prop => prop.name === model)) surface.props.push({ name: model })
        surface.emits.push({ name: 'update:' + model })
      }
    }
    for (const match of source.matchAll(/<slot(?=\s|\/?>)([^>]*)>/g)) {
      const attributes = match[1]!
      if (/:name=/.test(attributes)) continue
      const slot = attributes.match(/\bname="([\w-]+)"/)?.[1] ?? 'default'
      if (!surface.slots.some(s => s.name === slot)) surface.slots.push({ name: slot })
    }
    catalog[tag] = surface
  }
  return catalog
}
