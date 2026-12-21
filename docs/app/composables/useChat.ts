import { createSharedComposable, useLocalStorage } from '@vueuse/core'
import type { ChatPromptQueueItem } from '@bxshefby/b24ui-nuxt'
import type { DocsChatMessage } from '~~/server/api/ai.post'
import { ASK_PARAM, normalizeAsk } from '~~/shared/chatAsk'

/**
 * Состояние чата «Спросить AI»: панель, беседа и очередь вопросов из поиска и кнопки «Объяснить с AI».
 * Беседа хранится только в браузере (localStorage). Панель монтируется при первом открытии (см. `app.vue`).
 */
export const useChat = createSharedComposable(() => {
  const config = useRuntimeConfig()

  // Включён ли чат. Сначала берём флаг сборки/сервера, в браузере уточняем у сервера: ключ задаётся при запуске
  // контейнера, а страницы документации предрендерены без него.
  const enabled = useState('ai-chat-enabled', () => Boolean(config.public.aiChat))

  const storageOpen = useLocalStorage('chat-open', false)
  const messages = useLocalStorage<DocsChatMessage[]>('chat-messages', [])

  const open = ref(false)

  // Текст для поля ввода из ссылки `?ask=` (#139): подставляется, но не отправляется
  const draft = useState<{ text: string, append?: boolean } | null>('chat-draft', () => null)

  // Страница, с которой задан вопрос: сервер превращает её в маркер контекста
  const route = useRoute()
  const router = useRouter()
  const currentPage = computed(() => route.path)

  onNuxtReady(async () => {
    try {
      const status = await $fetch<{ enabled: boolean }>(`${config.public.baseUrl}/api/ai/status`)
      enabled.value = Boolean(status?.enabled)
    } catch {
      // Сервера нет (статическая публикация) или он не ответил: чат скрыт
      enabled.value = false
    }

    const asked = normalizeAsk(route.query[ASK_PARAM])
    if (ASK_PARAM in route.query) {
      // параметр убираем из адреса, чтобы обновление страницы не подставляло вопрос снова
      const { [ASK_PARAM]: _ask, ...query } = route.query
      router.replace({ query, hash: route.hash })
    }

    nextTick(() => {
      if (asked && enabled.value) {
        draft.value = { text: asked }
        open.value = true
        return
      }
      open.value = enabled.value && storageOpen.value
    })
  })

  watch(open, (value) => {
    storageOpen.value = value
  })

  // Очередь принадлежит вкладке и доступна даже до первого открытия панели.
  const queue = ref<ChatPromptQueueItem[]>([])

  function ask(text: string) {
    if (!enabled.value) {
      return
    }

    queue.value.push({ text, currentPage: currentPage.value })
    open.value = true
  }

  return {
    enabled,
    open,
    messages,
    queue,
    currentPage,
    draft,
    ask
  }
})
