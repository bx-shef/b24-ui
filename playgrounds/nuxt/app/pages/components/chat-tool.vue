<script setup lang="ts">
import type { ButtonProps } from '@bxshefby/b24ui-nuxt'

const actions: ButtonProps[] = [
  { label: 'Approve', onClick: () => console.log('approve') },
  { label: 'Deny', color: 'air-secondary', onClick: () => console.log('deny') }
]
</script>

<template>
  <PlaygroundPage>
    <div class="w-60 flex flex-col gap-4 items-start">
      <B24ChatTool
        text="Searched components"
        icon="i-bx24-outline-ai-stars-question"
      />

      <B24ChatTool
        text="Reading component"
        suffix="Button"
        icon="i-bx24-outline-ai-process"
        streaming
      />

      <B24ChatTool
        text="Searching components..."
        icon="i-bx24-outline-ai-internet-search"
        streaming
        loading
      />

      <B24ChatTool
        text="Searching components..."
        icon="i-bx24-outline-ai-internet-search"
        streaming
        loading
        use-wait
      />

      <B24ChatTool
        text="Searching components..."
        icon="i-bx24-outline-ai-internet-search"
        streaming
        loading
        use-clock
      />

      <B24ChatTool
        text="Searching components"
        icon="i-bx24-outline-ai-reflection"
        chevron="leading"
      >
        <div class="text-sm text-muted">
          Found 5 matching components.
        </div>
      </B24ChatTool>

      <B24ChatTool
        text="Searched components"
        icon="i-bx24-outline-search"
        variant="card"
        class="w-full"
      >
        Found 5 matching components.
      </B24ChatTool>

      <B24ChatTool
        text="Run terminal command"
        suffix="pnpm run lint"
        icon="i-bx24-outline-ai-process"
        variant="card"
        chevron="leading"
        class="w-full"
        :actions="actions"
      >
        <pre class="whitespace-pre-wrap">$ pnpm run lint</pre>
      </B24ChatTool>
    </div>
  </PlaygroundPage>
</template>
