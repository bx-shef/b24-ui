<!--
  A few components rather than one, because the failures this page exists to
  catch are not per-component: a runtime plugin that throws, a theme template
  that did not make it into the build, an injection key duplicated across two
  copies of a dependency. Any of those takes the whole page down, and it takes
  a rendered component to reach them at all.

  `The package booted.` is asserted by `test/smoke/run.mjs` — a Vue app that
  dies in `setup()` still returns 200 with an empty root, so the run has to
  check that something actually rendered.

  The counter is asserted too, and it is the stronger of the two: that text is
  in the server-rendered HTML before any client code runs, so it proves nothing
  about hydration. A click that moves the badge from 0 to 1 does — it needs the
  handler to have been attached in the browser. Hydration that hangs quietly,
  without throwing, passes every other check here.

  The `bx24` button carries a string icon (bx-shef/b24-ui#69): it has to reach
  the page as a drawn icon through `@nuxt/icon` and the registered collection,
  not as an empty slot — the run checks the icon has a size and a mask or an `<svg>`.
-->
<template>
  <B24Container>
    <B24Alert
      title="Smoke"
      description="The package booted."
    />
    <B24Button
      data-testid="press"
      label="Press"
      @click="count++"
    />
    <B24Badge
      data-testid="counter"
      :label="String(count)"
    />
    <B24Button
      data-testid="bx24"
      icon="i-bx24-outline-check-l"
      label="String icon"
    />
    <section v-for="mode in ['light', 'dark', 'edge-light', 'edge-dark']" :key="mode" :class="mode">
      <div class="bg-default" :data-contrast="mode">
        <p class="text-description">Secondary text</p>
        <B24Button color="air-primary" label="Primary" />
        <B24ChatPromptSubmit data-testid="send" />
        <B24Button color="air-primary-success" label="Success" />
        <B24Button color="air-primary-alert" label="Alert" />
        <B24Calendar v-if="!mode.startsWith('edge-')" week-numbers />
      </div>
    </section>
    <button data-testid="dark-mode" :data-storage-key="String(storageKey)" @click="colorMode.preference = 'dark'">
      Dark mode
    </button>
    <B24Link to="/">
      Home
    </B24Link>
  </B24Container>
</template>

<script setup lang="ts">
// Imported rather than auto-imported: this directory has no Nuxt-generated
// tsconfig, so the repo-root `vue-tsc` that sweeps `test/` cannot see Nuxt's
// ambient `ref`.
import { ref } from 'vue'
import { useAppConfig } from 'nuxt/app'
import { useColorMode } from '@bxshefby/b24ui-nuxt/composables'

const count = ref(0)
const colorMode = useColorMode()
const storageKey = useAppConfig().colorModeStorageKey
</script>
