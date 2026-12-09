# Agent usability: three tasks with Markdown routes only

> Measured 2026-12-09 from the cached responses in `cache/` (sizes are bytes of the response body; tokens ≈ bytes/4).
> "Needed" = pages actually opened to get every fact the task requires; nothing was executed or built — code from the pages was read, not run.

## (a) Responsive Modal with a form and footer buttons, B24 UI in Nuxt

| step | URL | bytes | what it gave |
| --- | --- | --- | --- |
| 1 | https://b24-ui.bx-shef.by/llms.txt | 46 244 | index, links to raw pages |
| 2 | https://b24-ui.bx-shef.by/raw/docs/getting-started/installation/nuxt.md | 12 393 | `pnpm add @bxshefby/b24ui-nuxt tailwindcss`, `modules`, `main.css`, `<B24App>` |
| 3 | https://b24-ui.bx-shef.by/raw/docs/components/modal.md | 39 321 | `#footer="{ close }"` example (line 392+), `fullscreen`, `scrollable`, `:b24ui="{ content: 'sm:max-w-…' }"`, props/slots/emits, theme |
| 4 | https://b24-ui.bx-shef.by/raw/docs/components/form.md | 59 301 | `B24Form` with zod/valibot, `FormSubmitEvent`, submit via `ref` |
| 5 | https://b24-ui.bx-shef.by/raw/docs/components/form-field.md | 21 607 | `B24FormField` |
| 6 | https://b24-ui.bx-shef.by/raw/docs/components/input.md | 36 417 | `B24Input` |
| 7 | https://b24-ui.bx-shef.by/raw/docs/components/button.md | 25 891 | button colours (`air-primary-success`), `loading` |

Total 241 174 bytes (~60k tokens); the minimum that still answers the task is steps 1–4: 157 259 bytes (~39k tokens).

Verdict: **doable**. Everything the HTML page says about Modal is in the Markdown: 28/28 headings, 18/18 props, 9/9 slots, 6/6 events, theme block (channels.csv, row `/docs/components/modal`).

Missing or misleading compared with HTML:
- No example that puts a `B24Form` inside a Modal: `modal.md` has 0 occurrences of `B24Form`; the footer example uses `<Placeholder>` in the body. The same is true for HTML — a documentation gap, not a Markdown one.
- `> See: /docs/getting-started/installation/vue/` (nuxt.md:11) is an HTML path, not a raw link; `[официальных шаблонов](/templates/)` is root-relative.
- Template commands clone `github.com/bitrix24/templates-dashboard` and `github.com/bitrix24/starter-b24ui` (nuxt.md:21,28). Whether these repositories use `@bxshefby/b24ui-nuxt` was not checked (GitHub not touched).
- `<kbd value="O">` + newline + `> </kbd>` (modal.md:271–272) instead of a key name.
- Generated snippets in Markdown carry props the HTML snippet omits (`<B24Modal overlay overlay-blur="auto"`, `scrollable overlay`) — harmless, but not the same text.

MCP: `b24-ui-get-component {componentName: "Modal"}` returns 41 125 bytes (same body + frontmatter), `b24-ui-get-component-metadata` 6 724 bytes (18 props), `b24-ui-get-example {exampleName: "ModalFooterSlotExample"}` 619 bytes — the footer example alone costs 619 bytes instead of 39 321. With MCP the same task needs roughly: metadata 6 724 + example 619 + Form page 62 174 = 69 517 bytes (not counting tool discovery). `sections`/`headings` filters were not measured.

## (b) The same in plain Vue + Vite

| step | URL | bytes |
| --- | --- | --- |
| 1 | https://b24-ui.bx-shef.by/llms.txt | 46 244 |
| 2 | https://b24-ui.bx-shef.by/raw/docs/getting-started/installation/vue.md | 26 026 |
| 3 | https://b24-ui.bx-shef.by/raw/docs/components/app.md | 3 409 |
| 4–7 | modal.md, form.md, form-field.md, input.md, button.md | 182 537 |

Total 258 216 bytes (~65k tokens).

Verdict: **doable only with outside knowledge of Vue**. Install part is complete (`bitrix24UIPluginVite()` from `@bxshefby/b24ui-nuxt/vite`, `app.use(b24UiPlugin)`, `main.css`). The component part is Nuxt-flavoured:

- HTML gives every example with `<script setup>` in two variants; the Vue one starts with `import { ref } from 'vue'`. Markdown, llms-full.txt and MCP give only the Nuxt one (`const open = ref(false)` with no import). Measured: 623 Vue code variants on 100 HTML pages, 11 `**Vue:**` labels in all Markdown pages; `modal.md` — 6 variants in HTML, 0 in Markdown; `form.md` — 7 `reactive(` and 0 imports from `'vue'`; MCP `b24-ui-get-component Modal` — 0 `import { ref } from 'vue'`.
- The Vite plugin auto-imports only the library's own composables (`/home/user/bx-shef/b24-ui/src/plugins/auto-import.ts:20-27`), so the Markdown snippets fail in plain Vue with `ref is not defined` unless the agent adds the imports itself. Not run — concluded from the plugin source and from the HTML Vue variant.
- `import { LazyModalExample } from '#components'` (modal.md, "Программное использование") is a Nuxt alias; HTML's Vue variant keeps the same line, so both channels are wrong for Vue here.
- Theme is shown only as `app.config.ts` / `defineAppConfig` (Nuxt). The HTML theme block is rendered on the client, so whether HTML has a `vite.config.ts` variant was not verified.
- `llms-full.txt` has four sections titled `# Установка` (Nuxt and Vue, each twice) with no source URL — an agent reading the single file can tell them apart only by the description line.

## (c) `crm.item.list` with pagination via the SDK in an iframe app

| step | URL | bytes | what it gave |
| --- | --- | --- | --- |
| 1 | https://b24-js-sdk.bx-shef.by/llms.txt | 35 981 | index |
| 2 | https://b24-js-sdk.bx-shef.by/raw/docs/examples/entity-list.md | 4 645 | `initializeB24Frame()` + `$b24.actions.v2.callList.make({ method: 'crm.item.list', … idKey: 'id' })`, scopes |
| 3 | https://b24-js-sdk.bx-shef.by/raw/docs/getting-started/installation/vue.md | 5 218 | `pnpm add @bxshefby/b24jssdk`, frame init |
| 4 | https://b24-js-sdk.bx-shef.by/raw/docs/actions/fetch-list.md | 59 048 | `fetchList.make` generator, `customKeyForResult: 'items'`, limits |
| 5 | https://b24-js-sdk.bx-shef.by/raw/docs/actions/call-list.md | 56 442 | `callList.make`, `AjaxResult`, errors |
| 6 | https://b24-js-sdk.bx-shef.by/raw/docs/entry-points/frame.md | 22 327 | `B24Frame` API |
| 7 | https://b24-js-sdk.bx-shef.by/raw/docs/entry-points/frame-initialize-b24-frame.md | 13 368 | `initializeB24Frame` |
| 8 | https://b24-js-sdk.bx-shef.by/raw/docs/examples/frame-app-skeleton.md | 12 511 | app skeleton |
| 9 | https://b24-js-sdk.bx-shef.by/raw/docs/actions/choosing-the-right-method.md | 19 577 | call vs callList vs fetchList |

Total 229 117 bytes (~57k tokens); minimum is steps 1–3: 45 844 bytes (~11k tokens) for a working `callList` page, +59 048 for the streaming `fetchList` variant.

Verdict: **doable**. The first signature / code block of each of the 10 sampled SDK pages is found verbatim (whitespace ignored) in HTML, llms-full.txt and MCP (channels.csv, `sig_in_*`).

Missing or misleading:
- Inline code and links carry attribute junk: `` `CallV2.make()`{className="language-ts-type shiki shiki-themes material-theme-lighter material-theme material-theme-palenight" language="ts-type" style=""} `` and `…index.html){rel="[\"nofollow\"]"}` — 38 such lines in fetch-list.md, 44 in call-list.md, 14 in frame.md. Readable, but ~10% of the bytes on these pages is noise and the junk sits right next to method names.
- Index pages `/raw/docs/actions.md`, `/raw/docs/entry-points.md`, `/raw/docs/tools.md` show an empty `<pages-list category="…" section="…"></pages-list>` where HTML lists the child pages; the agent has to go back to llms.txt.
- The recipe points to `github.com/bitrix24/b24sdk-examples` for full source — not checked.
- MCP: `b24-jssdk-search-documentation {query: "crm.item.list"}` returns 5 466 bytes with 8 section hits and anchors; `b24-jssdk-get-documentation-page` returns byte-for-byte the raw page (same junk). MCP saves discovery (5 466 vs 35 981 bytes), not reading.

## Summary

| task | Markdown only | bytes read (min / full) | main obstacle |
| --- | --- | --- | --- |
| (a) Nuxt | yes | 157 259 / 241 174 | no Form-in-Modal example (same in HTML) |
| (b) Vue + Vite | yes, with manual imports | — / 258 216 | Vue variants of example code exist only in HTML |
| (c) SDK iframe | yes | 45 844 / 229 117 | attribute junk in prose, empty `<pages-list>` on index pages |
