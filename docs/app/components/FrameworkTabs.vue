<script setup lang="ts">
const { framework, setFramework, frameworks } = useFrameworks()

// Сайт пререндерится с фреймворком по умолчанию, а выбор хранится в cookie: при гидрации переключатель
// обязан нарисовать то же, что сервер (иначе Vue ругается «Hydration completed but contains mismatches»
// на каждой странице с переключателем, если выбран Vue). Значение сервера едет в payload (useState),
// выбор из cookie применяется после монтирования. Код примеров переключает `data-framework` на <html>
// (plugins/data.ts) ещё до гидрации, поэтому кадр со старым значением виден только на самом переключателе.
const ssrValue = useState(`framework-tabs-${useId()}`, () => framework.value)
const value = ref<string>(ssrValue.value)

onMounted(() => {
  value.value = framework.value
})
watch(framework, () => {
  value.value = framework.value
})

const items = computed(() => frameworks.value.map(item => ({ ...item, active: item.value === value.value })))

function onFrameworkChange(newFramework: string) {
  setFramework(newFramework as 'nuxt' | 'vue', 'tabs')
}
</script>

<template>
  <div class="flex flex-row flex-nowrap items-center justify-start gap-[6px]">
    <B24RadioGroup
      v-model="value"
      :items="items"
      orientation="horizontal"
      color="air-primary-copilot"
      variant="table"
      indicator="hidden"
      size="xs"
      @update:model-value="onFrameworkChange($event as string)"
    />
  </div>
</template>
