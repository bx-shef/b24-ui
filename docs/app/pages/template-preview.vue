<script setup lang="ts">
import { previewServices } from '#shared/templatePreview'

definePageMeta({
  path: '/templates/preview/:id/',
  key: route => 'id' in route.params ? String(route.params.id) : route.path
})

const route = useRoute()
const id = String(route.params.id)
const endpoint = `/api/template-preview/${encodeURIComponent(id)}` as const
const { data, error } = await useFetch(endpoint)
if (error.value) {
  throw createError({ statusCode: error.value.statusCode ?? 500, fatal: true })
}

const preview = computed(() => data.value?.preview)
const base = useRuntimeConfig().app.baseURL.replace(/\/$/, '')
const pin = ref<number[]>([])
const pending = ref(false)
const ready = ref(false)
const loginMessage = ref('')
const copyMessage = ref('')
const promptField = ref<HTMLTextAreaElement>()
const heading = ref<HTMLHeadingElement>()

useSeoMeta({ title: 'Предпросмотр шаблона', robots: 'noindex, nofollow' })
onMounted(() => {
  ready.value = true
})

async function unlock() {
  if (pending.value || pin.value.length !== 4) return
  pending.value = true
  loginMessage.value = ''
  try {
    data.value = await $fetch('/api/template-preview/unlock', { method: 'POST', body: { pin: pin.value.join(''), id } })
    pin.value = []
    await nextTick()
    heading.value?.focus()
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    loginMessage.value = status === 422
      ? 'Неверный PIN-код. Попробуйте ещё раз.'
      : status === 429
        ? 'Слишком много попыток. Попробуйте позже.'
        : status === 401
          ? 'Доступ к предпросмотру истёк. Откройте страницу заново.'
          : 'Не удалось войти. Попробуйте ещё раз.'
  } finally {
    pending.value = false
  }
}

async function copyPrompt() {
  if (!preview.value) return
  copyMessage.value = ''
  try {
    await navigator.clipboard.writeText(preview.value.prompt)
    copyMessage.value = 'Промпт скопирован.'
  } catch {
    promptField.value?.focus()
    promptField.value?.select()
    copyMessage.value = 'Текст выделен. Скопируйте его вручную.'
  }
}
</script>

<template>
  <main>
    <B24Container v-if="!preview" class="max-w-md py-14 sm:py-24">
      <B24Card>
        <h1 class="text-2xl font-bold text-label">
          Предпросмотр шаблона
        </h1>
        <form method="post" class="mt-5 space-y-4" @submit.prevent="unlock">
          <B24FormField label="PIN-код" name="pin" :error="loginMessage || undefined">
            <B24PinInput
              v-model="pin"
              type="number"
              :length="4"
              mask
              required
              :disabled="!ready || pending"
              :b24ui="{ base: 'min-h-11 min-w-11' }"
            />
          </B24FormField>
          <B24Button
            type="submit"
            color="air-primary"
            label="Войти"
            :disabled="!ready"
            :loading="pending"
            class="min-h-11 w-full justify-center"
          />
          <span class="sr-only" role="status">{{ loginMessage }}</span>
        </form>
      </B24Card>
    </B24Container>

    <B24Container v-else class="max-w-6xl space-y-8 py-8 sm:space-y-12 sm:py-14">
      <h1 ref="heading" tabindex="-1" class="text-4xl font-bold text-label">
        {{ id === 'landing' ? 'Каталог примеров' : preview.title }}
      </h1>

      <section aria-labelledby="template-title" class="grid gap-7 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center">
        <div class="space-y-4">
          <h2 id="template-title" class="text-5xl font-bold tracking-tight text-label sm:text-6xl">
            {{ preview.title }}
          </h2>
          <p class="max-w-lg text-lg leading-relaxed text-description">
            {{ preview.description }}
          </p>
          <div class="flex flex-wrap gap-2">
            <B24Button
              v-if="preview.demo"
              :to="preview.demo"
              external
              color="air-primary"
              label="Открыть демо"
              class="min-h-11"
            />
            <B24Button
              v-if="preview.source"
              :to="preview.source"
              external
              color="air-secondary-accent"
              label="Исходный код"
              class="min-h-11"
            />
          </div>
        </div>
        <div v-if="preview.screenshots" class="grid grid-cols-[minmax(0,1fr)_minmax(0,0.35fr)] items-end gap-3 sm:gap-5">
          <figure>
            <img :src="base + preview.screenshots.desktop" width="1440" height="900" :alt="`Главная ${preview.title} на компьютере`" class="w-full rounded-xl border border-(--ui-color-divider-default)">
            <figcaption class="mt-2 text-sm text-description">
              Компьютер
            </figcaption>
          </figure>
          <figure>
            <img :src="base + preview.screenshots.mobile" width="390" height="844" :alt="`Главная ${preview.title} на телефоне`" class="w-full rounded-xl border border-(--ui-color-divider-default)">
            <figcaption class="mt-2 text-sm text-description">
              Телефон
            </figcaption>
          </figure>
        </div>
      </section>

      <B24Card v-if="preview.scenario.href">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-1">
            <h2 class="text-xl font-semibold text-label">
              Демо заявки
            </h2>
            <p class="text-description">
              {{ preview.scenario.description }}
            </p>
          </div>
          <B24Button :to="preview.scenario.href" external color="air-secondary-accent" :label="preview.scenario.label" class="min-h-11" />
        </div>
      </B24Card>

      <section v-if="preview.examples.length" aria-labelledby="examples-heading" class="space-y-4">
        <h2 id="examples-heading" class="text-2xl font-bold text-label sm:text-3xl">
          Примеры в шаблоне
        </h2>
        <div class="grid gap-3 sm:grid-cols-2">
          <B24Card v-for="example in preview.examples" :key="example.href">
            <h3 class="text-xl font-semibold text-label">
              {{ example.title }}
            </h3>
            <p class="mt-1 text-description">
              {{ example.description }}
            </p>
            <div class="mt-4 flex flex-wrap gap-2">
              <B24Button :to="example.href" external color="air-primary" label="Открыть пример" class="min-h-11" />
              <B24Button :to="example.source" external color="air-secondary-accent" label="Код страницы" class="min-h-11" />
            </div>
          </B24Card>
        </div>
      </section>

      <section aria-labelledby="adapt-heading" class="space-y-4">
        <h2 id="adapt-heading" class="text-2xl font-bold text-label sm:text-3xl">
          Адаптировать под свой бизнес
        </h2>
        <div class="flex flex-wrap items-center gap-3">
          <B24Button color="air-primary" label="Скопировать промпт" :disabled="!ready" class="min-h-11" @click="copyPrompt" />
          <span role="status" class="text-sm text-description">{{ copyMessage }}</span>
        </div>
        <textarea
          ref="promptField"
          aria-label="Промпт адаптации"
          :value="preview.prompt"
          readonly
          rows="9"
          class="w-full resize-y rounded-xl border border-(--ui-color-divider-default) bg-elevated p-3 text-sm leading-relaxed text-label sm:p-5"
        />
        <div class="grid gap-3 sm:grid-cols-2">
          <B24Card v-for="service in previewServices" :key="service.label">
            <B24Button :to="service.href" external :label="service.label" color="air-secondary-accent" class="min-h-11" />
            <p class="mt-2 text-sm text-description">
              {{ service.next }}
            </p>
          </B24Card>
        </div>
      </section>

      <details class="border-t border-(--ui-color-divider-default) pt-4 text-sm text-description">
        <summary class="flex min-h-11 cursor-pointer items-center font-semibold text-label">
          Технические сведения
        </summary>
        <dl class="space-y-2">
          <div><dt class="inline font-semibold">Ветка исходников</dt> <dd class="inline break-all font-mono">{{ preview.branch }}</dd></div>
          <div v-if="preview.uiVersion"><dt class="inline font-semibold">Битрикс24 UI</dt> <dd class="inline">{{ preview.uiVersion }}</dd></div>
          <div v-for="upstream in preview.upstream" :key="upstream">
            <dt class="inline font-semibold">Оригинал Nuxt UI</dt>
            <dd class="inline"><a :href="upstream" class="break-all underline">{{ upstream }}</a></dd>
          </div>
        </dl>
      </details>
    </B24Container>
  </main>
</template>
