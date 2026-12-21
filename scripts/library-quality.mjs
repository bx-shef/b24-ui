// Run at the repository root after building docs. Store only API names and counts.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { createJiti } from 'jiti'
import { globSync } from 'tinyglobby'

const jiti = createJiti(import.meta.url)
const { playInventory } = jiti('../docs/utils/playInventory.ts')
const { componentPage } = jiti('../docs/utils/playGuide.ts')
const inventory = playInventory('src/runtime/components')
const meta = process.env.COMPONENT_META || 'docs/.output/public/api/component-meta'
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const names = members => [...new Set(members.map(member => member.name))].sort().map(name => '`' + name + '`').join(', ') || '—'
const tags = Object.keys(inventory).sort()
const files = globSync('src/runtime/components/**/*.vue')
const specs = globSync('test/components/**/*.spec.ts')
const registry = ['| Компонент | API | Свойства | События | Слоты |', '|---|---|---|---|---|']
const matrix = ['| Компонент | Тест | В Play | Вне Play |', '|---|---|---:|---:|']
const report = process.argv[2] && read(process.argv[2])
// Keep this explicit. A new file must have a matching spec or reviewed coverage here.
const composition = new Set([
  'B24App', 'B24ColorModeAvatar', 'B24ColorModeSelect', 'B24ColorModeSwitch', 'B24EditorEmojiMenu',
  'B24EditorMentionMenu', 'B24LinkBase', 'B24LocaleSelect', 'B24NavbarDivider', 'B24NavbarSection',
  'B24NavbarSpacer', 'B24OverlayProvider', 'B24SidebarBody', 'B24SidebarFooter', 'B24SidebarHeader',
  'B24SidebarHeading', 'B24SidebarSection', 'B24SidebarSpacer',
  ...'Accordion AccordionItem Badge Blockquote CardGroup Caution Code CodeGroup CodePreview Em Field FieldGroup H1 H2 H3 H4 H5 H6 Hr Kbd Li Note Ol P Script Steps Strong Table Tabs TabsItem Tbody Td Thead Tip Tr Ul Warning'.split(' ').map(name => 'Prose' + name)
])
const shared = {
  B24ContextMenuContent: 'ContextMenu',
  B24DropdownMenuContent: 'DropdownMenu',
  B24Toaster: 'Toast',
  ProseA: 'prose/UnsafeComponent',
  ProseCodeIcon: 'ProsePre'
}

function specFor(tag, file) {
  const direct = 'test/components/' + file.split('/components/')[1].replace('.vue', '.spec.ts')
  const spec = shared[tag] || (composition.has(tag) ? 'LibraryComposition' : specs.includes(direct) ? direct.slice('test/components/'.length, -8) : tag)
  const path = 'test/components/' + spec + '.spec.ts'
  if (!specs.includes(path)) throw new Error('Check coverage for ' + tag)
  return `[${spec}](../${path})`
}

for (const tag of tags) {
  const file = files.find(file => (file.includes('/prose/') ? 'Prose' : 'B24') + basename(file, '.vue') === tag)
  const ref = `[${tag}](../${file})`
  const page = componentPage(tag)
  const path = join(meta, tag + '.json')
  const data = existsSync(path) ? read(path) : null
  if (data && data.pascalName !== tag) throw new Error('Wrong metadata for ' + tag)
  const surface = data ? data.meta : inventory[tag]
  registry.push(`| ${ref} | ${data ? 'meta' : 'частично'} | ${names(surface.props)} | ${names(data ? surface.events : surface.emits)} | ${names(surface.slots)} |`)
  if (report) {
    const ownPage = page?.section === 'components' && (page.slug !== 'sidebar-layout' || tag === 'B24SidebarLayout')
    const counts = ownPage && report.coverage[page.slug]
    if (ownPage && !counts) throw new Error('Missing preview report for ' + tag)
    matrix.push(`| ${ref} | ${specFor(tag, file)} | ${counts ? counts.linked : '—'} | ${counts ? counts.unavailable : '—'} |`)
  }
}

function replaceTable(file, lines) {
  const marker = '<!-- generated -->'
  const content = readFileSync(file, 'utf8')
  if (!content.includes(marker)) throw new Error('Missing marker in ' + file)
  writeFileSync(file, [content.split(marker)[0], marker, '\n\n', lines.join('\n'), '\n'].join(''))
}

if (!existsSync(join(meta, 'B24Form.json'))) throw new Error('Build docs before generating the registry')
replaceTable('docs/component-registry.md', registry)
if (report) replaceTable('docs/quality-matrix.md', matrix)
