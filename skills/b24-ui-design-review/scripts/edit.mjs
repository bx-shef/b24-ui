import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, realpathSync } from 'node:fs'
import { join, relative, isAbsolute, sep } from 'node:path'
import { choose, fieldText, inspect, matchesOutlet, resolvePick, takeSelection } from './picker.mjs'

const refuse = reason => ({ status: 'refused', reason })

// Resolve again after every pause. The editor must still perform its own
// atomic version check. No read-then-write fallback to the filesystem.
async function current(context, selection) {
  try {
    return await checkCurrent(context, selection)
  } catch {
    return refuse('unavailable')
  }
}

async function checkCurrent({ root, page, id, label }, selection) {
  const matches = selection.scope === 'field'
    ? await fieldText(page, id, selection.attribute, selection.inForm)
    : await page.locator('[data-b24-pick="' + id + '"]').evaluateAll(nodes =>
        nodes.length === 1 && !nodes[0].hasAttribute('data-b24-pick-inherited')
        && nodes[0].querySelector('[data-slot="labelInner"]')?.textContent)
  if (matches !== label) return refuse('changed-dom')
  if (selection.scope !== 'field' && !await matchesOutlet(page, id, selection.scope)) return refuse('outlet')
  const target = resolvePick(id, root, matches)
  if (target.status !== 'selected') return target
  if (Object.keys(selection).some(key => target[key] !== selection[key])) return refuse('stale')
  const file = join(root, target.file)
  const rel = relative(root, realpathSync(file))
  if (isAbsolute(rel) || rel.split(sep).join('/') !== target.file || rel.startsWith('..')) return refuse('outside')
  const stat = lstatSync(file)
  if (!stat.isFile() || stat.nlink !== 1) return refuse('unsafe-file')
  const bytes = readFileSync(file)
  const source = bytes.toString('utf8')
  if (!bytes.equals(Buffer.from(source)) || createHash('sha256').update(bytes).digest('hex') !== target.revision) return refuse('stale')
  return { file, source }
}

// Call once in the same Node process as pickButton. An editor implements
// snapshot(path) and compareAndEdit(path, snapshot, change), both local.
export async function proposeLabel(selection, text, editor) {
  if (selection?.attribute === 'placeholder') return refuse('wrong-target')
  return proposeText(selection, text, editor)
}

export async function proposeText(selection, text, editor) {
  const context = takeSelection(selection)
  if (!context) return refuse('fresh-selection-required')
  if (typeof text !== 'string' || !text.trim() || !text.isWellFormed() || /\p{Cc}/u.test(text)) return refuse('invalid-label')
  if (text === context.label) return refuse('unchanged')
  const { start, end } = selection
  const before = await current(context, selection)
  if (before.reason) return before
  const { file, source } = before
  const old = source.slice(start, end)
  const escaped = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll('\'', '&#39;')
  const replacement = old[0] + escaped + old[0]
  const next = source.slice(0, start) + replacement + source.slice(end)
  const targets = inspect(context.root, selection.file, next)
    .filter(t => t.result.status === 'selected' && t.result.start === start)
  const stop = start + replacement.length
  if (targets.length !== 1 || targets[0].label !== text || targets[0].result.end !== stop
    || source.slice(0, start) !== next.slice(0, start) || source.slice(end) !== next.slice(stop)) return refuse('invalid-template')

  const diff = Object.freeze({ ...selection, status: 'preview', old, replacement })
  if (typeof editor?.snapshot !== 'function' || typeof editor.compareAndEdit !== 'function') return { status: 'manual', diff }
  const snapshot = editor.snapshot(file)
  if (snapshot && snapshot.text !== source) return refuse('editor-conflict')
  if (!Number.isSafeInteger(snapshot?.version)) return { status: 'manual', diff }
  const version = snapshot.version
  let pending = true
  function cancel() {
    if (!pending) return refuse('consumed')
    pending = false
    return { status: 'cancelled' }
  }
  async function apply() {
    if (!pending) return refuse('consumed')
    pending = false
    const check = await current(context, selection)
    if (check.reason) return check
    const now = editor.snapshot(file)
    if (check.file !== file || check.source !== source || now?.version !== version || now.text !== source) return refuse('editor-conflict')
    try {
      const accepted = await editor.compareAndEdit(file, snapshot, { start, end, replacement })
      if (!accepted) return refuse('editor-conflict')
      return editor.snapshot(file)?.text === next ? { status: 'applied' } : { status: 'verify-manually' }
    } catch {
      return { status: 'verify-manually' }
    }
  }
  return { status: 'pending', diff, cancel, apply }
}

// VS Code extension host. TextEditor.edit captures the document version
// synchronously. Leave saving and undo to the user's normal editor workflow.
export function vscodeEditor(editor, Range) {
  const doc = editor.document
  function snapshot(file) {
    if (doc.isClosed || editor.document !== doc || doc.uri.scheme !== 'file' || doc.uri.fsPath !== file) return
    return { version: doc.version, text: doc.getText() }
  }
  return {
    snapshot,
    compareAndEdit(file, expected, change) {
      const now = snapshot(file)
      if (!now || now.version !== expected.version || now.text !== expected.text) return false
      return editor.edit((builder) => {
        builder.replace(new Range(doc.positionAt(change.start), doc.positionAt(change.end)), change.replacement)
      })
    }
  }
}

if (import.meta.main) {
  const text = readFileSync(0, 'utf8').replace(/\r?\n$/, '')
  const result = await choose(new URL(process.argv[2]), selection =>
    selection.status === 'selected' ? proposeLabel(selection, text) : selection)
  console.log(JSON.stringify(result))
  if (result.status !== 'manual') process.exitCode = 1
}
