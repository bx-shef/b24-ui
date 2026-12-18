import './main.css'

import { addIcon } from '@iconify/vue'
import { createApp } from 'vue'
import b24UiPlugin from '@bxshefby/b24ui-nuxt/vue-plugin'
import App from './App.vue'

declare const __REPL_SHARE_ICON__: Parameters<typeof addIcon>[1]

addIcon('bx24:outline-share', __REPL_SHARE_ICON__)

const app = createApp(App)

app.use(b24UiPlugin)
app.mount('#app')
