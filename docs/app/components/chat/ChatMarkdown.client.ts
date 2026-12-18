import { defineMarkdownComponent } from '@comark/vue'
import { defineComarkPlugin } from '@comark/vue/parse'
import shiki from '@comark/vue/plugins/shiki'
import security from '@comark/vue/plugins/security'
import light from 'shiki/dist/themes/github-light-high-contrast.mjs'
import dark from 'shiki/dist/themes/github-dark-high-contrast.mjs'
import css from 'shiki/dist/langs/css.mjs'
import html from 'shiki/dist/langs/html.mjs'
import { isSameOriginPlaygroundLink } from '../../utils/playground'

// Ответ модели — недоверенный текст. Атрибут `style` убираем целиком: через него можно наложить на страницу
// произвольное оформление (перекрыть интерфейс, подгрузить внешний ресурс через `url()`). Так же `srcset`
// (браузер грузит картинку мимо проверки `src`) и `ping` (запрос на чужой адрес при клике).
const stripStyle = defineComarkPlugin(() => ({
  name: 'strip-style',
  post(state) {
    const visit = (node: unknown) => {
      if (!Array.isArray(node)) return
      if (typeof node[0] === 'string' && node[1] && typeof node[1] === 'object') {
        const attrs = node[1] as Record<string, unknown>
        node[1] = Object.fromEntries(Object.entries(attrs).filter(([name, value]) => {
          const key = name.toLowerCase()
          if (['style', 'srcset', 'ping', 'to', ':to', ':href', ':xlink:href', ':xlinkhref'].includes(key)) return false

          // Только проверенный генератор чата может создать ссылку на исполняемый пример.
          return !(['href', 'xlink:href', 'xlinkhref'].includes(key) && typeof value === 'string' && isSameOriginPlaygroundLink(value, location.href))
        }))
      }
      for (const child of node.slice(2)) visit(child)
    }
    for (const node of state.tree.nodes ?? []) visit(node)
  }
}))

export default defineMarkdownComponent({
  name: 'ChatMarkdown',
  plugins: [
    stripStyle(),
    security({
      blockedTags: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'link', 'meta', 'base', 'svg'],
      allowedProtocols: ['http', 'https', 'mailto'],
      // Картинки — только со своего сайта (и относительные): внешняя картинка в ответе — канал утечки
      // (адрес с данными беседы в параметрах) и трекинг посетителя.
      allowedImagePrefixes: [typeof location === 'undefined' ? '/' : `${location.origin}/`],
      allowDataImages: false
    }),
    // Shiki добавляет свои стили только после очистки Markdown ответа.
    shiki({ themes: { light, dark }, registerDefaultThemes: false, languages: [css, html] })
  ],
  class: '*:first:mt-0 *:last:mb-0 dark:[&_.shiki_span]:[color:var(--shiki-dark,inherit)]!'
})
