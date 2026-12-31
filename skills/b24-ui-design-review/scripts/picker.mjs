import { createHash, createHmac } from 'node:crypto'
import { readFileSync, readdirSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { isAbsolute, join, relative, sep } from 'node:path'

const marker = 'data-b24-pick'
const loopback = ['127.0.0.1', 'localhost', '[::1]', '::1']
const ignored = new Set(['node_modules', 'dist', 'coverage', 'public', 'build'])
const local = root => createRequire(join(root, 'package.json'))
const session = () => /^[a-f0-9]{32}$/.test(process.env.B24_PICK_SESSION || '') && process.env.NODE_ENV !== 'production'
const token = value => createHmac('sha256', process.env.B24_PICK_SESSION).update(value).digest('hex')
const refused = reason => ({ status: 'refused', reason })

function projectFile(root, id) {
  const file = relative(root, id)
  const parts = file.split(sep)
  if (isAbsolute(file) || !file.endsWith('.vue') || parts.some(p => p.startsWith('.') || ignored.has(p))) return
  if (realpathSync(id) !== id) return
  return parts.join('/')
}

// Locations are Vue compiler offsets into the unmodified UTF-16 string, including CRLF.
export function inspect(root, file, source) {
  const { parse } = local(root)('vue/compiler-sfc')
  const { descriptor, errors } = parse(source, { filename: file, sourceMap: false })
  const template = descriptor.template
  if (errors.length || !template?.ast || template.src || template.lang || /data-b24-pick/i.test(source)) return []
  const revision = createHash('sha256').update(source).digest('hex')
  const prefix = token(file)
  const targets = []
  // Restrict slot expansion to library auto-imports in trusted projects.
  const shadowed = [descriptor.script, descriptor.scriptSetup].some(block =>
    block && (block.src || /\bB24(?:Modal|PageCard|Form|Button|App)\b/.test(block.content)))
  const fieldShadowed = shadowed || [descriptor.script, descriptor.scriptSetup].some(block =>
    block && /\bB24(?:Input|FormField)\b/.test(block.content))
  // Only these exact chains have a single, reviewed outlet. Never clear an
  // ancestor refusal when entering a nested component.
  function visit(node, inherited, top, scope) {
    if (node.type !== 1) return
    const directives = node.props.filter(p => p.type === 7)
    let reason = inherited
    if (node.props.some(p => (p.type === 6 && ['as', 'is'].includes(p.name))
      || (p.type === 7 && p.name === 'bind' && ['as', 'is'].includes(p.arg?.content)))) reason ||= 'dynamic'
    if (scope && shadowed) reason ||= 'unsupported'
    if (directives.some(d => d.name === 'for')) reason = 'v-for'
    const slot = directives.find(d => d.name === 'slot')
    const footer = scope === 'modal' && node.tag === 'template' && node.props.length === 1
      && slot?.arg?.isStatic && slot.arg.content === 'footer' && !slot.exp && ['#footer', 'v-slot:footer'].includes(slot.loc.source)
    if ((slot && !footer) || node.tag === 'slot') reason ||= 'slot'
    if (scope === 'modal' && !footer) reason ||= 'slot'
    if (scope === 'footer' && node.tag !== 'B24Button') reason ||= 'slot'
    if (scope === 'form' && !['B24PageCard', 'B24FormField'].includes(node.tag)) reason ||= 'slot'
    if (scope === 'card' && node.tag !== 'B24Button') reason ||= 'slot'
    if (directives.some(d => ['once', 'memo', 'pre'].includes(d.name))) reason = 'unsupported'
    // Two different source ranges, linked by the same real label/control pair.
    // Never infer a placeholder from the current value of an input.
    if (!reason && (!scope || scope === 'form') && !top && !fieldShadowed && node.tag === 'B24FormField' && node.children.length === 1) {
      const input = node.children[0]
      const safe = (el, allowed) => el.props.every(p => p.type === 6
        ? allowed.includes(p.name)
        : (el === input && p.name === 'model' && !p.arg) || (el === node && p.name === 'bind' && p.arg?.isStatic && p.arg.content === 'error'))
      const literal = (el, attr) => el.props.find(p => p.type === 6 && p.name === attr)?.value
      if (input.tag === 'B24Input' && !input.children.length && literal(node, 'label')?.content.trim()
        && safe(node, ['label', 'name', 'required', 'class', 'error', 'description'])
        && safe(input, ['class', 'placeholder', 'autocomplete', 'required'])) {
        for (const [el, attribute] of [[node, 'label'], [input, 'placeholder']]) {
          const value = literal(el, attribute)
          if (!value || !/^(?:"[^"]*"|'[^']*')$/.test(value.loc.source)) continue
          const offset = el.loc.start.offset
          const id = prefix + token(prefix + revision + ':' + offset)
          const result = {
            status: 'selected', file, revision, attribute, scope: 'field',
            ...(scope === 'form' ? { inForm: true } : {}),
            start: value.loc.start.offset, end: value.loc.end.offset,
            line: value.loc.start.line, column: value.loc.start.column
          }
          targets.push({ id, offset, result, label: value.content, tag: el.tag })
        }
      }
    }
    if (node.tag === 'B24Button') {
      const labels = node.props.filter(p => p.type === 6 && p.name === 'label')
      const value = labels[0]?.value
      if (node.children.length) reason = 'slot'
      if (!reason && directives.some(d => !['if', 'else', 'else-if', 'show', 'on'].includes(d.name)
        && !(d.name === 'bind' && d.arg?.isStatic && !['label', 'data-b24-pick'].includes(d.arg.content.toLowerCase())))) reason = 'dynamic'
      if (!reason && (labels.length !== 1 || !value || !/^(?:"[^"]*"|'[^']*')$/.test(value.loc.source))) reason = 'static-label-required'
      const offset = node.loc.start.offset
      const id = prefix + token(prefix + revision + ':' + offset)
      const result = reason
        ? refused(reason)
        : {
            status: 'selected', file, revision, attribute: 'label',
            ...(scope ? { scope } : {}),
            start: value.loc.start.offset, end: value.loc.end.offset,
            line: value.loc.start.line, column: value.loc.start.column
          }
      targets.push({ id, offset, result, label: value?.content, top })
      reason = 'slot'
    }
    let childScope
    if (footer) childScope = 'footer'
    else if (node.tag === 'B24Modal') childScope = 'modal'
    else if (node.tag === 'B24Form') childScope = 'form'
    else if (node.tag === 'B24PageCard' && scope === 'form') childScope = 'card'
    else if (node.tagType === 1 && node.tag !== 'B24App') reason ||= 'slot'
    if (childScope && !footer && directives.some(d => d.name === 'bind' && (!d.arg?.isStatic || ['is', 'as'].includes(d.arg.content)))) reason ||= 'dynamic'
    for (const child of node.children) visit(child, reason, top && node.tag === 'template', childScope)
  }
  for (const node of template.ast.children) visit(node, undefined, true)
  return targets
}

export function nuxtSourcePicker(_options, nuxt) {
  if (!nuxt.options.dev || !session()) return
  let listening = false
  nuxt.hook('listen', (server) => {
    listening = loopback.includes(server.address()?.address)
    if (!listening) throw new Error('Picker requires a local Nuxt listener')
  })
  nuxt.hook('vite:extendConfig', (config) => {
    config.plugins ||= []
    config.plugins.unshift(sourcePicker(nuxt.options.rootDir, () => listening))
  })
}

export function sourcePicker(root = process.cwd(), isLocalListener) {
  root = realpathSync(root)
  return {
    name: 'b24-local-source-picker',
    enforce: 'pre',
    apply: (_config, env) => session() && env.command === 'serve' && env.mode === 'development',
    configResolved(config) {
      if (config.server.middlewareMode && !isLocalListener) throw new Error('Use nuxtSourcePicker for Nuxt middleware')
      if (!loopback.includes(config.server.host ?? 'localhost')) throw new Error('Picker requires a loopback dev server')
    },
    transform(source, id) {
      if (!session() || (isLocalListener && !isLocalListener()) || !isAbsolute(id) || !id.endsWith('.vue')) return
      const file = projectFile(root, id)
      if (!file) return
      const targets = inspect(root, file, source)
      if (!targets.length) return
      let code = source
      for (const { offset, id, top, tag = 'B24Button' } of targets.reverse()) {
        const at = offset + 1 + tag.length
        // A root component may inherit a label via fallthrough, even an identical one.
        const inherited = top ? ` :data-b24-pick-inherited="'label' in $attrs ? 'yes' : undefined"` : ''
        code = code.slice(0, at) + inherited + ' ' + marker + '="' + id + '"' + code.slice(at)
      }
      return { code, map: null }
    }
  }
}

function* files(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || ignored.has(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* files(path)
    else if (entry.isFile() && path.endsWith('.vue')) yield path
  }
}

// Browser values are opaque identifiers only. Never use a path supplied by the page.
export function resolvePick(id, root = process.cwd(), rendered) {
  if (!session()) return refused('inactive')
  if (typeof id !== 'string' || !/^[a-f0-9]{128}$/.test(id)) return refused('invalid')
  root = realpathSync(root)
  const matches = []
  for (const path of files(root)) {
    const file = projectFile(root, path)
    if (file && token(file) === id.slice(0, 64)) matches.push({ file, path })
  }
  if (matches.length !== 1) return refused('unknown-file')
  const [{ file, path }] = matches
  const targets = inspect(root, file, readFileSync(path, 'utf8')).filter(t => t.id === id)
  if (targets.length !== 1) return refused('stale')
  const [target] = targets
  if (target.result.status === 'selected' && rendered !== undefined && rendered !== target.label) return refused('overridden-label')
  return target.result
}

const events = ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'contextmenu', 'auxclick']

// Guard a dedicated picker window before even the first application script runs.
export async function guardNavigation(page) {
  await page.addInitScript((events) => {
    const guard = new AbortController()
    function block(e) {
      e.stopImmediatePropagation()
      if (e.cancelable) e.preventDefault()
    }
    for (const type of events) window.addEventListener(type, block, { capture: true, passive: false, signal: guard.signal })
    window.addEventListener('b24-pick-ready', () => guard.abort(), { once: true })
  }, events)
}

// Recheck the actual outlet in the same browser page at selection and commit.
export function matchesOutlet(page, id, scope) {
  if (!scope) return true
  return page.locator('[data-b24-pick="' + id + '"]').evaluateAll(([el, other], scope) => {
    if (!el || other || el.querySelectorAll('[data-slot="labelInner"]').length !== 1) return false
    if (scope === 'footer') return !!el.closest('[data-slot="footer"]')?.closest('[role="dialog"],[role="alertdialog"],dialog')
    if (scope === 'card') return !!el.closest('[data-slot="container"]')?.closest('form')
    return false
  }, scope)
}

const live = new WeakMap()

// Serialized coordinates are evidence only, never authority for an edit.
export function takeSelection(selection) {
  const context = live.get(selection)
  live.delete(selection)
  return context
}

// Check the relationship again before commit, including errors added since selection.
export function fieldText(page, id, attribute, inForm) {
  return page.locator('[data-b24-pick="' + id + '"]').evaluateAll((nodes, [attr, requireForm]) => {
    if (nodes.length !== 1) return null
    const el = nodes[0]
    const field = attr === 'label' ? el : el.parentElement?.closest('[data-b24-pick]')
    const inputs = field?.querySelectorAll('input')
    const labels = field?.querySelectorAll('label')
    if (inputs?.length !== 1 || labels.length !== 1) return null
    if (requireForm && !field.closest('form')) return null
    const [input] = inputs
    const [label] = labels
    const unique = element => element.id && document.querySelectorAll('#' + CSS.escape(element.id)).length === 1
    if (!unique(input) || label.control !== input || input.labels.length !== 1 || !label.textContent.trim()
      || input.hasAttribute('aria-label') || input.hasAttribute('aria-labelledby')
      || input.closest('[hidden],[inert],[aria-hidden="true"]') || !input.getClientRects().length || !label.getClientRects().length) return null
    const errors = field.querySelectorAll('[data-slot="error"]')
    if (errors.length > 1 || (input.getAttribute('aria-invalid') === 'true') !== !!errors.length) return null
    if (errors.length && (!unique(errors[0]) || !input.getAttribute('aria-describedby')?.split(/\s+/).includes(errors[0].id))) return null
    if (attr === 'placeholder') return el === input ? input.getAttribute('placeholder') : null
    return field === el ? label.textContent : null
  }, [attribute, inForm])
}

export function pickButton(page, options) {
  return pick(page, options, 'button')
}

export function pickField(page, attribute, options) {
  if (!['label', 'placeholder'].includes(attribute)) return refused('unsupported')
  return pick(page, options, attribute)
}

async function pick(page, { root = process.cwd(), timeout = 60000 } = {}, kind) {
  if (!session()) return refused('inactive')
  const url = new URL(page.url())
  if (!loopback.includes(url.hostname) || url.protocol !== 'http:') return refused('not-local')
  const pick = await page.evaluate(({ marker, timeout, events, kind }) => new Promise((resolve) => {
    const overlay = document.createElement('div')
    overlay.style.cssText = 'position:fixed;inset:0;cursor:crosshair;z-index:2147483647;background:transparent'
    overlay.setAttribute('role', 'status')
    const hint = document.createElement('span')
    hint.textContent = (kind === 'button' ? 'Выберите кнопку' : kind === 'label' ? 'Выберите подпись поля' : 'Выберите поле') + ' · Esc — отмена'
    hint.style.cssText = 'position:fixed;bottom:8px;left:8px;padding:6px;background:#111;color:white;font:14px sans-serif'
    const ring = document.createElement('span')
    ring.style.cssText = 'position:fixed;pointer-events:none;outline:3px solid #006ce0;outline-offset:3px;border-radius:8px'
    ring.hidden = true
    overlay.append(hint, ring)
    document.body.append(overlay)
    const controller = new AbortController()
    const actionAt = (event) => {
      const target = document.elementsFromPoint(event.clientX, event.clientY).find(node => !overlay.contains(node))
      if (kind === 'placeholder') return target?.closest('input')
      if (kind === 'label') return target?.closest('label')?.closest('[' + marker + ']')
      return target?.closest('button,a,[role="button"]')
    }
    overlay.addEventListener('pointermove', (event) => {
      const button = actionAt(event)
      ring.hidden = !button?.hasAttribute(marker)
      if (ring.hidden) return
      const { x, y, width, height } = button.getBoundingClientRect()
      Object.assign(ring.style, { left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px' })
    }, { signal: controller.signal })
    window.addEventListener('scroll', () => {
      ring.hidden = true
    }, { capture: true, signal: controller.signal })
    const timer = setTimeout(() => finish({ reason: 'timeout' }), timeout)
    function finish(result) {
      clearTimeout(timer)
      controller.abort()
      overlay.remove()
      resolve(result)
    }
    function intercept(event) {
      event.stopImmediatePropagation()
      if (event.type.startsWith('touch')) return
      if (event.cancelable) event.preventDefault()
      if (event.type === 'keydown' && event.key === 'Escape') return finish({ reason: 'cancelled' })
      if (event.type !== 'click') return
      const el = actionAt(event)
      if (el?.hasAttribute(marker + '-inherited')) return finish({ reason: 'overridden-label' })
      const id = el?.getAttribute(marker)
      if (!id) return finish({ reason: 'unmarked' })
      const instances = [...document.querySelectorAll('[' + marker + ']')].filter(node => node.getAttribute(marker) === id)
      const label = el.querySelector('[data-slot="labelInner"]')?.textContent ?? null
      finish({ id, label, unique: instances.length === 1 })
    }
    for (const type of events) {
      window.addEventListener(type, intercept, { capture: true, signal: controller.signal })
    }
    window.dispatchEvent(new Event('b24-pick-ready'))
  }), { marker, timeout, events, kind })
  if (!pick.id) return refused(pick.reason)
  if (kind !== 'button' && !pick.unique) return refused('multiple-instances')
  if (typeof pick.id !== 'string' || !/^[a-f0-9]{128}$/.test(pick.id)) return refused('invalid')
  const result = resolvePick(pick.id, root, kind === 'button' ? pick.label ?? null : undefined)
  if (result.status !== 'selected') return result
  if (!pick.unique) return refused('multiple-instances')
  if (kind === 'button' && result.scope === 'field') return refused('wrong-target')
  if (kind !== 'button' && (result.scope !== 'field' || result.attribute !== kind)) return refused('wrong-target')
  const label = kind === 'button' ? pick.label : await fieldText(page, pick.id, kind, result.inForm)
  if (kind !== 'button' && (label === null || resolvePick(pick.id, root, label).status !== 'selected')) return refused('field-mismatch')
  if (kind === 'button' && !await matchesOutlet(page, pick.id, result.scope)) return refused('outlet')
  live.set(result, { root: realpathSync(root), page, id: pick.id, label })
  return Object.freeze(result)
}

// Optional interactive client. The Vite plugin never imports Playwright.
export async function choose(url, handle) {
  if (!session() || url.protocol !== 'http:' || !loopback.includes(url.hostname) || url.username || url.password) {
    throw new Error('Set B24_PICK_SESSION and pass a local HTTP URL without credentials')
  }
  const { chromium } = local(process.cwd())('playwright-core')
  const browser = await chromium.launch({ headless: false, executablePath: process.env.CHROME_PATH })
  try {
    const page = await browser.newPage({ serviceWorkers: 'block' })
    await guardNavigation(page)
    await page.route('**/*', (route) => {
      const req = route.request()
      return new URL(req.url()).origin === url.origin && ['GET', 'HEAD'].includes(req.method())
        ? route.continue()
        : route.abort()
    })
    await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    await page.locator('[' + marker + ']').first().waitFor({ state: 'attached', timeout: 60000 })
    await page.evaluate(() => document.fonts.ready.then(() => true))
    if (new URL(page.url()).origin !== url.origin) throw new Error('Unexpected origin')
    return await handle(await pickButton(page))
  } finally {
    await browser.close()
  }
}

if (import.meta.main) {
  const result = await choose(new URL(process.argv[2]), selection => selection)
  console.log(JSON.stringify(result))
  if (result.status !== 'selected') process.exitCode = 1
}
