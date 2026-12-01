/**
 * Тип иконки в таблице пропсов и в Markdown для MCP / `/raw/**.md`.
 *
 * Пропс-иконка в библиотеке — `IconProp` (`string | IconComponent`, `src/runtime/types/icons.ts`):
 * строка `i-bx24-…` или компонент `@bitrix24/b24icons-vue`. `nuxt-component-meta` разворачивает
 * `IconComponent` в длинную сигнатуру функционального компонента — показываем имя типа.
 * Узнаём по типу, а не по имени пропса: `externalIcon` (boolean) и `iconName` (string) — не иконки.
 */
const ICON_COMPONENT = /\(props: HTMLAttributes & VNodeProps[\s\S]*?"expose">\): any/g

export function collapseIconType(type: string): string {
  return type
    .replace(ICON_COMPONENT, 'IconComponent')
    .replace(/\bstring \| IconComponent\b/g, 'IconProp')
}
