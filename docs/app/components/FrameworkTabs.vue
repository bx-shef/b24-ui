<script setup lang="ts">
const props = withDefaults(defineProps<{ block?: boolean, source?: string, modelValue?: 'nuxt' | 'vue' }>(), { source: 'tabs' })
const emit = defineEmits<{ 'update:modelValue': [value: 'nuxt' | 'vue'] }>()
const { framework, setFramework, frameworks } = useFrameworks()

// Сайт пререндерится с фреймворком по умолчанию, а выбор хранится в cookie: при гидрации переключатель
// обязан нарисовать то же, что сервер (иначе Vue ругается «Hydration completed but contains mismatches»
// на каждой странице с переключателем, если выбран Vue). Значение сервера едет в payload (useState),
// выбор из cookie применяется после монтирования. Код примеров переключает `data-framework` на <html>
// (plugins/data.ts) ещё до гидрации, поэтому кадр со старым значением виден только на самом переключателе.
const ssrValue = useState(`framework-tabs-${useId()}`, () => framework.value)
const local = ref<string>(ssrValue.value)
const value = computed(() => props.modelValue ?? local.value)

onMounted(() => {
  local.value = framework.value
})
watch(framework, (selected) => {
  local.value = selected
})

const items = computed(() => frameworks.value.map(item => ({
  ...item,
  active: item.value === value.value,
  b24ui: { wrapper: item.value === value.value ? 'font-bold' : 'font-normal' }
})))

function onFrameworkChange(newFramework: string) {
  if (newFramework !== 'nuxt' && newFramework !== 'vue') return
  local.value = newFramework
  setFramework(newFramework, props.source)
  emit('update:modelValue', newFramework)
}
</script>

<template>
  <B24RadioGroup
    :model-value="value"
    :items="items"
    orientation="horizontal"
    variant="card"
    indicator="hidden"
    size="sm"
    aria-label="Фреймворк"
    :b24ui="{
      root: props.block ? 'w-full me-0' : 'w-fit me-0',
      fieldset: 'flex-nowrap items-center gap-px rounded-full p-0.5 bg-(--ui-color-bg-content-secondary) ring ring-inset ring-(--ui-color-divider-default)',
      item: [
        'items-center rounded-full border-0 bg-transparent px-3 text-sm text-description hover:text-label',
        'has-data-[state=checked]:bg-(--ui-color-bg-content-primary) has-data-[state=checked]:text-label has-data-[state=checked]:shadow-xs',
        'has-focus-visible:outline-(--b24ui-accent) transition-colors',
        props.block ? 'flex-1 py-1.5' : 'py-1'
      ],
      label: 'text-inherit leading-[18px]'
    }"
    @update:model-value="onFrameworkChange($event as string)"
  />
</template>
