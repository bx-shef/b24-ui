# Три контрольных компонента

[Отчёт](README.md)

## Form.vue

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
const state = reactive({ company: '' })
const saved = ref('')
function validate() {
  return state.company.trim() ? [] : [{ name: 'company', message: 'Введите название компании' }]
}
</script>
<template>
  <B24App>
    <main>
      <h1>Новая компания</h1>
      <B24Form :state="state" :validate="validate" @submit="saved = state.company.trim()">
        <B24FormField class="min-h-24" name="company" label="Название компании" required>
          <B24Input v-model="state.company" placeholder="Например, Ландыш" class="w-full" />
        </B24FormField>
        <B24Button type="submit" label="Сохранить" color="air-primary" class="mt-5" />
      </B24Form>
      <output v-if="saved">Сохранено · {{ saved }}</output>
    </main>
  </B24App>
</template>
<style scoped>
main { max-width: 440px; margin: 36px auto; padding: 24px; background: white; border-radius: 18px; box-shadow: 0 8px 28px #233d621a }
h1 { font-size: 22px; font-weight: 600; margin-bottom: 20px }
output { display: block; margin-top: 12px }
</style>
```

## Panel.vue

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
const saved = ref('Ландыш')
const draft = ref(saved.value)
const open = ref(false)
const discard = ref(false)
const visible = computed({ get: () => open.value, set: requestClose })
function requestClose(value: boolean) {
  if (!value && draft.value !== saved.value) discard.value = true
  else open.value = value
}
</script>
<template>
  <B24App>
    <main class="p-6">
      <h1 class="text-xl mb-4">{{ saved }}</h1>
      <B24Button label="Редактировать" @click="draft = saved; open = true" />
    </main>
    <B24Slideover v-model:open="visible" title="Редактирование компании">
      <template #body>
        <B24FormField label="Название компании">
          <B24Input v-model="draft" class="w-full" />
        </B24FormField>
      </template>
      <template #footer>
        <B24Button label="Сохранить" color="air-primary" :disabled="!draft.trim()" @click="saved = draft.trim(); open = false" />
        <B24Button label="Отмена" color="air-secondary-no-accent" @click="requestClose(false)" />
      </template>
    </B24Slideover>
    <B24Modal v-model:open="discard" title="Отменить изменения?"
      description="Название компании останется прежним."
      :confirm="{ label: 'Не сохранять', cancel: 'Вернуться' }" @confirm="discard = false; draft = saved; open = false" />
  </B24App>
</template>
```

## Confirm.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
const open = ref(false)
const active = ref(true)
const count = ref(0)
function remove() {
  if (!active.value) return
  active.value = false
  count.value++
  open.value = false
}
</script>
<template>
  <B24App>
    <main class="p-6">
      <h1 class="text-xl mb-4">Подключение к складу</h1>
      <B24Button v-if="active" label="Удалить" color="air-primary-alert" @click="open = true" />
      <output v-else>Подключение удалено · {{ count }}</output>
    </main>
    <B24Modal v-model:open="open" title="Удалить подключение?"
      description="Остатки на складе перестанут обновляться."
      :confirm="{ label: 'Да, удалить', cancel: 'Отмена' }" @confirm="remove" />
  </B24App>
</template>
```
