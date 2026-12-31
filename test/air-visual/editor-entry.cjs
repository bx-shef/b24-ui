// VS Code loads this fixed test entry in a separate extension host.
const { join } = require('node:path')

exports.run = async () => {
  const { B24_EDITOR_CASE: scenario, B24_EDITOR_ROOT: root, B24_EDITOR_URL: url } = process.env
  if (!root || !url || !['button', 'sequence'].includes(scenario)) throw new Error('Invalid editor test configuration')
  const test = scenario === 'sequence' ? await import('./sequence-case.mjs') : await import('./edit-vscode.mjs')
  return test.run(require('vscode'), root, url, join(root, 'editor.json'))
}
