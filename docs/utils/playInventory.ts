import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import type { Surface } from '../server/utils/playCatalog'

// nuxt-component-meta doesn't publish pages for all primitives (e.g. ProseH1).
// Keep their explicitly declared members as a fallback, never infer arbitrary attrs.
export function playInventory(root: string) {
  const catalog: Record<string, Surface> = {}
  for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    const name = file.split(/[/\\]/).at(-1)!.replace(/\.vue$/, '')
    if (!file.endsWith('.vue') || !/^[A-Z]\w*$/.test(name)) continue
    const prose = file.startsWith('prose')
    const tag = (prose ? 'Prose' : 'B24') + name
    const source = readFileSync(join(root, file), 'utf8')
    const script = source.match(/<script lang="ts">([\s\S]*?)<\/script>/)?.[1] ?? ''
    const ast = ts.createSourceFile(name + '.ts', script, ts.ScriptTarget.Latest, true)
    const surface: Surface = { props: [], slots: [], emits: [] }
    for (const declaration of ast.statements) {
      if (!ts.isInterfaceDeclaration(declaration)) continue
      const prefix = prose ? tag : name
      // Reka's overlay roots expose open through inherited props and emits.
      if (declaration.name.text === prefix + 'Emits' && declaration.heritageClauses?.some(clause =>
        clause.types.some(type => ['DialogRootEmits', 'PopoverRootEmits', 'DrawerRootEmits'].includes(type.expression.getText(ast))))) {
        surface.emits.push({ name: 'update:open' })
        surface.props.push({ name: 'open', type: 'boolean' })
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
