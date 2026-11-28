<script setup lang="ts">
import { buildFormSrcdoc, formGate, isFormSubmitMessage, FORM_SUBMIT_GOAL, type FormGate } from '~~/shared/devRequestForm'

/**
 * Форма Битрикс24 «Запрос на разработку» в iframe `srcdoc`. Загрузчик формы пишет метки посетителя,
 * поэтому до согласия на cookie аналитики (баннер сайта, `window.BxConsent`) форма не грузится:
 * вместо неё пояснение и кнопка окна согласия; после согласия форма появляется сама.
 */
const config = useRuntimeConfig()
const colorMode = useColorMode()
const { track } = useAnalytics()

const gate = ref<FormGate>('unavailable')
const ready = ref(false)
const srcdoc = computed(() => {
  if (!ready.value) {
    return ''
  }
  const { b24FormScriptUrl, b24FormId, b24FormSecret } = config.public

  return buildFormSrcdoc(
    { scriptUrl: b24FormScriptUrl, id: b24FormId, secret: b24FormSecret },
    colorMode.value === 'dark' ? 'dark' : 'light'
  ) ?? ''
})
const failed = computed(() => ready.value && !srcdoc.value)
const frame = useTemplateRef<HTMLIFrameElement>('frame')

function load() {
  gate.value = 'load'
  ready.value = true
}

function onMessage(event: MessageEvent) {
  if (isFormSubmitMessage(event, frame.value?.contentWindow)) {
    track(FORM_SUBMIT_GOAL)
  }
}

function openConsent() {
  window.BxConsent?.open()
}

onMounted(() => {
  window.addEventListener('message', onMessage)
  let framed = false
  try {
    framed = window.self !== window.top
  } catch {
    framed = true
  }
  gate.value = formGate(window.BxConsent, framed)
  if (gate.value === 'load') {
    load()
  } else {
    window.BxConsent?.onAnalytics(load)
  }
})

onBeforeUnmount(() => window.removeEventListener('message', onMessage))
</script>

<template>
  <B24Card variant="outline" :b24ui="{ body: 'p-0 sm:p-0' }">
    <iframe
      v-if="srcdoc"
      ref="frame"
      :srcdoc="srcdoc"
      class="w-full min-h-[800px] sm:min-h-[640px] border-0"
      title="Форма «Запрос на разработку»"
      data-dev-request-frame
    />

    <p v-else-if="failed" class="p-6 text-sm/6 text-center text-label" data-dev-request-failed>
      Форма не настроена.
    </p>

    <div v-else class="min-h-[240px] flex flex-col items-center justify-center gap-3 px-6 py-8 text-center" data-dev-request-consent>
      <p class="text-sm/6 max-w-[460px] text-label text-pretty [overflow-wrap:anywhere]">
        Форме Битрикс24 нужны cookie аналитики. Пока вы их не приняли, форма не загружается.
        <template v-if="gate === 'ask'">
          Примите cookie в окне согласия, и форма появится.
        </template>
        <template v-else>
          Включите cookie аналитики в баннере согласия сайта, и форма появится.
        </template>
      </p>
      <B24Button v-if="gate === 'ask'" size="sm" label="Открыть окно согласия" @click="openConsent" />
    </div>
  </B24Card>
</template>
