import './main.css'

import { addIcon } from '@iconify/vue'
import { createApp } from 'vue'
import b24UiPlugin from '@bxshefby/b24ui-nuxt/vue-plugin'
import { readPlayLink } from './playLink'
import PlayLinkError from './components/PlayLinkError.vue'
import App from './App.vue'
import LivePlay from './components/LivePlay.vue'

declare const __REPL_ICONS__: Record<string, Parameters<typeof addIcon>[1]>

for (const [name, icon] of Object.entries(__REPL_ICONS__)) addIcon(`bx24:${name}`, icon)

async function start(): Promise<ReturnType<typeof createApp>> {
  if (new URLSearchParams(location.search).get('studio') === 'company') return createApp(LivePlay)
  const hash = location.hash
  const initialState = await readPlayLink(hash).catch(() => null)
  if (location.hash !== hash) return start()
  return initialState === null ? createApp(PlayLinkError) : createApp(App, { initialState })
}

void start().then(app => app.use(b24UiPlugin).mount('#app'))
