import type { FunctionalComponent, HTMLAttributes, VNodeProps } from 'vue'

export type IconComponent = FunctionalComponent<HTMLAttributes & VNodeProps>

/**
 * An icon prop or item field: an Iconify name — `i-bx24-outline-check-l` or `bx24:outline-check-l`
 * (collection `bx24`, https://b24-icons.bx-shef.by) — or an icon component (`@bitrix24/b24icons-vue`).
 */
export type IconProp = string | IconComponent
