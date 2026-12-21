<script setup lang="ts">
import { ref } from 'vue'
import { DEV_REQUEST_URL } from '../../../../docs/shared/devRequest'
import { buildFormSrcdoc, formGate, type ConsentApi } from '../../../../docs/shared/devRequestForm'

defineProps<{ compact?: boolean, iconOnly?: boolean }>()
const open = ref(false)
const loading = ref(false)
const srcdoc = ref('')
const failed = ref(false)

type Banner = ConsentApi & { open: () => void, onAnalytics: (load: () => void) => void }
const banner = () => (window as Window & { BxConsent?: Banner }).BxConsent

async function showForm() {
  if (loading.value) return
  srcdoc.value = ''
  loading.value = true
  failed.value = false
  try {
    if (window.self !== window.top) throw new Error('Embedded Play')
    if (!banner()) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script')
        script.src = '../cookie-consent.js'
        script.onload = () => resolve()
        script.onerror = reject
        document.head.appendChild(script)
      })
      banner()?.onAnalytics(() => {
        if (!loading.value) showForm()
      })
    }
    const consent = banner()
    if (!consent) throw new Error('Consent unavailable')
    if (formGate(consent, false) !== 'load') {
      consent.open()
      return
    }
    const response = await fetch('../api/play/form')
    if (!response.ok) throw new Error('Form unavailable')
    const theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light'
    const html = buildFormSrcdoc(await response.json(), theme, { isolated: true })
    if (!html) throw new Error('Invalid form')
    if (!consent.granted()) return
    srcdoc.value = html
    open.value = true
  } catch {
    failed.value = true
    open.value = true
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <B24Button
    class="ms-auto max-sm:min-h-11"
    aria-label="Запрос на разработку"
    title="Запрос на разработку"
    :label="iconOnly ? undefined : compact ? 'Разработка' : 'Запрос на разработку'"
    icon="i-bx24-outline-complete-task-list"
    size="md"
    :loading="loading"
    @click="showForm"
  />
  <B24Modal v-model:open="open" title="Запрос на разработку" description="Не указывайте личные данные, пароли и ключи доступа.">
    <template #body>
      <p v-if="failed">
        Не удалось загрузить форму в песочнице. Откройте её на сайте.
      </p>
      <iframe
        v-else
        title="Форма «Запрос на разработку»"
        sandbox="allow-scripts allow-forms"
        referrerpolicy="no-referrer"
        :srcdoc="srcdoc"
        class="w-full h-[60dvh] border-0"
      />
    </template>
    <template #footer>
      <B24Button label="Открыть форму отдельно" :to="'..' + DEV_REQUEST_URL" target="_blank" rel="noopener noreferrer" />
    </template>
  </B24Modal>
</template>
