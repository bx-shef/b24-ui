import { computed, onMounted, ref, watch } from 'vue'

/** Unix timestamps in milliseconds, persisted durations in seconds. */
export interface TurnTiming {
  startedAt?: number
  duration?: number
}

/** Show elapsed time while active and release the interval when a duration arrives or the component unmounts. */
export function useTurnClock(timing: () => TurnTiming | undefined, active: () => boolean) {
  const now = ref<number>()
  onMounted(() => {
    watch(() => active() && timing()?.duration == null ? timing()?.startedAt : undefined, (start, _, cleanup) => {
      now.value = undefined
      if (start == null || !Number.isFinite(start)) return
      now.value = Date.now()
      const timer = setInterval(() => {
        now.value = Date.now()
      }, 1000)
      cleanup(() => clearInterval(timer))
    }, { immediate: true })
  })

  return computed(() => {
    const { duration, startedAt } = timing() ?? {}
    const value = duration ?? (startedAt != null && now.value != null ? (now.value - startedAt) / 1000 : undefined)
    if (value == null || !Number.isFinite(value) || value < 0) return ''
    return [Math.floor(value / 60), Math.floor(value % 60)].map(n => String(n).padStart(2, '0')).join(':')
  })
}
