import { babelParse, parse } from 'vue/compiler-sfc'

// Only text literals are editable. Never treat a variable, event expression
// or object key as display copy. Offsets must match the undecoded source.
export function confirmationCopy(source: string) {
  const { descriptor, errors } = parse(source)
  const queue = [...(descriptor.template?.ast?.children ?? [])]
  const ranges: { start: number, end: number, value: string, action: boolean }[] = []
  const events: { start: number, end: number, handler: string }[] = []
  let found = false
  if (errors.length) return
  while (queue.length) {
    const node = queue.shift()!
    if (node.type !== 1) continue
    queue.push(...node.children)
    const tag = node.tag.replaceAll('-', '').toLowerCase()
    for (const prop of node.props) {
      if (tag === 'b24modal' && prop.type === 7 && prop.name === 'on' && prop.arg?.type === 4
        && ['confirm', 'alternative'].includes(prop.arg.content) && prop.exp?.type === 4) {
        const { start, end, source: handler } = prop.exp.loc
        events.push({ start: start.offset, end: end.offset, handler })
      }
      if (prop.type === 6 && prop.value && ['b24modal', 'b24button', 'b24pagefeature'].includes(tag)
        && ['label', 'title', 'description'].includes(prop.name)) {
        const { start, end, source: raw } = prop.value.loc
        if (/^"[^"<>&{}\r\n]+"$/.test(raw)) ranges.push({ start: start.offset + 1, end: end.offset - 1, value: prop.value.content, action: false })
      }
      if (tag === 'b24modal' && prop.type === 7 && prop.name === 'bind' && !prop.arg) found = true
      if (tag !== 'b24modal' || prop.type !== 7 || prop.name !== 'bind' || prop.arg?.type !== 4 || prop.arg.content !== 'confirm') continue
      found = true
      if (prop.exp?.type !== 4 || prop.exp.content !== prop.exp.loc.source) continue
      const offset = prop.exp.loc.start.offset - 1
      const expr = babelParse('(' + prop.exp.content + ')', { plugins: ['typescript'] }).program.body[0]
      if (expr?.type !== 'ExpressionStatement' || expr.expression.type !== 'ObjectExpression') continue
      const objects = [expr.expression]
      for (const obj of objects) {
        for (const field of obj.properties) {
          if (field.type !== 'ObjectProperty' || field.computed || field.key.type !== 'Identifier') continue
          const value = field.value
          if (field.key.name === 'actions' && value.type === 'ArrayExpression') {
            for (const item of value.elements) if (item?.type === 'ObjectExpression') objects.push(item)
          }
          if (['label', 'cancel'].includes(field.key.name) && value.type === 'StringLiteral' && value.value
            && source.slice(offset + value.start!, offset + value.end!) === '\'' + value.value + '\'') {
            ranges.push({ start: offset + value.start! + 1, end: offset + value.end! - 1, value: value.value, action: true })
          }
        }
      }
    }
  }
  if (!found) return
  let shape = source
  for (const r of ranges.sort((a, b) => b.start - a.start)) shape = shape.slice(0, r.start) + shape.slice(r.end)
  return { shape, ranges, events }
}

export function changeConfirmation(source: string, prompt: string) {
  const match = /^(?:замени|переименуй|измени)\s+(?:подпись |кнопку |заголовок )?«([^»]+)» на «([^"'<>&{}\x60\\\r\n«»]{1,150})»[.!]?$/iu.exec(prompt)
  if (!match) return
  const copy = confirmationCopy(source)
  if (!copy) return
  const targets = copy.ranges.filter(r => r.value === match[1])
  if (!targets.length) return
  const target = targets[0]!
  const next = match[2]!.trim()
  if (targets.length !== 1 || !next || (target.action && copy.ranges.some(r => r.action && r.value === next))) throw new Error('Нужны однозначные разные подписи действий.')
  return source.slice(0, target.start) + next + source.slice(target.end)
}
