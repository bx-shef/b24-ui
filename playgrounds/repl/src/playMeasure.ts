import type { Target } from './playTarget'

// Stringified into the opaque REPL. No field values, text, HTML or arbitrary
// messages. The host requests a single sample and validates every identifier.
export function installMeasure() {
  window.addEventListener('message', (event) => {
    if (event.source !== parent || event.data !== 'play:measure' || !event.ports[0]) return
    const port = event.ports[0]
    const nodes: (string | number | null)[][] = []
    const dialogs = document.querySelectorAll('[role="dialog"][data-state="open"]')
    if (dialogs.length > 1) {
      port.postMessage(null)
      port.close()
      return
    }
    const dialog = dialogs[0]
    for (const node of Array.from((dialog ?? document).querySelectorAll('[data-play-node]')).slice(0, 64)) {
      const r = node.getBoundingClientRect()
      if (!r.width || !r.height || r.bottom < 0 || r.top >= innerHeight) continue
      // A partially visible control can have its centre outside the viewport.
      // Probe the centre of the visible intersection instead of sampling outside the frame.
      const visibleX = (Math.max(0, r.left) + Math.min(innerWidth, r.right)) / 2
      const visibleY = (Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2
      const top = document.elementFromPoint(visibleX, visibleY)
      let clipped = false
      for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (!['hidden', 'clip'].includes(getComputedStyle(ancestor).overflowX)) continue
        const bounds = ancestor.getBoundingClientRect()
        const scale = ancestor.offsetWidth ? bounds.width / ancestor.offsetWidth : 1
        const left = bounds.left + ancestor.clientLeft * scale
        if (r.left < left - 1 || r.right > left + ancestor.clientWidth * scale + 1) {
          clipped = true
          break
        }
      }
      const control = node.matches('button,input,textarea,[role=button]')
      const labelled = (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLButtonElement)
        && Array.from(node.labels ?? []).some((label) => {
          if (label.closest('[aria-hidden="true"]')) return false
          const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT)
          for (let text = walker.nextNode(); text; text = walker.nextNode()) {
            if (text.textContent?.trim() && !text.parentElement?.closest('[aria-hidden="true"]')) return true
          }
          return false
        })
      nodes.push([
        node.getAttribute('data-play-node'),
        Number(clipped || r.left < -1 || r.right > innerWidth + 1 || node.scrollWidth > node.clientWidth + 1),
        Number(control && !!top && !node.contains(top)),
        Number(control && !labelled && !node.hasAttribute('aria-label') && !node.hasAttribute('aria-labelledby')
          && !node.textContent?.trim() && !node.querySelector('img[alt]')),
        Number(node.contains(document.activeElement))
      ])
    }
    const regions = Array.from(dialog ? [dialog] : document.querySelectorAll('[data-play-node]')).slice(0, 64).flatMap((el) => {
      const r = el.getBoundingClientRect()
      if (Math.round(r.width * 1000 / innerWidth) < 1 || Math.round(r.height * 1000 / innerHeight) < 1
        || getComputedStyle(el).visibility !== 'visible' || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) return []
      return [[el === dialog ? 'dialog' : el.getAttribute('data-play-node'),
        Math.round(r.x * 1000 / innerWidth), Math.round(r.y * 1000 / innerHeight),
        Math.round(r.width * 1000 / innerWidth), Math.round(r.height * 1000 / innerHeight)]]
    })
    port.postMessage([Number(document.documentElement.scrollWidth > innerWidth + 1), nodes, regions])
    port.close()
  })
}

export function observations(data: unknown, choices: Target[], width: number, height: number): { width: number, height: number, overflow: boolean, rows: string[], regions?: Bounds[] } | undefined {
  if (!Array.isArray(data) || ![2, 3].includes(data.length) || ![0, 1].includes(data[0]) || !Array.isArray(data[1]) || data[1].length > 64) return
  const rows: string[] = []
  const warnings: string[] = []
  let matched = false
  for (const row of data[1]) {
    if (!Array.isArray(row) || row.length !== 5 || ![1, 2, 3, 4].every(i => row[i] === 0 || row[i] === 1)) return
    const target = choices.find(t => t.id === row[0])
    if (!target) return
    matched = true
    const flags = ['overflow', 'covered', 'checkName', 'focus'].filter((_, i) => row[i + 1])
    if (flags.length) (row[1] || row[2] ? warnings : rows).push(target.component + '#' + target.index + ' ' + flags.join(','))
  }
  if (!matched) return
  const sample = { width, height, overflow: !!data[0], rows: [...warnings, ...rows].slice(0, 8) }
  if (data.length === 2) return sample
  if (!Array.isArray(data[2]) || data[2].length > 64) return
  const regions: Bounds[] = []
  for (const row of data[2]) {
    if (!Array.isArray(row) || row.length !== 5) return
    const [id, ...box] = row
    const kind = id === 'dialog' ? 'dialog' : choices.find(choice => choice.id === id)?.component
    if (!kind || !validBox(box)) return sample
    if (kind === 'dialog' || kind === 'B24Card' || kind === 'B24Table') regions.push({ kind, box })
  }
  return { ...sample, regions }
}

export function measurePreview(choices: Target[]) {
  const frame = document.querySelector<HTMLIFrameElement>('.vue-repl .iframe-container iframe')
  const child = frame?.contentWindow
  if (!child || !frame || !frame.clientWidth || !frame.clientHeight || !choices.length) return
  const { clientWidth: width, clientHeight: height } = frame
  return new Promise<ReturnType<typeof observations>>((resolve) => {
    const { port1, port2 } = new MessageChannel()
    const finish = (data?: unknown) => {
      clearTimeout(timer)
      port1.close()
      try {
        resolve(frame.isConnected && frame.contentWindow === child && width === frame.clientWidth && height === frame.clientHeight
          ? observations(data, choices, width, height)
          : undefined)
      } catch {
        resolve(undefined)
      }
    }
    const timer = setTimeout(finish, 350)
    port1.onmessage = e => finish(e.data)
    port1.onmessageerror = () => finish()
    try {
      child.postMessage('play:measure', '*', [port2])
    } catch {
      finish()
    }
  })
}

export function describeMeasurement(sample: ReturnType<typeof observations>) {
  if (!sample) return 'Размеры элементов получить не удалось. Откройте нужное состояние и проверьте вручную.'
  const issues = sample.rows.filter(row => /overflow|covered/.test(row))
  const note = sample.overflow || issues.length
    ? 'Возможна обрезка или перекрытие.' + (issues.length ? ' ' + issues.join(' · ') : '')
    : 'В видимых проверенных элементах нет горизонтального выхода или перекрытия в проверенной точке кнопки.'
  return `Предпросмотр ${sample.width}×${sample.height}. ${note} Закрытые окна и панели требуют отдельной проверки.`
}

type Bounds = { kind: string, box: number[] }

function validBox(box: unknown): box is number[] {
  return Array.isArray(box) && box.length === 4 && box.every(n => Number.isInteger(n) && n >= 0 && n <= 1000)
    && box[2] > 0 && box[3] > 0 && box[0] + box[2] <= 1001 && box[1] + box[3] <= 1001
}

export function compareReference(reference: unknown, sample: { regions?: Bounds[], width?: number, height?: number } | undefined) {
  if (!reference || typeof reference !== 'object' || !('kind' in reference) || !('box' in reference)
    || typeof reference.kind !== 'string' || !['dialog', 'B24Card', 'B24Table'].includes(reference.kind)
    || !validBox(reference.box)) return ''
  const matches = sample?.regions?.filter(row => row.kind === reference.kind)
  const measured = matches?.length === 1 ? matches[0] : undefined
  if (!measured) return 'Не удалось однозначно сопоставить область с кадром.'
  const percent = (box: number[]) => box.map(n => Math.round(n / 10) + '%').join(' / ')
  const label = reference.kind === 'dialog' ? 'Окно' : reference.kind
  const summary = label + ', доли экрана (слева / сверху / ширина / высота). Оценка по кадру ' + percent(reference.box)
    + '. Предпросмотр ' + percent(measured.box) + '.'
  if (!('width' in reference && 'height' in reference)
    || typeof reference.width !== 'number' || typeof reference.height !== 'number'
    || ![reference.width, reference.height].every(n => Number.isInteger(n) && n > 0 && n <= 1600)) return summary
  const size = reference.width + '×' + reference.height
  if (reference.width !== sample?.width || reference.height !== sample?.height) {
    return summary + ' Размер кадра ' + size + '. Для сравнения в пикселях откройте предпросмотр того же размера. Не подгоняйте адаптивную вёрстку по этим долям.'
  }
  const { width, height, box: original } = reference
  // Compare before rounding. A small shift and a small resize can add up at the far edge.
  const delta = measured.box.map((n, i) => (n - original[i]!) * (i % 2 ? height : width))
  const changes = [...delta, delta[0]! + delta[2]!, delta[1]! + delta[3]!]
  const directions = [['левее', 'правее'], ['выше', 'ниже'], ['уже', 'шире'], ['меньше по высоте', 'больше по высоте'],
    ['правая граница левее', 'правая граница правее'], ['нижняя граница выше', 'нижняя граница ниже']] as const
  const differences = changes.flatMap((n, i) => Math.abs(n) > 2000 ? [directions[i]![Number(n > 0)] + ' на ' + Math.round(Math.abs(n) / 100) / 10 + ' px'] : [])
  return summary + (differences.length
    ? ' Относительно оценки по кадру ' + size + ' область примерно ' + differences.join(', ') + '.'
    : ' Расхождение с оценкой границ по кадру не превышает 2 px. Содержимое не сравнивалось.')
}
