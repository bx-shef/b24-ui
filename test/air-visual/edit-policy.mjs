import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, renameSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pickButton, sourcePicker } from '../../skills/b24-ui-design-review/scripts/picker.mjs'
import { proposeLabel } from '../../skills/b24-ui-design-review/scripts/edit.mjs'
import { fixture } from './edit-check.mjs'

process.env.B24_PICK_SESSION = randomBytes(16).toString('hex')
const dir = mkdtempSync(join(tmpdir(), 'edit-'))
const root = mkdtempSync(join(dir, 'project-'))
symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'dir')
const file = join(root, 'Sample.vue')
const source = `<template>📌\r\n<B24Button label='А' /><B24Button label='А' /></template>\r\n<!-- Моё -->`
writeFileSync(file, source)
const code = sourcePicker(root).transform(source, file).code
const id = [...code.matchAll(/data-b24-pick="([a-f0-9]+)"/g)][1][1]
let dom = 'А'
// Stub only browser transport. The marker, filesystem and Vue compiler are real.
const page = {
  url: () => 'http://localhost/',
  evaluate: () => ({ id, unique: true, label: 'А' }),
  locator: () => ({ evaluateAll: () => dom })
}
const buffer = fixture(file, source)
const select = () => pickButton(page, { root })
const proposal = async (editor = buffer.editor) => proposeLabel(await select(), 'О\'Б <&> "😉"', editor)
const manual = await proposal({ snapshot: () => ({ text: source }), compareAndEdit: assert.fail })
assert.equal(manual.status, 'manual')
assert.equal(manual.diff.start, source.lastIndexOf('\'А\''))
assert.equal(manual.diff.replacement, '\'О&#39;Б &lt;&amp;&gt; &quot;😉&quot;\'')
for (const bad of ['', '  ', 'А\nБ', '\u0000', '\uD800']) assert.equal((await proposeLabel(await select(), bad)).reason, 'invalid-label')
const duplicate = await proposal()
dom = false
assert.equal((await duplicate.apply()).reason, 'changed-dom')
dom = 'А'
const lost = await proposal({ ...buffer.editor, compareAndEdit() {
  throw new Error('lost')
} })
assert.equal((await lost.apply()).status, 'verify-manually')
assert.equal((await lost.apply()).reason, 'consumed')
const uncertain = await proposal({ ...buffer.editor, compareAndEdit: () => true })
assert.equal((await uncertain.apply()).status, 'verify-manually')
assert.equal((await uncertain.apply()).reason, 'consumed')
let closed = false
const detached = await proposal({
  snapshot(path) {
    if (closed) throw new Error('closed')
    return buffer.editor.snapshot(path)
  },
  compareAndEdit(...args) {
    closed = true
    return buffer.editor.compareAndEdit(...args)
  }
})
assert.equal((await detached.apply()).status, 'verify-manually')
assert.equal((await detached.apply()).reason, 'consumed')
assert.notEqual(buffer.get(), source)
buffer.type(source)
const race = await proposal({
  ...buffer.editor,
  compareAndEdit(...args) {
    buffer.type(source + '!')
    return buffer.editor.compareAndEdit(...args)
  }
})
assert.equal((await race.apply()).reason, 'editor-conflict')
assert.equal(buffer.get(), source + '!')
buffer.type(source)
const one = await proposal()
const [ok, replay] = await Promise.all([one.apply(), one.apply()])
assert.equal(ok.status, 'applied')
assert.equal(replay.reason, 'consumed')
assert.equal(buffer.get(), source.slice(0, manual.diff.start) + manual.diff.replacement + source.slice(manual.diff.end))
buffer.type(source)
const outside = join(dir, 'outside.vue')
const move = await proposal()
renameSync(file, outside)
symlinkSync(outside, file)
assert.equal((await move.apply()).status, 'refused')
assert.equal(readFileSync(outside, 'utf8'), source)
assert.equal(buffer.get(), source)
console.log('OK: manual fallback, escaping, CRLF, identical labels, stale DOM, lost response, racing editor, replay, symlink')
