/**
 * ⌘I / Ctrl+I: открыть или закрыть чат «Спросить AI». Живёт вне Chat.vue: панель появляется только после первого
 * открытия, и привязка внутри неё не существовала бы на свежей загрузке. Подключается в app.vue и error.vue.
 */
export function useChatShortcut() {
  const { enabled: chatEnabled, open: chatOpen } = useChat()
  const { open: searchOpen } = useContentSearch()

  defineShortcuts({
    meta_i: {
      handler: () => {
        if (!chatEnabled.value) return

        if (searchOpen.value) {
          searchOpen.value = false
          chatOpen.value = true
        } else {
          chatOpen.value = !chatOpen.value
        }
      },
      usingInput: true
    }
  })
}
