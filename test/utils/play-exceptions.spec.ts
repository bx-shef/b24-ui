import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { parse } from 'yaml'
import { addVueImports } from '../../docs/app/utils/vue-imports'
import { getExamplePlaygroundUrl } from '../../docs/app/utils/playground'

it('accounts for each visible component-example missing a Play link, including reused examples', () => {
  const root = 'docs/app/components/content/examples'
  const pages = 'docs/content/docs/2.components'
  const sources = new Map(readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.vue'))
    .map(file => [file.split(/[/\\]/).at(-1)!.slice(0, -4).toLowerCase(), file]))
  const exceptions: string[] = []
  for (const page of readdirSync(pages).filter(file => file.endsWith('.md'))) {
    const content = readFileSync(join(pages, page), 'utf8')
    for (const match of content.matchAll(/^:{2,}component-example[ \t]*\r?\n---\r?\n([\s\S]*?)^---[ \t]*\r?$/gm)) {
      const { name, preview } = parse(match[1]!)
      if (preview === false) continue
      const file = sources.get(name.replaceAll('-', '').toLowerCase())
      if (!file) throw new Error(`${page}: missing example ${name}`)
      const code = addVueImports(readFileSync(join(root, file), 'utf8'))
      if (getExamplePlaygroundUrl(code)) continue
      const dependencies = [
        ...Array.from(code.matchAll(/\b(useAppConfig|useRuntimeConfig|use(?:Lazy)?(?:AsyncData|Fetch)|useNuxtApp|queryCollection)\s*[(<]/g), m => m[1]),
        ...Array.from(code.matchAll(/\bfrom\s*['"]((?:\.{1,2}\/|~\/|@\/|#)[^'"]*)/g), m => m[1])
      ]
      expect(dependencies.length, file).toBeGreaterThan(0)
      exceptions.push(`${page} / ${name} / ${dependencies.join(', ')}`)
    }
  }
  expect(exceptions.sort()).toMatchInlineSnapshot(`
    [
      "command-palette.md / command-palette-fetch-example / useLazyFetch",
      "command-palette.md / command-palette-fuse-example / useLazyFetch",
      "command-palette.md / command-palette-ignore-filter-example / useLazyFetch",
      "command-palette.md / drawer-command-palette-example / useLazyFetch",
      "command-palette.md / modal-command-palette-example / useLazyFetch",
      "content-search.md / content-search-example / useLazyAsyncData",
      "content-surround.md / content-surround-example / useAsyncData",
      "content-toc.md / content-toc-example / useAsyncData, queryCollection",
      "drawer.md / drawer-command-palette-example / useLazyFetch",
      "dropdown-menu.md / dropdown-menu-ignore-filter-example / useLazyFetch",
      "editor-mention-menu.md / editor-mention-menu-ignore-filter-example / useLazyFetch",
      "editor-toolbar.md / editor-toolbar-custom-slot-example / ./EditorLinkPopover.vue",
      "editor.md / editor-example / ./EditorImageUploadExtension, ./EditorLinkPopover.vue",
      "editor.md / editor-image-upload-example / ./EditorImageUploadExtension",
      "input-menu.md / input-menu-content-width-example / useLazyFetch",
      "input-menu.md / input-menu-countries-example / useLazyFetch",
      "input-menu.md / input-menu-fetch-example / useLazyFetch",
      "input-menu.md / input-menu-filter-fields-example / useLazyFetch",
      "input-menu.md / input-menu-ignore-filter-example / useLazyFetch",
      "input-menu.md / input-menu-infinite-scroll-example / useLazyFetch",
      "input.md / input-phone-number-example / useLazyFetch",
      "listbox.md / listbox-filter-fields-example / useLazyFetch",
      "listbox.md / listbox-ignore-filter-example / useLazyFetch",
      "modal.md / modal-command-palette-example / useLazyFetch",
      "modal.md / modal-programmatic-example / #components",
      "scroll-area.md / scroll-area-external-scroll-example / useLazyFetch",
      "scroll-area.md / scroll-area-infinite-scroll-example / useLazyFetch, ~/utils/sleep",
      "select-menu.md / select-menu-content-width-example / useLazyFetch",
      "select-menu.md / select-menu-countries-example / useLazyFetch",
      "select-menu.md / select-menu-fetch-example / useLazyFetch",
      "select-menu.md / select-menu-filter-fields-example / useLazyFetch",
      "select-menu.md / select-menu-ignore-filter-example / useLazyFetch",
      "select-menu.md / select-menu-infinite-scroll-example / useLazyFetch",
      "select.md / select-content-width-example / useLazyFetch",
      "select.md / select-fetch-example / useLazyFetch",
      "select.md / select-infinite-scroll-example / useLazyFetch",
      "sidebar.md / sidebar-example / useAppConfig",
      "slideover.md / slideover-programmatic-example / #components",
      "table.md / table-fetch-example / useLazyFetch",
      "table.md / table-infinite-scroll-example / useLazyFetch",
      "theme.md / theme-deep-example / ./MyButton.vue",
    ]
  `)
})
