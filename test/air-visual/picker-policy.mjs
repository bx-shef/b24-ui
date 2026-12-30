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
transform(source)
process.env.B24_PICK_SESSION = randomBytes(16).toString('hex')
assert.equal(resolvePick(b, root).reason, 'unknown-file')
delete process.env.B24_PICK_SESSION
assert.equal(resolvePick(a, root).reason, 'inactive')
console.log('OK: activation, duplicate labels, ambiguous templates, stale file, symlinks, separate sessions')
