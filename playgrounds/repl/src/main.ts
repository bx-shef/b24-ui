import './main.css'

import { addIcon } from '@iconify/vue'
import { createApp } from 'vue'
import b24UiPlugin from '@bxshefby/b24ui-nuxt/vue-plugin'
import App from './App.vue'
import LivePlay from './components/LivePlay.vue'

declare const __REPL_ICONS__: Record<string, Parameters<typeof addIcon>[1]>

for (const [name, icon] of Object.entries(__REPL_ICONS__)) addIcon(`bx24:${name}`, icon)

const app = createApp(new URLSearchParams(location.search).get('studio') === 'company' ? LivePlay : App)

app.use(b24UiPlugin)
app.mount('#app')
