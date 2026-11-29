<script setup lang="ts">
import theme from '#build/b24ui/switch'

const sizes = Object.keys(theme.variants.size)
const colors = Object.keys(theme.variants.color)

const multipleAttrs = reactive({
  color: [theme.defaultVariants.color],
  size: [theme.defaultVariants.size]
})

const singleAttrs = reactive({
  loading: false,
  disabled: false,
  required: false
})

const showIcons = ref(false)
const checked = ref(true)

const airColors = computed(() => {
  return colors.filter((color) => {
    return color.includes('air')
  })
})
</script>

<template>
  <PlaygroundPage>
    <template #controls>
      <B24Select
        v-model="multipleAttrs.color"
        class="w-44"
        :items="airColors"
        placeholder="Color"
        multiple
        size="xs"
      />
      <B24Select
        v-model="multipleAttrs.size"
        class="w-32"
        :items="sizes"
        placeholder="Size"
        multiple
        size="xs"
      />

      <B24Switch v-model="showIcons" label="Icons" size="xs" />
      <B24Switch v-model="singleAttrs.loading" label="Loading" size="xs" />
      <B24Switch v-model="singleAttrs.disabled" label="Disabled" size="xs" />
      <B24Switch v-model="singleAttrs.required" label="Required" size="xs" />
    </template>

    <Matrix v-slot="props" :attrs="multipleAttrs" :b24ui="{ root: 'max-w-80' }">
      <B24Switch
        v-model="checked"
        label="Preview"
        :unchecked-icon="showIcons ? 'i-bx24-actions-cross-30' : undefined"
        :checked-icon="showIcons ? 'i-bx24-main-check' : undefined"
        v-bind="{ ...singleAttrs, ...props }"
      />
      <B24Switch
        v-model="checked"
        label="With description"
        description="This is a description"
        :unchecked-icon="showIcons ? 'i-bx24-actions-cross-30' : undefined"
        :checked-icon="showIcons ? 'i-bx24-main-check' : undefined"
        v-bind="{ ...singleAttrs, ...props }"
      />
    </Matrix>
  </PlaygroundPage>
</template>
