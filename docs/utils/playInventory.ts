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
      for (const member of declaration.members) {
        if (!member.name || !ts.isIdentifier(member.name)) continue
        const field = member.name.text
        if (declaration.name.text === prefix + 'Props' && ts.isPropertySignature(member)) {
          surface.props.push({ name: field, type: member.type?.getText(ast).slice(0, 180), required: !member.questionToken })
        }
        if (declaration.name.text === prefix + 'Slots') surface.slots.push({ name: field })
      }
    }
    catalog[tag] = surface
  }
  return catalog
}
