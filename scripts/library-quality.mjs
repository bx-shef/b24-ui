// Run at the repository root after building docs. Store only API names and counts.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { createJiti } from 'jiti'
import { globSync } from 'tinyglobby'

const jiti = createJiti(import.meta.url)
const { playInventory } = jiti('../docs/utils/playInventory.ts')
const { componentPage } = jiti('../docs/utils/playGuide.ts')
const inventory = playInventory('src/runtime/components')
const root = process.env.DOCS_PUBLIC || 'docs/.output/public'
const meta = join(root, 'api/component-meta')
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const names = members => [...new Set(members.map((member) => {
  if (typeof member.name !== 'string' || !/^[\w:-]+$/.test(member.name)) throw new Error('Invalid API name')
  return member.name
}))].sort().map(name => '`' + name + '`').join(', ') || '—'
const tags = Object.keys(inventory).sort()
const files = globSync('src/runtime/components/**/*.vue')
const specs = globSync('test/components/**/*.spec.ts')
const { vueExclude } = jiti('../test/vitest-include.ts')
const vue = new Set(globSync('components/**/*.spec.ts', { cwd: 'test', ignore: vueExclude }))
const registry = ['| Компонент | API | Свойства | События | Слоты |', '|---|---|---|---|---|']
const matrix = ['| Компонент | Тест | Успех / пропуск в файле | Страница | В Play | Вне Play | Действие |', '|---|---|---:|---|---:|---:|---|']
const report = process.argv[2] && read(process.argv[2])
const tests = report && read(process.argv[3])
const previous = readFileSync('docs/component-registry.md', 'utf8')
const published = new Set(Array.from(previous.matchAll(/^\| \[(\w+)\].*?\| meta \|/gm), match => match[1]))
const count = value => Number.isSafeInteger(value) && value >= 0
if (report) {
  const site = new URL(process.env.PLAYGROUND_SITE || 'https://b24-ui.bx-shef.by/').origin
  if (site !== report.site || !report.build || report.build !== read(join(root, '_nuxt/builds/latest.json')).id) throw new Error('Wrong docs build or site')
  if (!tests.success || !count(report.distinct) || !report.distinct) throw new Error('Incomplete run')
  let linked = 0
  for (const row of Object.values(report.coverage)) {
    if (!count(row.linked) || !count(row.unavailable) || typeof row.interaction !== 'boolean') throw new Error('Invalid page results')
    linked += row.linked
  }
  if (linked < report.distinct || !Object.hasOwn(report.coverage, 'chat')) throw new Error('Missing catalog results')
}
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
  const runs = tests.testResults.filter(result => result.name.replaceAll('\\', '/').endsWith('/' + path))
  const both = vue.has(path.slice('test/'.length))
  if (runs.length !== (both ? 2 : 1) || runs.some(run => run.status !== 'passed')) throw new Error('Expected passing suites for ' + path)
  const cases = runs.flatMap(run => run.assertionResults)
  const passed = cases.filter(test => test.status === 'passed').length
  if (!passed) throw new Error('No passing tests for ' + path)
  return `[${spec}](../${path}) | ${passed} / ${cases.length - passed} · ${both ? 'Vue + Nuxt' : 'Nuxt'}`
}

// Guard the API assumptions used by interactionHint as well as inherited models.
const hints = {
  B24Alert: ['!open', '@update:open'],
  B24CommandPalette: ['!open', '@update:open'],
  B24ContentNavigation: ['!modelValue', '@update:modelValue'],
  B24Calendar: ['modelValue', '!startValue', '!validModelValue', '@update:startValue', '@update:validModelValue'],
  B24Chip: ['text', 'show', '@update:show'],
  B24Button: ['onClick', 'type'],
  B24Form: ['state', 'loadingAuto', '@error'],
  B24FormField: ['name'],
  B24AuthForm: ['submit', '@submit'],
  B24SelectMenu: ['valueKey', 'multiple', 'searchTerm'],
  B24InputMenu: ['valueKey', 'multiple', 'searchTerm'],
  B24Table: ['data', 'columns'],
  B24Sidebar: ['open', '@update:open']
}

for (const tag of tags) {
  const file = files.find(file => (file.includes('/prose/') ? 'Prose' : 'B24') + basename(file, '.vue') === tag)
  const ref = `[${tag}](../${file})`
  const page = componentPage(tag)
  const path = join(meta, tag + '.json')
  const data = existsSync(path) ? read(path) : null
  if (!data && published.has(tag)) throw new Error('Missing metadata for ' + tag)
  if (data && data.pascalName !== tag) throw new Error('Wrong metadata for ' + tag)
  const surface = data ? data.meta : inventory[tag]
  if (data) {
    for (const key of hints[tag] ?? []) {
      const members = key.startsWith('@') ? surface.events : surface.props
      if (members.some(member => member.name === key.replace(/^[@!]/, '')) === key.startsWith('!')) throw new Error('Review interaction hint for ' + tag + '.' + key)
    }
    for (const event of inventory[tag].emits.filter(e => e.name.startsWith('update:'))) {
      const prop = event.name.slice(7)
      const fallback = inventory[tag].props.some(p => p.name === prop)
      const verified = surface.props.some(p => p.name === prop) && surface.events.some(e => e.name === event.name)
      if (fallback !== verified) throw new Error('Review fallback model ' + tag + '.' + prop)
    }
  }
  registry.push(`| ${ref} | ${data ? 'meta' : 'частично'} | ${names(surface.props)} | ${names(data ? surface.events : surface.emits)} | ${names(surface.slots)} |`)
  if (report) {
    const ownPage = page?.section === 'components' && (page.slug !== 'sidebar-layout' || tag === 'B24SidebarLayout')
    const counts = ownPage && report.coverage[page.slug]
    if (ownPage && !counts) throw new Error('Missing preview report for ' + tag)
    const source = page ? `[${page.slug}](https://b24-ui.bx-shef.by/docs/${page.section}/${page.slug}/)` : 'исходник'
    matrix.push(`| ${ref} | ${specFor(tag, file)} | ${source} | ${counts ? counts.linked : '—'} | ${counts ? counts.unavailable : '—'} | ${counts?.interaction ? 'да' : '—'} |`)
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
