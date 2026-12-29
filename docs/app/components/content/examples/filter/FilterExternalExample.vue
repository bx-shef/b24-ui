<script setup lang="ts">
import { ref } from 'vue'
import type { FilterSnapshot } from '@bxshefby/b24ui-nuxt'
import { createFilterSnapshot, createFilterStorage } from '@bxshefby/b24ui-nuxt/utils'

const defaults: FilterSnapshot = { applied: { logic: 'and', conditions: [] }, visibleFields: [], summary: { tokens: [] } }
const current = ref(defaults)
const scope = { memberId: 'demo', install: 'docs', user: 'guest', context: 'list', dataset: 'orders', revision: '1' }
const id = 'cache'
const status = ref('')
const busy = ref(false)

const key = (name: string) => new URL('/docs-filter/' + encodeURIComponent(name), location.origin)
const { view } = createFilterStorage({
  async setItem(name: string, value: string) {
    const cache = await caches.open('docs-filter-v1')
    await cache.put(key(name), new Response(value))
  },
  async getItem(name: string) {
    const cache = await caches.open('docs-filter-v1')
    const response = await cache.match(key(name))
    return response ? response.text() : null
  },
  async removeItem(name: string) {
    const cache = await caches.open('docs-filter-v1')
    await cache.delete(key(name))
  }
})
async function run(action: 'save' | 'load' | 'clear') {
  busy.value = true
  try {
    if (action === 'save') {
      const { search, applied, visibleFields } = current.value
      await view.save(scope, id, { snapshot: { search, applied, visibleFields }, pageSize: 20, sorting: [] })
      status.value = 'Сохранено'
    } else if (action === 'clear') {
      await view.clear(scope, id)
      current.value = defaults
      status.value = 'Удалено'
    } else {
      const saved = await view.load(scope, id)
      current.value = saved ? createFilterSnapshot(saved.snapshot, []) : defaults
      status.value = saved ? 'Загружено' : 'Нет записи'
    }
  } catch {
    status.value = 'Проверьте доступ к хранилищу и формат записи'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FilterPanel :loading="busy" :model-value="current" :defaults="defaults" :fields="[]" @apply="current = $event" />
    <div class="flex flex-wrap gap-2">
      <B24Button label="Сохранить" :disabled="busy" @click="run('save')" />
      <B24Button label="Загрузить" :disabled="busy" @click="run('load')" />
      <B24Button label="Удалить запись" :disabled="busy" @click="run('clear')" />
    </div>
    <p role="status">{{ status }} · {{ current.search || 'все' }}</p>
  </div>
</template>
