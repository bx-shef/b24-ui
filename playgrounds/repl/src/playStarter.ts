// Stringified into the opaque preview. Never send input values to the editor.
export function installStarter() {
  let touched = false
  for (const type of ['pointerdown', 'click', 'keydown', 'beforeinput', 'input', 'change', 'submit']) {
    window.addEventListener(type, () => {
      touched = true
    }, true)
  }
  window.addEventListener('message', (event) => {
    if (event.source !== parent || event.data !== 'play:starter' || !event.ports[0]) return
    const form = document.querySelector('form')
    const inputs = form?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]):not([type=checkbox]), textarea')
    const ready = !touched && !!form && !form.inert && !!inputs?.length && Array.from(inputs).every(field => !field.value)
    const port = event.ports[0]
    port.postMessage(ready)
    if (!ready) return port.close()
    // A committed replacement owns the preview. Never unlock an obsolete form
    // while its successor is still compiling. A cancelled probe releases it.
    form.inert = true
    let committed = false
    port.onmessage = (reply) => {
      committed = reply.data === 'commit'
      if (!committed) form.inert = false
      port.close()
    }
    setTimeout(() => {
      port.close()
      if (!committed) form.inert = false
      else if (form.isConnected) {
        const note = document.createElement('p')
        note.setAttribute('role', 'status')
        note.textContent = 'Предпросмотр обновляется. Если пример не появился, проверьте ошибки редактора.'
        form.before(note)
      }
    }, 5000)
  })
}

export async function untouchedStarter(committed: () => boolean) {
  const frame = document.querySelector<HTMLIFrameElement>('.vue-repl .iframe-container iframe')
  const child = frame?.contentWindow
  if (!frame || !child || frame.inert || document.activeElement === frame) return false
  const { port1, port2 } = new MessageChannel()
  // Prevent a new pointer or keyboard interaction between the reply and commit.
  frame.inert = true
  try {
    return await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), 350)
      port1.onmessage = (event) => {
        clearTimeout(timer)
        resolve(event.data === true && frame.isConnected && frame.contentWindow === child && document.activeElement !== frame)
      }
      child.postMessage('play:starter', '*', [port2])
    })
  } catch {
    return false
  } finally {
    frame.inert = false
    // Apply and the Vue acknowledgement finish in the same microtask checkpoint.
    // An unrelated edit or a failed apply must release the old form.
    setTimeout(() => {
      port1.postMessage(committed() ? 'commit' : 'cancel')
      port1.close()
    }, 0)
  }
}
