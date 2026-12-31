import './style.css'
import { createApp, nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { addCollection } from '@iconify/vue'
import { icons } from '@bxshefby/icons-json'
import ui from '@bxshefby/b24ui-nuxt/vue-plugin'
import App from './App.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/', component: App }],
})

addCollection(icons)
await router.push(location.pathname + location.search)
await router.isReady()
createApp(App).use(router).use(ui).mount('#app')
await nextTick()
document.documentElement.dataset.vueReady = 'true'
