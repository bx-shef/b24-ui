<script setup lang="ts">
const props = defineProps<{ availableWidth: number }>()

const route = useRoute()
const { desktopLinks } = useHeader()
const config = useRuntimeConfig()

// Кнопка есть, только если на сервере включён чат (задан ключ DeepSeek)
const { enabled: chatEnabled, open: chatOpen } = useChat()
const { track } = useAnalytics()
const compact = computed(() => chatOpen.value && props.availableWidth > 0 && props.availableWidth < 1024)
const compactSearch = computed(() => chatOpen.value && props.availableWidth > 0 && props.availableWidth < 1280)

function toggleChat() {
  if (!chatOpen.value) {
    track('AI Chat Opened', { source: 'header' })
  }
  chatOpen.value = !chatOpen.value
}

// region ColorMode ////
const colorMode = useColorMode()

function toggleMode() {
  colorMode.preference = !(colorMode.value === 'dark') ? 'dark' : 'light'
}
// endregion ////

// region Shortcuts ////
defineShortcuts({
  shift_D: () => {
    toggleMode()
  }
})
// endregion ////
</script>

<!-- eslint-disable vue/no-template-shadow -->
<template>
  <B24Header
    mode="drawer"
    class="bg-(--ui-color-accent-soft-element-violet)/40 dark:bg-(--ui-color-copilot-bg-content-3)/40 backdrop-blur-md"
    :b24ui="{
      container: ['h-auto max-sm:gap-1', !compact && 'lg:ps-10.5'],
      left: 'max-sm:gap-1',
      right: 'gap-1 max-[360px]:gap-0 sm:gap-3 max-sm:-me-3',
      center: compact ? 'lg:hidden' : undefined,
      toggle: ['max-sm:size-11 max-sm:-ms-3', compact && 'lg:inline-flex'],
      content: compact ? 'lg:flex' : undefined,
      overlay: compact ? 'lg:block' : undefined
    }"
  >
    <template #left>
      <LogoWithVersion no-padding />
      <div v-if="!compact" class="hidden lg:block ms-1">
        <HeaderFamilySwitch />
      </div>
    </template>

    <B24NavigationMenu
      :items="desktopLinks"
      orientation="horizontal"
    />

    <template #right>
      <!-- На широком экране — «Поиск» и сочетание клавиш (Ctrl K или ⌘K: B24Kbd показывает нужное по платформе без расхождения при гидрации), на узком — значок.
           С xl, а не с lg: на 1024 px полная кнопка вместе с меню и переключателем выталкивала GitHub за край (контракт сайтов, #193) -->
      <B24ContentSearchButton v-if="!compactSearch" class="hidden xl:flex" :collapsed="false" size="sm" />
      <B24Tooltip text="Поиск" :kbds="['meta', 'K']" ignore-non-keyboard-focus>
        <B24ContentSearchButton :class="[!compactSearch && 'xl:hidden', 'pointer-coarse:min-h-11 pointer-coarse:min-w-11']" />
      </B24Tooltip>

      <ClientOnly>
        <B24Tooltip v-if="chatEnabled" text="Спросить AI" :kbds="['meta', 'I']" ignore-non-keyboard-focus>
          <B24Button
            color="air-selection"
            icon="i-bx24-outline-ai-stars"
            aria-label="Спросить AI"
            class="pointer-coarse:min-h-11 pointer-coarse:min-w-11"
            @click="toggleChat"
          />
        </B24Tooltip>
      </ClientOnly>

      <B24ColorModeButton class="max-sm:size-11 pointer-coarse:min-h-11 pointer-coarse:min-w-11" />

      <div class="hidden sm:flex flex-nowrap flex-row items-center justify-end gap-3">
        <B24Button
          aria-label="Bitrix24 UI на GitHub"
          class="pointer-coarse:min-h-11 pointer-coarse:min-w-11"
          icon="i-bx24-social-github"
          :to="config.public.gitUrl"
          target="_blank"
          size="sm"
          :b24ui="{ baseLine: '[--ui-btn-icon-size:16px]' }"
        />
      </div>
    </template>
    <template #body>
      <HeaderBody />
    </template>

    <template v-if="route.path.startsWith('/docs/')" #bottom>
      <HeaderBottom />
    </template>
  </B24Header>
</template>
