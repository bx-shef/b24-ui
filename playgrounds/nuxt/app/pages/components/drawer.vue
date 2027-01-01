<script setup lang="ts">
const open = ref(false)
const inset = ref(true)
const handle = ref(false)
const handleOnly = ref(false)
const snapPoints = [0.35, 0.65, 1]
const snapPoint = ref<number | string | null>(0.35)
const sides = [
  { value: 'bottom', label: 'Снизу' },
  { value: 'left', label: 'Слева' },
  { value: 'top', label: 'Сверху' },
  { value: 'right', label: 'Справа' }
] as const
</script>

<template>
  <PlaygroundPage :b24ui="{ body: 'flex-col gap-2 max-w-100 mx-auto' }">
    <template #controls>
      <B24Switch v-model="inset" label="Отступ от краёв" size="xs" />
      <B24Switch v-model="handle" label="Ручка" size="xs" />
      <B24Switch v-model="handleOnly" label="Тянуть только за ручку" size="xs" />
    </template>

    <div class="flex min-h-0 flex-col items-start gap-2">
      <B24Button color="air-secondary-accent" label="Открыть программно" @click="open = true" />
      <B24Drawer
        v-model:open="open"
        title="Управляемая шторка"
        :inset="inset"
        :handle="handle"
        :handle-only="handleOnly"
        close
      >
        <template #body>
          <Placeholder class="min-h-48 size-full" />
        </template>
        <template #footer>
          <B24Button label="Отмена" color="air-tertiary-no-accent" @click="open = false" />
        </template>
      </B24Drawer>

      <B24Drawer title="Стек шторок" :inset="inset" :handle="handle" :handle-only="handleOnly" close>
        <B24Button color="air-secondary-accent" label="Открыть стек" />
        <template #body>
          <Placeholder class="min-h-48 size-full" />
        </template>
        <template #footer>
          <B24Drawer title="Вложенная шторка" :inset="inset" :handle="handle" :handle-only="handleOnly" close>
            <B24Button color="air-primary" label="Открыть вложенную шторку" />
            <template #body>
              <Placeholder class="min-h-48 size-full" />
            </template>
          </B24Drawer>
        </template>
      </B24Drawer>

      <B24Drawer
        title="Закрытие только кнопкой"
        description="Фон остаётся доступным."
        :dismissible="false"
        :modal="false"
        :overlay="false"
        :inset="inset"
        :handle="handle"
        :handle-only="handleOnly"
        close
      >
        <B24Button label="Открыть без закрытия по Esc" />
        <template #body>
          <Placeholder class="min-h-48 size-full" />
        </template>
      </B24Drawer>

      <B24Drawer
        v-model:snap-point="snapPoint"
        :snap-points="snapPoints"
        title="Несколько положений шторки"
        :inset="inset"
        close
        handle
      >
        <B24Button color="air-secondary-accent" label="Открыть шторку с положениями" />
        <template #actions>
          <B24Button color="air-secondary-no-accent" label="На весь экран" @click="snapPoint = 1" />
        </template>
        <template #body>
          <Placeholder class="min-h-64 size-full" />
        </template>
      </B24Drawer>

      <B24Drawer
        v-for="side in sides"
        :key="side.value"
        :title="`Сторона: ${side.label.toLowerCase()}`"
        :side="side.value"
        :inset="inset"
        :handle="handle"
        :handle-only="handleOnly"
        close
      >
        <B24Button color="air-secondary-accent" :label="`Открыть ${side.label.toLowerCase()}`" />
        <template #body>
          <Placeholder :class="side.value === 'top' || side.value === 'bottom' ? 'h-48 w-full' : 'h-48 w-64 max-w-full'" />
        </template>
      </B24Drawer>
    </div>
  </PlaygroundPage>
</template>
