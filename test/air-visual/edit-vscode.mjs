// Optional integration with an isolated VS Code extension host. Use only
// with the temporary project created by picker-check.mjs.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { pickButton } from '../../skills/b24-ui-design-review/scripts/picker.mjs'
import { proposeLabel, vscodeEditor } from '../../skills/b24-ui-design-review/scripts/edit.mjs'

export async function run(vscode, root, url, report) {
  const file = join(root, 'app/Detail.vue')
  const doc = await vscode.workspace.openTextDocument(file)
  const editor = await vscode.window.showTextDocument(doc)
  const adapter = vscodeEditor(editor, vscode.Range)
  const initial = doc.getText()
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  try {
    const page = await browser.newPage()
    await page.goto(url)
    await page.waitForFunction(() => document.querySelector('#__nuxt,#app')?.__vue_app__)
    await page.getByText('Контакты', { exact: true }).click()
    await page.locator('input').fill('Иван')
    await page.evaluate(() => {
      window.originalFocus = document.activeElement
    })
    const buttons = page.locator('main section button')
    async function propose() {
      const box = await buttons.nth(1).boundingBox()
      const pending = pickButton(page, { root })
      await page.getByText('Выберите кнопку', { exact: false }).waitFor()
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      return proposeLabel(await pending, 'Готово', adapter)
    }
    async function verify(text, count) {
      await page.waitForFunction(text => document.querySelectorAll('main section button')[1]?.textContent === text, text)
      assert.deepEqual(await buttons.allTextContents(), ['Сохранить', text])
      assert.equal(await page.locator('input').inputValue(), 'Иван')
      assert.equal(await page.locator('[role=alert]').count(), 1)
      assert(await page.evaluate(() => window.originalFocus === document.activeElement && document.activeElement.tagName === 'INPUT'))
      const output = page.locator('output')
      assert.equal(await output.textContent(), [count, count].join(','))
      await buttons.first().click()
      assert.equal(await output.textContent(), [count + 1, count].join(','))
      await buttons.nth(1).click()
      assert.equal(await output.textContent(), [count + 1, count + 1].join(','))
      await page.locator('input').focus()
    }
    const cancelled = await propose()
    assert.equal(cancelled.cancel().status, 'cancelled')
    assert.equal(doc.isDirty, false)
    await verify('Сохранить', 0)
    const pending = await propose()
    assert.equal((await pending.apply()).status, 'applied')
    assert.equal(doc.isDirty, true)
    assert.equal(readFileSync(file, 'utf8'), initial)
    assert.equal(doc.getText(), initial.replace('label="Сохранить"', 'label="Готово"'))
    assert(await doc.save())
    assert.equal(readFileSync(file, 'utf8'), doc.getText())
    await verify('Готово', 1)
    await vscode.commands.executeCommand('undo')
    assert.equal(doc.getText(), initial)
    assert(await doc.save())
    await verify('Сохранить', 2)
    const stale = await propose()
    await editor.edit(builder => builder.insert(doc.positionAt(0), '<!-- Мой текст -->'))
    assert.equal((await stale.apply()).reason, 'editor-conflict')
    assert.equal(doc.getText(), '<!-- Мой текст -->' + initial)
    assert.equal(readFileSync(file, 'utf8'), initial)
    writeFileSync(report, JSON.stringify({ version: vscode.version, buttonIndex: 2, actionsAfterUndo: [3, 3], cancelled: true, saved: true, hotReload: true, undo: true, conflict: true }, null, 2))
  } finally {
    await browser.close()
  }
}

export function testEditor(root, url, scenario = 'button') {
  assert.ok(scenario === 'button' || scenario === 'sequence')
  const tmp = mkdtempSync(join(tmpdir(), 'air-editor-'))
  const ext = join(tmp, 'extension')
  mkdirSync(ext)
  writeFileSync(join(ext, 'package.json'), JSON.stringify({ name: 'air-editor-test', version: '0.0.1', publisher: 'local', engines: { vscode: '*' } }))
  const entry = fileURLToPath(new URL('./editor-entry.cjs', import.meta.url))
  const report = join(root, 'editor.json')
  const result = spawnSync(process.env.VSCODE_BIN, [
    '--disable-extensions', '--disable-telemetry', '--disable-gpu', '--skip-welcome', '--skip-release-notes',
    '--user-data-dir=' + join(tmp, 'profile'), '--extensions-dir=' + join(tmp, 'extensions'),
    '--extensionDevelopmentPath=' + ext, '--extensionTestsPath=' + entry
  ], {
    stdio: 'inherit',
    timeout: scenario === 'sequence' ? 300000 : 150000,
    env: { ...process.env, B24_EDITOR_CASE: scenario, B24_EDITOR_ROOT: root, B24_EDITOR_URL: url }
  })
  assert.equal(result.status, 0)
  console.log(readFileSync(report, 'utf8'))
}
