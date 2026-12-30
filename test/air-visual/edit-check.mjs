import assert from 'node:assert/strict'
import { join } from 'node:path'
import { proposeLabel, vscodeEditor } from '../../skills/b24-ui-design-review/scripts/edit.mjs'

export const form = `<script setup>
import { ref } from 'vue'
import Detail from './Detail.vue'
const name = ref('')
const tab = ref('Данные')
const actions = ref([0, 0])
</script>
<template>
  <B24App>
    <main>
      <h1>Карточка компании</h1>
      <nav><button v-for="item in ['Данные', 'Контакты']" :key="item" :aria-pressed="tab === item" @click="tab = item">{{ item }}</button></nav>
      <section v-if="tab === 'Контакты'">
        <label>Контакт<input v-model="name" /></label>
        <p v-if="name && !name.includes('@')" role="alert">Укажите адрес электронной почты</p>
        <B24Button label="Сохранить" @click="actions[0]++" />
        <Detail @save="actions[1]++" />
      </section>
      <output>{{ actions.join(',') }}</output>
    </main>
  </B24App>
</template>
<style>
main { width:min(360px,92%); margin:40px auto; padding:20px; background:white; border-radius:16px }
main h1 { font-size:22px; font-weight:600 }
nav { display:flex; gap:16px; margin:16px 0 }
nav [aria-pressed=true] { color:#0064d8; border-bottom:2px solid }
main input { display:block; width:100%; padding:8px; border:1px solid #aaa; border-radius:8px }
main p { color:#b82135; margin:8px 0 16px }
main section section { margin:14px 0 }
</style>`

// Test-only versioned document. Offsets stand in for VS Code positions.
// Only this isolated fixture saves to disk, after the buffer is verified.
export function fixture(file, source) {
  let text = source
  const document = { uri: { fsPath: file, scheme: 'file' }, version: 1, getText: () => text, positionAt: n => n }
  function type(value) {
    text = value
    document.version++
  }
  class Range {
    constructor(start, end) {
      Object.assign(this, { start, end })
    }
  }
  const editor = vscodeEditor({
    document,
    edit(build) {
      const version = document.version
      let next
      build({ replace: ({ start, end }, value) => {
        next = text.slice(0, start) + value + text.slice(end)
      } })
      if (version !== document.version) return false
      type(next)
      return true
    }
  }, Range)
  return { editor, type, get: document.getText }
}

export async function checkEdit({ root, page, mobile, path, read, write, pick }) {
  const file = 'app/Detail.vue'
  const original = read(file)
  const buffer = fixture(join(root, file), original)
  const input = page.locator('input')
  const buttons = page.locator('main section button')
  const output = page.locator('output')
  await page.getByText('Контакты', { exact: true }).click()
  await input.fill('Иван')
  await page.evaluate(() => {
    window.originalFocus = document.activeElement
  })
  const title = 'Записать «А» & "Б"'
  const replacement = '"Записать «А» &amp; &quot;Б&quot;"'
  const select = () => pick(1, buttons, '0,0')
  async function verify(label, actions) {
    assert.equal(await input.inputValue(), 'Иван')
    assert.equal(await page.locator('[role=alert]').textContent(), 'Укажите адрес электронной почты')
    assert.equal(await page.locator('[aria-pressed=true]').textContent(), 'Контакты')
    assert(await page.evaluate(() => window.originalFocus === document.activeElement && document.activeElement.tagName === 'INPUT'))
    assert.deepEqual(await buttons.allTextContents(), ['Сохранить', label])
    for (const i of [0, 1]) {
      if (mobile) await buttons.nth(i).tap()
      else await buttons.nth(i).click()
      assert.equal(await output.textContent(), actions[i])
    }
    await input.focus()
  }

  const first = await select()
  assert.equal(first.file, file)
  assert.equal((await proposeLabel({ ...first }, title, buffer.editor)).reason, 'fresh-selection-required')
  const manual = await proposeLabel(first, title)
  assert.equal(manual.status, 'manual')
  assert.equal(manual.diff.replacement, replacement)
  const cancelled = await proposeLabel(await select(), title, buffer.editor)
  assert.equal(cancelled.cancel().status, 'cancelled')
  assert.equal((await cancelled.apply()).reason, 'consumed')
  assert.equal(buffer.get(), original)
  assert.equal(read(file), original)
  const conflict = await proposeLabel(await select(), title, buffer.editor)
  const manualChange = original + '<!-- Ручная правка -->'
  buffer.type(manualChange)
  assert.equal((await conflict.apply()).reason, 'editor-conflict')
  assert.equal(buffer.get(), manualChange)
  buffer.type(original)
  const staleVersion = await proposeLabel(await select(), title, buffer.editor)
  buffer.type(manualChange)
  buffer.type(original)
  assert.equal((await staleVersion.apply()).reason, 'editor-conflict')
  const selection = await select()
  const proposal = await proposeLabel(selection, title, buffer.editor)
  assert.equal((await proposeLabel(selection, title)).reason, 'fresh-selection-required')
  await verify('Сохранить', ['1,0', '1,1'])
  await page.screenshot({ path: path((mobile ? 'phone' : 'desktop') + '-before.png') })
  assert.equal((await proposal.apply()).status, 'applied')
  assert.equal((await proposal.apply()).reason, 'consumed')
  assert.equal(buffer.get(), original.replace('"Сохранить"', replacement))
  assert.equal(read(file), original)
  write(file, buffer.get())
  await page.getByText(title, { exact: true }).waitFor({ timeout: 15000 })
  await page.screenshot({ path: path((mobile ? 'phone' : 'desktop') + '-after.png') })
  await verify(title, ['2,1', '2,2'])
  assert.equal(read(file), buffer.get())
  const stale = await proposeLabel(await pick(1, buttons, '2,2'), 'Ещё', buffer.editor)
  const saved = buffer.get()
  const user = saved + '\r\n<!-- После выбора -->'
  write(file, user)
  assert(['changed-dom', 'stale'].includes((await stale.apply()).reason))
  assert.equal(read(file), user)
  assert.equal(buffer.get(), saved)
  await page.close()
  write(file, original)
  return { mobile, file, label: title, afterCancel: '1,1', afterSave: '2,2', focus: true, tab: 'Контакты', input: 'Иван', validation: true, preservedConcurrentChanges: true }
}
