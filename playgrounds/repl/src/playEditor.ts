type Compiler = Pick<typeof import('vue/compiler-sfc'), 'parse'>
export type Change = { component: string, field: string, target?: string, from: string, value: string }
export type Suggestion = { changes?: Change[], append?: string, code?: string }

const colors = new Map([
  ['success', 'air-primary-success'], ['danger', 'air-primary-alert'],
  ['primary', 'air-primary'], ['secondary', 'air-secondary-no-accent']
])

function template(compiler: Compiler, code: string) {
  if (code.length > 20000) throw new Error('Сократите App.vue до 20 000 знаков.')
  const { descriptor, errors } = compiler.parse(code)
  if (errors.length || !descriptor.template?.ast || descriptor.template.src || descriptor.template.lang) throw new Error('Проверьте разметку App.vue.')
  return { descriptor, block: descriptor.template, root: descriptor.template.ast }
}

// Patch only unambiguous static attributes. Dynamic bindings and script blocks stay intact.
function patch(compiler: Compiler, code: string, change: Change) {
  const { root } = template(compiler, code)
  const { component, field, from, value } = change
  if (!/^B24[A-Z]\w+$/.test(component) || !['label', 'title', 'subtitle', 'description', 'placeholder', 'color', 'pulse'].includes(field)
    || typeof from !== 'string' || typeof value !== 'string' || value.length > 500) throw new Error('Недоступная правка.')
  const attr = field === 'pulse' ? 'class' : field
  const queue = [...root.children]
  const edits: string[] = []
  for (const node of queue) {
    if (node.type !== 1) continue
    queue.push(...node.children)
    if (node.tag.replaceAll('-', '').toLowerCase() !== component.toLowerCase()) continue
    if (node.props.some(p => p.type === 7 && p.name === 'bind' && (!p.arg || p.arg.type !== 4 || !p.arg.isStatic || p.arg.content === attr))) continue
    const prop = node.props.find(p => p.type === 6 && p.name === attr)
    const current = prop?.type === 6 ? prop.value?.content ?? '' : ''
    const target = node.props.find(p => p.type === 6 && p.name === 'label')
    if (change.target && (target?.type !== 6 || target.value?.content !== change.target)) continue
    if (field !== 'pulse' && current !== from) continue
    let next = value
    if (field === 'color' || field === 'pulse') {
      if (component !== 'B24Button') throw new Error('Изменить можно только кнопку.')
      if (field === 'color') next = colors.get(value) ?? ''
      else {
        const tokens = new Set(current.split(/\s+/).filter(Boolean))
        if (value === 'on') tokens.add('motion-safe:animate-pulse')
        else if (value === 'off') tokens.delete('motion-safe:animate-pulse')
        else throw new Error('Неизвестная анимация.')
        next = [...tokens].join(' ')
      }
    }
    if ((!next && field !== 'pulse') || /[{}]/.test(next)) throw new Error('Укажите обычный текст.')
    const escaped = next.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    const start = prop?.loc.start.offset ?? node.loc.start.offset + 1 + node.tag.length
    edits.push(code.slice(0, start) + (prop ? '' : ' ') + attr + '="' + escaped + '"' + code.slice(prop?.loc.end.offset ?? start))
  }
  if (edits.length !== 1) throw new Error('Не удалось однозначно выбрать элемент. Уточните подпись или измените привязку в редакторе.')
  return edits[0]!
}

export function prepareChange(compiler: Compiler, before: string, result: Suggestion) {
  let code = result.code ?? before
  for (const change of result.changes ?? []) code = patch(compiler, code, change)
  if (result.append) {
    const { block } = template(compiler, code)
    const end = block.loc.end.offset
    const prefix = code.slice(0, end)
    code = block.content === '' && prefix.endsWith('/>')
      ? prefix.slice(0, -2) + '>\n' + result.append + '\n</template>' + code.slice(end)
      : prefix + '\n' + result.append + '\n' + code.slice(end)
  }
  if (code === before) throw new Error('В примере уже есть эти изменения.')
  template(compiler, code)
  return code
}

export function difference(before: string, after: string) {
  const a = before.split('\n')
  const b = after.split('\n')
  let start = 0
  while (start < a.length && a[start] === b[start]) start++
  while (a.length > start && b.length > start && a.at(-1) === b.at(-1)) {
    a.pop()
    b.pop()
  }
  return [...a.slice(start).map(line => '- ' + line), ...b.slice(start).map(line => '+ ' + line)].join('\n')
}
