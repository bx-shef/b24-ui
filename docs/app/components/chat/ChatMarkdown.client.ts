import { defineMarkdownComponent } from '@comark/vue'
import { defineComarkPlugin } from '@comark/vue/parse'
import shiki from '@comark/vue/plugins/shiki'
import security from '@comark/vue/plugins/security'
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
        delete attrs.style
        delete attrs.srcset
        delete attrs.ping
        // Только проверенный генератор чата может создать ссылку на исполняемый пример.
        for (const [name, value] of Object.entries(attrs)) {
          const key = name.toLowerCase()
          if (['to', ':to', ':href', ':xlink:href', ':xlinkhref'].includes(key) || (['href', 'xlink:href', 'xlinkhref'].includes(key) && typeof value === 'string' && isSameOriginPlaygroundLink(value, location.href))) {
            delete attrs[name]
          }
        }
      }
      for (const child of node.slice(2)) visit(child)
    }
    for (const node of state.tree.nodes ?? []) visit(node)
  }
}))

export default defineMarkdownComponent({
  name: 'ChatMarkdown',
  plugins: [
    shiki(),
    stripStyle(),
    security({
      blockedTags: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'link', 'meta', 'base', 'svg'],
      allowedProtocols: ['http', 'https', 'mailto'],
      // Картинки — только со своего сайта (и относительные): внешняя картинка в ответе — канал утечки
      // (адрес с данными беседы в параметрах) и трекинг посетителя.
      allowedImagePrefixes: [typeof location === 'undefined' ? '/' : `${location.origin}/`],
      allowDataImages: false
    })
  ],
  class: '*:first:mt-0 *:last:mb-0'
})
