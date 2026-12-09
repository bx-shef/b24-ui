# LOG — arm A (no MCP, no skills, no docs sites)

Sources used: only files inside `node_modules` (package.json `exports`, `.d.ts`, compiled `.vue`/`.mjs`,
READMEs of `@bxshefby/b24ui-nuxt`, `@bxshefby/b24jssdk` incl. `README-AI.md`, `@bxshefby/icons-json`,
`@bitrix24/b24icons-vue`) and own knowledge. No docs sites, no llms.txt, no MCP, no skills.

## Counters
- `vite build` failures: 0 (3 builds, all green)
- `vue-tsc --noEmit` failures: 1 (my own bug: `useTemplateRef` not imported in `App.vue` — not an API guess)
- Playwright runs: 3 (1st failed: I tested a stale `dist` built before the import fix → runtime
  `ReferenceError: useTemplateRef is not defined`; rebuilt)

## Wrong guesses / things I had to look up (and where the answer was)
1. **Chart needs an extra package.** Expected `B24Chart` to work out of the box. `Chart.vue` imports
   `@tanstack/charts` — an *optional peer* in `b24ui-nuxt/package.json`, not installed by npm. Found by reading
   `dist/runtime/components/Chart.vue` + `peerDependencies`; installed `@tanstack/charts` before the first build.
2. **`tailwindcss` is not a dependency** of the UI package (peer) — README says to install it; installed.
3. **Icons: which way is "recommended"?** Ambiguous inside the package. README install line says
   `@bitrix24/b24icons-vue`; `types/icons.d.ts` / `Icon.vue.d.ts` list the Iconify name
   (`i-bx24-outline-check-l`, collection `@bxshefby/icons-json`) *first* and the component second.
   I first intended to use string names, then read `dist/unplugin.mjs`: in Vue/Vite mode the virtual module
   `virtual:bitrix24-ui-icons` bundles **only the library's own dictionary icons**, so arbitrary `i-bx24-*`
   names would not be in the bundle (they would go to the public Iconify API, which has no `bx24` prefix)
   unless I call `addCollection()` myself. Chose components:
   `import PlusLIcon from '@bitrix24/b24icons-vue/outline/PlusLIcon'` → `:icon="PlusLIcon"` / `<PlusLIcon class="size-5" />`.
   Not verified against the docs which of the two the docs call recommended for Vue.
4. **Icon names** — guessed `DealIcon`/`ChartIcon`; no such files. Listed `b24icons-vue/dist/outline/esm`
   and picked existing ones: `CrmIcon, PlusLIcon, RefreshIcon, MyDealsIcon, MoneyIcon, WalletIcon, TrendUpIcon,
   StagesIcon, PersonIcon, CheckLIcon, CrossLIcon` (11 icons).
5. **Button group component** — expected `B24ButtonGroup`; the component list has `FieldGroup` only → `B24FieldGroup`.
6. **KPI** — first wrapped `B24Stat` in `B24Card`; screenshot showed a box in a box and truncated text
   (`Stat` draws its own bordered tile). Replaced with bare `B24Stat` + `#label` slot for the icon.
7. **Colour mode** — expected Nuxt-style `useColorMode()` + own button. Found `B24ColorModeButton`
   (`components/color-mode/ColorModeButton.vue`); the Vue plugin `vue/plugins/color-mode.js` calls `useDark()`
   from `@vueuse/core` (class `dark`/`light` on `<html>`, localStorage `vueuse-color-scheme`). Used the button as is.
8. **Router** — the Vite plugin defaults to vue-router integration; set `router: false` (found in `unplugin.d.mts`)
   instead of installing vue-router.
9. **SDK frame detection** — I assumed `initializeB24Frame()` outside a frame would hang/time out. Read
   `dist/esm/loader-b24frame.mjs`: it throws `SdkError` code `JSSDK_CLIENT_SIDE_WARNING` when `window.name`
   has no `DOMAIN|PROTOCOL|APP_SID`. Fallback: `window.self === window.top` → mock; otherwise try/catch + 5 s race.
10. **SDK methods** — knew `callMethod/callListMethod/callBatch` from 2.x; `README-AI.md` says they are removed in 3.0.
    Used `actions.v2.callList.make` (`idKey: 'id'`, `customKeyForResult: 'items'`), `actions.v2.call.make`,
    `actions.v2.batchByChunk.make` (array of `CommandTuple`, `isHaltOnError: false`).
11. **`InputNumber` `:step="100"`** rounded typed 12345 to 12300 — removed the step (seen in the Playwright result).
12. Mock data bug (mine): stage formula never produced 3 of 6 stages — chart had 3 bars; fixed.

## Not verified / could not make work
- **SDK code never ran against a portal** (no frame here): `loadDeals/createDeal/updateDeals` in b24 mode are
  type-checked only. Unverified assumptions: `crm.status.list` works with `callList` + `idKey: 'ID'`;
  `user.get` with `filter: { ID: [...] }`; in `batchByChunk` with `isHaltOnError: false` the error keys are positions
  in the *whole* command list (the d.ts says "numeric position" for array-mode batch; across chunks is not stated).
- Type check is weak for theme variants: `color="air-…"`, `size` etc. resolve through `#build/b24ui/*`, which
  vue-tsc does not see → a wrong colour name would not be a type error. Colour names were taken from
  `dist/shared/*.mjs`; `Badge` colours were not confirmed by grep, only by screenshot.
- Mobile (390 px): the table keeps all 5 columns and scrolls horizontally *inside its card* (no page overflow);
  only ID + title are visible without scrolling. The "Обновить" button is hidden below 640 px to fit the header.
- `B24Select` did not stretch to full width with `class="w-full"` (cosmetic, left as is).
- Chunk size 1.38 MB JS / 605 kB CSS (single chunk, Vite warning) — not optimised.
- Responsive Modal/Drawer switch is my own `useMediaQuery('(max-width: 640px)')` + `<component :is>`;
  I did not find a ready-made responsive overlay in the package and could not check the docs for the idiom.

## Browser check (vite preview, Playwright chromium, DPR 1) — final run
| viewport | theme | console errors/warnings | page overflow | form | validation |
|---|---|---|---|---|---|
| 1440×900 | light | 0 | none (1440/1440) | Modal, centered 512 px | 2 errors shown via FormField |
| 1440×900 | dark | 0 | none | Modal | same |
| 390×844 | light | 0 | none (390/390) | Drawer (vaul, bottom sheet, full width) | same |
| 390×844 | dark | 0 | none | Drawer | same |
Saving a filled form: overlay closes, row `138 Тестовая сделка … 12 345 BYN` is first in the table.
Screenshots: `shots/{desktop,mobile}-{light,dark}-{page,form}.png` (8). Script: `tools/check.cjs`.
