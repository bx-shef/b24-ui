import { computed, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { useDocumentVisibility } from '@vueuse/core'
import { useSpeechRecognition } from '../../../src/runtime/composables/useSpeechRecognition'

export function useChatDictation(draft: Ref<string>, enabled: Readonly<Ref<boolean>>, maxLength: number) {
  const phase = ref<'idle' | 'waiting' | 'listening' | 'stopping'>('idle')
  const notice = ref('')
  const visibility = useDocumentVisibility()
  const dictating = computed(() => phase.value !== 'idle')
  const { isAvailable, start, stop, abort } = useSpeechRecognition({
    lang: 'ru-RU',
    continuous: false,
    interimResults: false
  }, {
    onStart() {
      if (phase.value === 'waiting') phase.value = 'listening'
    },
    onResult({ text }) {
      if (!enabled.value || !dictating.value || visibility.value !== 'visible' || !text.trim()) return

      const separator = draft.value && !/\s$/.test(draft.value) ? ' ' : ''
      const combined = draft.value + separator + text.trim()
      if (combined.length > maxLength) {
        notice.value = `Фраза не добавлена. Сократите запрос до ${maxLength} знаков.`
        return
      }

      draft.value = combined
    },
    onError(reason) {
      if (!dictating.value) return

      cancel()
      if (reason === 'not-allowed' || reason === 'service-not-allowed') {
        notice.value = 'Разрешите браузеру доступ к микрофону.'
      } else if (reason === 'no-speech') {
        notice.value = 'Речь не слышна. Попробуйте ещё раз.'
      } else {
        notice.value = 'Диктовка недоступна. Введите текст или попробуйте позже.'
      }
    },
    onEnd() {
      phase.value = 'idle'
    }
  })

  function cancel() {
    if (!dictating.value) return
    phase.value = 'idle'
    abort()
  }

  async function toggle() {
    if (phase.value === 'waiting') {
      cancel()
    } else if (phase.value === 'listening') {
      phase.value = 'stopping'
      if (!await stop()) cancel()
    } else if (phase.value === 'idle' && enabled.value && visibility.value === 'visible' && isAvailable.value) {
      notice.value = ''
      phase.value = 'waiting'
      if (!await start()) cancel()
    }
  }

  watch([enabled, visibility], ([available, visibilityState]) => {
    if (!available || visibilityState !== 'visible') cancel()
  }, { flush: 'sync' })

  const message = computed(() => {
    if (phase.value === 'waiting') return 'Жду доступ к микрофону…'
    if (phase.value === 'listening') return 'Говорите. Текст появится после паузы.'
    if (phase.value === 'stopping') return 'Распознаю фразу…'
    return notice.value
  })

  return { isAvailable, dictating, isStopping: computed(() => phase.value === 'stopping'), toggle, message }
}
