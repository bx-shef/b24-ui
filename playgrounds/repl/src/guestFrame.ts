import { validScene } from './guestSchema'
import type { Scene, View } from './guestProgram'

declare const __GUEST_ASSETS__: string[]

// This function is serialized. Its only input is data from our compiler.
function draw(scene: Scene, runtime: typeof import('vue'), ui: import('vue').Plugin) {
  const { createApp, h, reactive } = runtime
  const values = reactive(scene.values)
  const app = createApp({ render: () => h(app.component('B24App')!, null, { default: () => scene.nodes.map(render) }) })
  function render(node: View): import('vue').VNodeChild {
    if (node.index !== undefined) return String(values[node.index])
    if (node.visible !== undefined && !values[node.visible]) return null
    if (!node.tag) return node.text
    const props = { ...node.attrs }
    const change = node.action
    const click = () => {
      if (!change) return
      values[change.index] = 'set' in change ? change.set : Number(values[change.index]) + change.delta
    }
    const children = () => node.children!.map(render)
    if (node.tag === 'B24Button' || node.tag === 'B24Badge') {
      const attributes = change ? { ...props, onClick: click } : props
      return h(app.component(node.tag)!, attributes, node.children?.length ? { default: children } : {})
    }
    return h(node.tag, props, children())
  }
  let failed = false
  app.config.errorHandler = () => {
    failed = true
  }
  app.use(ui)
  app.mount('#app')
  return () => !failed && !!document.querySelector('#app')?.firstElementChild
}

export function mountGuest(host: HTMLElement, files: Record<string, string>, report: (message: string) => void) {
  const worker = new Worker(new URL('./guest.worker.ts', import.meta.url), { type: 'module' })
  const frame = document.createElement('iframe')
  frame.setAttribute('sandbox', 'allow-scripts')
  frame.referrerPolicy = 'no-referrer'
  frame.title = 'Изолированный просмотр проекта'
  frame.className = 'w-full h-80 bg-white rounded-lg'
  const { port1, port2 } = new MessageChannel()
  const timer = setTimeout(() => fail('Время просмотра истекло. Попробуйте упростить пример.'), 12000)
  let closed = false
  function close() {
    closed = true
    clearTimeout(timer)
    worker.terminate()
    port1.close()
    port2.close()
    frame.remove()
  }
  function fail(message: string) {
    if (closed) return
    close()
    report(message)
  }
  worker.onerror = worker.onmessageerror = () => fail('Ошибка разбора проекта.')
  worker.onmessage = ({ data }: MessageEvent<Scene | null>) => {
    worker.terminate()
    if (closed) return
    if (!data) return fail('Этот проект можно только прочитать. Для запуска нужны простая разметка, B24Button или B24Badge и локальные данные.')
    const nonce = crypto.randomUUID().replaceAll('-', '')
    const base = new URL('./', location.href).href
    const imports = { vue: base + 'bitrix24-b24ui.vue.js', ui: base + 'bitrix24-b24ui.js' }
    const scripts = [imports.vue, ...__GUEST_ASSETS__.map(file => base + file)].join(' ')
    // No source text from the project is interpolated in the document.
    frame.srcdoc = '<!doctype html><meta name="referrer" content="no-referrer">'
      + '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; base-uri \'none\'; form-action \'none\'; script-src \'nonce-' + nonce + '\' ' + scripts + '; style-src \'unsafe-inline\' ' + base + 'bitrix24-b24ui.css">'
      + '<link crossorigin="anonymous" rel="stylesheet" href="' + base + 'bitrix24-b24ui.css"><div id="app" style="padding:16px"></div>'
      + '<script nonce="' + nonce + '" type="importmap">' + JSON.stringify({ imports }) + '</script>'
      + '<script nonce="' + nonce + '" type="module">window.process={env:{NODE_ENV:"production"}};'
      + 'for(const k of ["localStorage","sessionStorage"])Object.defineProperty(window,k,{value:{getItem(){return null},setItem(){},removeItem(){}}});'
      + 'async function start(e){if(e.source!==parent||e.ports.length!==1||e.data!=="start")return;removeEventListener("message",start);'
      + 'const p=e.ports[0];p.onmessage=async({data})=>{p.onmessage=null;try{if(!(' + validScene.toString() + ')(data))return p.postMessage(0);const [v,u]=await Promise.all([import("vue"),import("ui")]);'
      + 'const ok=(' + draw.toString() + ')(data,v,u.default);await v.nextTick();p.postMessage(ok()?1:0)}catch{p.postMessage(0)}}}addEventListener("message",start)</script>'
    port1.onmessage = (event) => {
      if (closed) return
      if (event.data !== 1) return fail('Не удалось показать проект.')
      clearTimeout(timer)
      port1.close()
      report('Проект запущен в изолированном просмотре.')
    }
    frame.onload = () => {
      if (closed) return
      frame.onload = null
      frame.contentWindow?.postMessage('start', '*', [port2])
      port1.postMessage(data)
    }
    host.replaceChildren(frame)
  }
  worker.postMessage({ ...files })
  return close
}
