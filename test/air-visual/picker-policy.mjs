import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { sourcePicker, resolvePick } from '../../skills/b24-ui-design-review/scripts/picker.mjs'

const results = mkdtempSync(join(tmpdir(), 'picker-check-'))
const root = mkdtempSync(join(results, 'policy-'))
symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'dir')
const file = join(root, 'Sample.vue')
const config = { command: 'serve', mode: 'development' }
const plugin = sourcePicker(root)
delete process.env.B24_PICK_SESSION
assert.equal(plugin.apply({}, config), false)
process.env.B24_PICK_SESSION = randomBytes(16).toString('hex')
assert.equal(plugin.apply({}, config), true)
assert.equal(plugin.apply({}, { ...config, command: 'build' }), false)
assert.equal(plugin.apply({}, { ...config, mode: 'production' }), false)
assert.throws(() => plugin.configResolved({ server: { host: '0.0.0.0' } }))
const source = '<template><B24Button label="Один" /><B24Button label="Один" /></template>'
function transform(input) {
  writeFileSync(file, input)
  const output = plugin.transform(input, file)?.code || ''
  assert.equal(readFileSync(file, 'utf8'), input)
  assert(!output.includes(root))
  return [...output.matchAll(/data-b24-pick="([a-f0-9]+)"/g)].map(match => match[1])
}
const [a, b] = transform(source)
assert.notEqual(a, b)
assert.equal(resolvePick(b, root, 'Переопределение').reason, 'overridden-label')
assert.equal(resolvePick(a, root).start, source.indexOf('"Один"'))
assert.equal(resolvePick(b, root).start, source.lastIndexOf('"Один"'))
assert.equal(resolvePick('../../outside.vue', root).reason, 'invalid')
const changed = source + '\n<!-- manual -->'
writeFileSync(file, changed)
assert.equal(resolvePick(b, root).reason, 'stale')
assert.equal(readFileSync(file, 'utf8'), changed)
const outside = join(results, 'outside-' + randomBytes(8).toString('hex') + '.vue')
writeFileSync(outside, source)
const link = join(root, 'link.vue')
symlinkSync(outside, link)
assert.equal(plugin.transform(source, outside), undefined)
assert.equal(plugin.transform(source, link), undefined)
for (const [template, reason] of [
  ['<div v-for="n in 1"><B24Button label="A" /></div>', 'v-for'],
  ['<Widget><B24Button label="A" /></Widget>', 'slot'],
  ['<Widget><template #title><B24Button label="A" /></template></Widget>', 'slot'],
  ['<B24Button label="A" v-bind="props" />', 'dynamic'],
  ['<B24Button label="A" :label="computed" />', 'dynamic'],
  ['<B24Button label="A" :[key]="value" />', 'dynamic'],
  ['<B24Button />', 'static-label-required']
]) {
  const [id] = transform('<template>' + template + '</template>')
  assert.deepEqual(resolvePick(id, root), { status: 'refused', reason })
}
assert.equal(transform('<template><B24Button label="a" label="b"/></template>').length, 0)
assert.equal(transform('<template><B24Button data-b24-pick="x" label="a"/></template>').length, 0)
const button = '<B24Button label="A" />'
const modal = '<B24Modal><template #footer>' + button + '</template></B24Modal>'
const card = '<B24Form><B24PageCard>' + button + '</B24PageCard></B24Form>'
function checkSlot(body, script = '') {
  const [id] = transform(script + '<template>' + body + '</template>')
  return resolvePick(id, root, 'A')
}
assert.equal(checkSlot(modal).scope, 'footer')
assert.equal(checkSlot(modal.replace('#footer', 'v-slot:footer')).scope, 'footer')
assert.equal(checkSlot(card).scope, 'card')
for (const body of [
  ...[modal, card].map(html => html.replace('Button ', 'Button :as="Widget" ')),
  ...['#footer="props"', '#footer.foo', '#[name]', '#body', '#footer v-for="i in 2"'].map(attr => modal.replace('#footer', attr)),
  '<Widget>' + modal + '</Widget>', '<div v-for="i in 2">' + card + '</div>',
  modal.replace(button, '<div>' + button + '</div>'),
  card.replace('PageCard>', 'PageCard v-bind="options">'),
  card.replace('PageCard>', 'PageCard is="vue:Custom">'),
  card.replace('Form>', 'Form :as="widget">'),
  modal.replace('Modal>', 'Modal is="vue:Custom">'),
  modal.replace('Button ', 'Button is="vue:Custom" '),
  '<B24App is="vue:Custom">' + card + '</B24App>'
]) assert.equal(checkSlot(body).status, 'refused', body)
assert.equal(checkSlot(modal, '<script setup>import B24Modal from "./Other.vue"</script>').status, 'refused')
const field = '<B24FormField label="Фирма"><B24Input v-model="name" placeholder="Название" /></B24FormField>'
const pair = '<template><B24Form :state="draft">' + field + '</B24Form></template>'
const pairIds = transform(pair)
assert.deepEqual(pairIds.map(id => resolvePick(id, root).attribute), ['label', 'placeholder'])
assert.equal(resolvePick(pairIds[1], root, 'Другое').status, 'refused')
for (const unsupported of [
  field.replace('label=', ':label='),
  field.replace('placeholder=', ':placeholder='),
  field.replace('v-model=', 'v-bind="attrs" v-model='),
  field.replace('v-model=', 'aria-label="Другое" v-model='),
  field.replace('v-model=', 'v-for="n of names" v-model='),
  field.replace('</B24FormField>', '<B24Input /></B24FormField>'),
  field.replace('</B24FormField>', '<template #label>Нет</template></B24FormField>'),
  '<Widget>' + field + '</Widget>',
  '<div v-for="item in rows">' + field + '</div>'
]) assert.deepEqual(transform('<template><div>' + unsupported + '</div></template>'), [])
assert.deepEqual(transform('<script setup>import B24Input from "./Other.vue"</script>' + pair), [])
assert.deepEqual(transform('<template>' + field + '</template>'), [])
transform(source)
process.env.B24_PICK_SESSION = randomBytes(16).toString('hex')
assert.equal(resolvePick(b, root).reason, 'unknown-file')
delete process.env.B24_PICK_SESSION
assert.equal(resolvePick(a, root).reason, 'inactive')
console.log('OK: activation, duplicate labels, ambiguous templates, stale file, symlinks, separate sessions')
