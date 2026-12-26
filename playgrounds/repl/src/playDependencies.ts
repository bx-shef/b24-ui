// Only the application controls these package URLs. Links carry no import map.
export const playDependencies = {
  '@bitrix24/b24ui-builtin': './bitrix24-b24ui.js',
  'vue-router': './bitrix24-b24ui.js',
  '@bxshefby/b24ui-nuxt/utils/ai': './bitrix24-b24ui.js',
  '@bxshefby/b24ui-nuxt/utils/editor': './bitrix24-b24ui.js',
  '@bxshefby/b24ui-nuxt/locale': './bitrix24-b24ui.locale.js',
  '@bxshefby/b24ui-nuxt/composables': './bitrix24-b24ui.js',
  '@tanstack/charts': 'https://esm.sh/@tanstack/charts@1.5.0',
  '@tanstack/charts/scales/linear': 'https://esm.sh/@tanstack/charts@1.5.0/scales/linear',
  '@tanstack/charts/scales/point': 'https://esm.sh/@tanstack/charts@1.5.0/scales/point',
  '@tiptap/extension-emoji': 'https://esm.sh/@tiptap/extension-emoji@3.33.0',
  '@tiptap/extension-text-align': 'https://esm.sh/@tiptap/extension-text-align@3.33.0',
  '@vueuse/integrations/useSortable': 'https://esm.sh/@vueuse/integrations@14.4.0/useSortable?external=vue',
  'ai': './bitrix24-b24ui.ai-sdk.js',
  'motion-v': 'https://esm.sh/motion-v@2.13.0?external=vue',
  'valibot': 'https://esm.sh/valibot@1.5.0',
  'maska/vue': 'https://esm.sh/maska@3.2.2/vue?external=vue',
  'ufo': 'https://esm.sh/ufo@1.6.4',
  '@comark/vue': 'https://esm.sh/@comark/vue@0.10.1?external=vue',
  '@comark/plugin-shiki': 'https://esm.sh/@comark/plugin-shiki@0.10.1?external=vue',
  '@comark/vue/plugins/shiki': 'https://esm.sh/@comark/vue@0.9.2/plugins/shiki?external=vue',
  'tiptap-extension-code-block-shiki': 'https://esm.sh/tiptap-extension-code-block-shiki@1.2.0',
  '@regle/core': 'https://esm.sh/@regle/core@1.30.1?external=vue',
  '@regle/rules': 'https://esm.sh/@regle/rules@1.30.1?external=vue',
  '@tiptap/vue-3': 'https://esm.sh/@tiptap/vue-3@3.33.0?external=vue',
  'joi': 'https://esm.sh/joi@18.3.2',
  'superstruct': 'https://esm.sh/superstruct@2.0.2',
  'yup': 'https://esm.sh/yup@1.7.1',
  'zod': 'https://esm.sh/zod@4?external=vue',
  '@vueuse/core': 'https://esm.sh/@vueuse/core?external=vue',
  '@tanstack/vue-table': 'https://esm.sh/@tanstack/vue-table@8.21.3?external=vue',
  '@internationalized/date': 'https://esm.sh/@internationalized/date',
  'scule': 'https://esm.sh/scule'
}

const typePackages = new Set(['@bxshefby/b24ui-nuxt', 'reka-ui', '@nuxt/content', '@tanstack/table-core'])

export function knownDependency(path: string, typeOnly: boolean) {
  return path === 'vue' || Object.hasOwn(playDependencies, path) || (typeOnly && typePackages.has(path))
}
