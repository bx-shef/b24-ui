import './main.css'

import { addIcon } from '@iconify/vue'
import { createApp } from 'vue'
import b24UiPlugin from '@bxshefby/b24ui-nuxt/vue-plugin'
import { readPlayLink } from './playLink'
import PlayLinkError from './components/PlayLinkError.vue'
import App from './App.vue'
import ProjectEntry from './components/ProjectEntry.vue'
import { gitProject } from './gitProject'

declare const __REPL_ICONS__: Record<string, Parameters<typeof addIcon>[1]>

for (const [name, icon] of Object.entries(__REPL_ICONS__)) addIcon(`bx24:${name}`, icon)

async function start(): Promise<ReturnType<typeof createApp>> {
  if (new URLSearchParams(location.search).get('studio') === 'company') {
    const url = new URL(location.href)
    try {
      const { companyLink } = await import('./companyLink')
      if (location.href !== url.href) return start()
      url.hash = companyLink(url.hash)
      url.searchParams.delete('studio')
      history.replaceState({}, '', url)
    } catch {
      return createApp(PlayLinkError)
    }
  }
  const hash = location.hash
  if (hash.startsWith('#github/')) {
    try {
      return createApp(ProjectEntry, { github: gitProject(hash).file })
    } catch {
      return createApp(PlayLinkError)
    }
  }
  const initialState = await readPlayLink(hash).catch(() => null)
  if (location.hash !== hash) return start()
  return initialState === null ? createApp(PlayLinkError) : createApp(App, { initialState })
}

void start().then((app) => {
  app.use(b24UiPlugin).mount('#app')
  // Internal saves use replaceState. A new fragment from the address bar
  // must pass through the same validation as the first load.
  window.addEventListener('hashchange', (event) => {
    if (event.newURL !== location.href) return
    if (window.confirm('Открыть другую ссылку Play? Несохранённые правки в этой вкладке будут потеряны.')) location.reload()
    else history.replaceState(history.state, '', event.oldURL)
  })
})
