# AGENTS.md

This file provides guidance for AI coding agents working on the Bitrix24 UI repository.

**Start here:** [docs/project-map.md](docs/project-map.md) — goals, readiness criteria, parts (library, docs site, MCP and skills, playground, 11 template demos — `deploy/templates/README.md`), dependencies, current state and priorities. Update it in the same PR that changes the state (release, demo rollout, a large task, an owner decision). Cross-project goals and roadmap live in [bx-shef/ecosystem](https://github.com/bx-shef/ecosystem).

Follow the [family working regulation](https://github.com/bx-shef/ecosystem/blob/main/WORKING-REGULATION.md) and the owner’s decision of 11 December 2026. Within an assigned task, finish routine checks, obtain the required independent review, and merge eligible PRs after CI on the final commit. Preserve branch protection and release holds. A release PR publishes to npm when merged. Product merges can also deploy the docs or template images, so check the workflow triggers and the scope of the owner’s deployment authorization first.

For UI changes use [Air](skills/b24-ui-air/SKILL.md) and the nearest scenario. Identify the concrete UX problem, outline states and keyboard navigation, verify B24 APIs, then check the rendered result at narrow and wide sizes. Report untested cases separately.

## Project Overview

Bitrix24 UI is a component library built on [Reka UI](https://reka-ui.com/), [Tailwind CSS](https://tailwindcss.com/), and [Tailwind Variants](https://www.tailwind-variants.org/). It provides accessible, themeable components for both Nuxt and Vue applications.

## Project Structure

```
src/
├── runtime/
│   ├── components/     # Vue components (PascalCase.vue)
│   ├── composables/    # Composables (use*.ts)
│   ├── types/          # TypeScript types
│   └── utils/          # Utility functions
├── theme/              # Tailwind Variants themes (kebab-case.ts)
└── module.ts
test/
├── components/         # Component tests (*.spec.ts)
│   └── __snapshots__/  # Auto-generated snapshots
└── component-render.ts
docs/
└── content/docs/2.components/  # Documentation (*.md)
playgrounds/
└── nuxt/app/pages/components/  # Playground pages
```

## Commands

```bash
pnpm run dev:prepare  # Generate type stubs (run after install)
pnpm run dev          # Nuxt playground
pnpm run dev:vue      # Vue playground
pnpm run repl         # REPL playground
pnpm run docs:play    # REPL build -> docs/public/play (served at /play/ of the docs site)
pnpm run docs         # Documentation site
pnpm run lint         # Check linting
pnpm run lint:fix     # Fix linting
pnpm run typecheck    # Type checking
pnpm run test         # Run tests
pnpm run skill:sync   # Regenerate skills/index.json from the skill tree
```

## CLI for Scaffolding

Use the CLI to create new components:

```bash
pnpm cli make component <name> [options]
```

Options:
- `--primitive` - Primitive component (uses Reka UI Primitive)
- `--prose` - Prose/typography component
- `--content` - Content component
- `--template` - Generate specific template only (`playground`, `docs`, `test`, `theme`, `component`)

## Key Conventions

- **Conventional commits**: All commit messages must follow [conventional commits](https://conventionalcommits.org), and the **type must have a section** in `changelog-sections` (`release-please-config.json`) — one that does not is dropped from the changelog, or, if the commit is breaking, rendered under a raw lowercase heading above every real section. `assert-commit-parses.mjs` rejects it, and rejects a port whose subject does not name the upstream commit as `(nuxt/ui@<sha>)` (e.g. `fix(Button): resolve hover state`, `feat(Modal): add fullscreen prop`). **A revert must be titled `revert(Scope): …`** — GitHub's revert button produces `Revert "…"`, which release-please rejects outright, so the revert reaches no changelog and, if it is the only commit since the last tag, opens no release PR at all.
- **Releases are automated**: ordinary merges into `main` do not publish npm packages; release-please keeps one release PR open and merging *that* tags, releases and publishes to npm. Version arithmetic (`feat`/`feature` -> minor, `fix` -> patch), the release cadence commitment, the `severity:crash` hotfix policy, the `revert:` subject a revert PR must carry, and the manual CI approval the release PR needs before it can merge all live in [releasing.md](.github/contributing/releasing.md). Only package changes cut a version: `exclude-paths` in `release-please-config.json` leaves out site, deploy, `.github`, tests and tooling (the family's common order, #237), and the changelog sections are Russian, as in b24-icons and b24-js-sdk. Filed here rather than in the References table below, which is scoped to `src/` and `test/` work.
- **Semantic colors**: Use `text-description`, `bg-elevated`, etc. — never raw Tailwind palette colors like `text-gray-500`.
- **Dependency pins are not ours to move**: `reka-ui` and `vaul-vue` are exact-pinned in `package.json` because upstream pins them at those exact versions; they change through a port, never through a local bump. And `vue` is declared as a required peer (`^3.5.0`) even though upstream does not declare it — `src/` uses `useTemplateRef` and `useId`, both Vue 3.5. Both facts are invariants in [.sync/PORTING.md](.sync/PORTING.md) §2 and guarded by `test/utils/peer-dependencies.spec.ts`.
- **Icons pass `isUnsafeIcon`**: components render icons with `<Component :is>`, so icon props go through `useComponentProps` (props ending in `icon`) and icons read from items through `safeIcon()` (`src/runtime/utils`). An Iconify name (`i-bx24-outline-check-l`, `isIconName`) comes out of both as a component rendering `B24Icon` — a string never reaches `:is`; any other string and objects with `template`, `__v_raw`, forged VNodes are dropped. A new `<Component :is="item.icon">` / `h(item.icon)` must use `safeIcon`, and its `v-if` / `v-else-if` must test `safeIcon(…)` too, or the fallback disappears with a dropped icon. Enforced by `test/utils/unsafe-icon-bindings.spec.ts`; see [.sync/PORTING.md](.sync/PORTING.md) §2.
- **`Soon` badge on docs headings**: PRs that introduce a new feature or fix often add `:badge{label="Soon" class="align-text-top"}` to the relevant docs heading. This is intentional: the docs site redeploys on merge, but the feature only ships on the next npm release — the badge bridges that gap. Do NOT flag this as inconsistent in reviews. See [documentation.md](.github/contributing/documentation.md) for details.
- **Two build adapters**: Build-side changes (templates, auto-imports, icons, component detection, build plugins) must be checked against both adapters: `src/module.ts` for Nuxt, `src/unplugin.ts` and `src/plugins/*` for Vue. Shared logic belongs in `src/utils/`. In code that runs from the published build, only the two entry files may resolve paths from `import.meta.url`, since bundled files can land in any output chunk. Everything else anchors on `runtimeDir`. (`src/templates.ts:96-97` is a live exception on both sides — upstream added this rule without changing it.)
- **Skill files live in `skills/`**: Whenever a request mentions editing, adding, or refining a skill (`SKILL.md`, references, recipes, guidelines, layouts), modify the tracked tree under `skills/<skill-name>/` — NOT under `.claude/skills/` (which is gitignored and local-only). The exception is when the user explicitly names the `.claude/skills/` path. If both copies exist, treat `skills/` as the source of truth and ignore `.claude/skills/`. **`skills/index.json` is generated** — after adding, removing or renaming a file there, run `pnpm run skill:sync` rather than editing it by hand; `test/utils/skill-manifest.spec.ts` fails if the committed file is stale, because `npx skills add` installs exactly what it lists and an unlisted file is silently never delivered.

## Library Source (`src/` and `test/`)

The following conventions and references apply **only** when working on files in `src/` or `test/`. They do not apply to `docs/`, `playgrounds/`, or other directories.

### References

Load these based on your task. **Do not load all files at once** — only load what's relevant.

| File | Topics |
|------|--------|
| **[.github/contributing/component-structure.md](.github/contributing/component-structure.md)** | Vue component file patterns, props/slots/emits interfaces, script setup |
| **[.github/contributing/theme-structure.md](.github/contributing/theme-structure.md)** | Tailwind Variants theme files, slots, variants, compoundVariants |
| **[.github/contributing/testing.md](.github/contributing/testing.md)** | Vitest patterns, snapshot testing, accessibility testing |
| **[.github/contributing/documentation.md](.github/contributing/documentation.md)** | Component docs structure, MDC syntax, examples |

### Code Conventions

| Convention | Description |
|------------|-------------|
| Type imports | Always separate: `import type { X }` on its own line |
| Props defaults | Use `withDefaults()` for runtime, JSDoc `@defaultValue` for docs |
| Template slots | Add `data-slot="name"` attributes on all elements |
| Computed ui | Always use `computed(() => tv(...))` for reactive theming |
| Theme defaults | Wrap raw props with `useComponentProps(name, _props)` to resolve the priority chain (explicit prop > `<B24Theme :props>` > `withDefaults` > `app.config.b24ui.<name>.defaultVariants`). The proxy deep-merges `b24ui` automatically — read `props.b24ui?.<slot>` in templates. `theme.defaultVariants` is **not** read by the proxy — it only feeds `tv()` class resolution. Pass the **raw** `_props` (not the proxy) to `useFormField` / `useFieldGroup` / `useAvatarGroup` so their injection precedence (closer context wins) stays correct. |
| Form/group fallback | When consuming `size` / `color` / `highlight` from `useFormField`, `useFieldGroup`, or `useAvatarGroup`, always fall back to the proxy in `tv()` calls: `size: size.value ?? props.size`, `color: color.value ?? props.color`, `highlight: highlight.value ?? props.highlight`. This gives the full precedence `explicit > group/formField > <B24Theme :props> > undefined`. Without the `?? props.X` fallback, `<B24Theme :props>` is silently dropped when the closer context (FormField/FieldGroup/AvatarGroup) is absent. |
| Semantic colors | Use `text-default`, `bg-elevated`, etc. - never Tailwind palette |
| Reka UI props | Use `useForwardProps(props, keys, emits?)` from `composables/useForwardProps` to forward props (proxy-aware; reka-ui's `useForwardProps` / `useForwardPropsEmits` filter out `<B24Theme :props>` defaults) |
| Form components | Use `useFormField` and `useFieldGroup` composables |
| Embedded Avatar | When a component renders a leading visual that can be either a plain icon or a `B24Avatar`, follow the canonical pattern: top-level `icon` wins, `avatar` is the `v-else-if` fallback (see `Button.vue`, `ChatMessage.vue`, `PageCard.vue`). Theme exposes `leadingAvatar` (CSS classes) **and** `leadingAvatarSize` (a **value** slot — the Avatar `size` token). When a `size` variant supplies the value, leave the `leadingAvatarSize` base empty — `tv()` otherwise concatenates `'md' + 'md' → 'md md'`, the Avatar size lookup misses, and the avatar collapses to 0×0. Forward value slots to nested components with a bare call (`b24ui.leadingAvatarSize()`), not the class-merge form (`b24ui.leadingAvatarSize({ class: … })`). For item-based components (`PageCardGroup`), per-item `avatar` merges over group `:avatar` via `{ ...group, ...item }` — document the order, and split playground controls so per-item palette and group color don't silently override each other. Sync the plain-icon size with the avatar size in the same `size` variant so the two branches look balanced. See [component-structure.md](.github/contributing/component-structure.md#components-with-embedded-avatar) and [theme-structure.md](.github/contributing/theme-structure.md#value-slots-avatar-size-badge-size-) for the full canonical example. |

## Component Creation Workflow

Copy this checklist and track progress when creating a new component:

```
Component: [name]
Progress:
- [ ] 1. Scaffold with CLI: pnpm cli make component <name>
- [ ] 2. Implement component in src/runtime/components/
- [ ] 3. Create theme in src/theme/
- [ ] 4. Export types from src/runtime/types/index.ts
- [ ] 5. Register in ThemeDefaults interface (src/runtime/types/theme.ts)
- [ ] 6. Write tests in test/components/
- [ ] 7. Create docs in docs/content/docs/2.components/
- [ ] 8. Add playground page
- [ ] 9. Run pnpm run lint
- [ ] 10. Run pnpm run typecheck
- [ ] 11. Run pnpm run test
```

### PR Review Checklist

When reviewing PRs that touch `src/` or `test/`, verify:

```
PR Review:
- [ ] Component follows existing patterns (see .github/contributing/)
- [ ] Theme uses semantic colors, not Tailwind palette
- [ ] Tests cover props, slots, and accessibility
- [ ] Documentation includes Usage, Examples, and API sections
- [ ] Conventional commit message format
- [ ] All checks pass (lint, typecheck, test)
```

**Do NOT flag as issues:**
- `:badge{label="Soon"}` on docs headings in PRs adding new features/fixes (intentional — bridges the gap between docs deploy on merge and feature shipping on next npm release).

## Before Submitting

- [ ] `pnpm run lint` passes
- [ ] `pnpm run typecheck` passes
- [ ] `pnpm run test` passes
- [ ] `pnpm run test:workflows` passes (it also checks the review-level rules)
- [ ] the PR description states the review level (`bash tools/review-tier.sh --action`)
- [ ] Documentation is updated if applicable
- [ ] Commit message follows conventional commits
- [ ] PR description follows [.github/PULL_REQUEST_TEMPLATE.md](.github/PULL_REQUEST_TEMPLATE.md) (linked issue, type of change, description, checklist)

Multiple commits are fine — PRs are squash merged, so no need to rebase or force push.

## Release Announcements

When preparing a community release post for Telegram, follow the rules in [.github/contributing/telegram-release-post.md](.github/contributing/telegram-release-post.md). The message is delivered as ready-to-paste text — the agent never posts it, and the file specifies structure, tone, code-example requirements, and a pre-delivery checklist.

## Ревью PR

Объём ревью задаёт **уровень** PR по путям изменённых файлов: `tools/review-tier.sh --action`
(`--explain` — по файлам). Правила репозитория — `tools/review-tier.rules`; сам движок — копия
эталона bx-shef/toolsai, здесь его не правят. Уровень PR — наибольший из уровней его файлов; не
подошло ни одно правило — уровень 1. Порядок действий — навык `review-panel`
([SKILL.md](.claude/skills/review-panel/SKILL.md)). Основная проверка — `pnpm run lint`, `pnpm run typecheck`, `pnpm run test:workflows` и `pnpm test` (для правок модуля — ещё `pnpm run test:module`); `test:workflows` же сверяет правила уровней (`test/workflows/review-tier.test.sh`).

| уровень | что меняется | ревью | примеры |
| --- | --- | --- | --- |
| 0 | документы (`*.md`, `docs/content`, навык `skills/`), тесты, версии, лента релиза, `.gitattributes`, картинки | без ревью: основная проверка | правка страницы документации, строка в CHANGELOG, подъём версии, новый тест |
| 1 | мелкое поведение: всё, что не 0 и не 2 | `/code-review medium --max-findings 5`; уровень `max` запрещён | компонент или композабл в `src/runtime`, тема в `src/theme`, страница сайта `docs/app`, playground |
| 2 | безопасность, сборка модуля и пакета, зависимости, CI, Docker и выкладка, сервер сайта (API, MCP, PIN предпросмотра шаблонов), CLI | двое проверяющих параллельно: «Безопасность» и «Инженер/QA»; панель из пяти — для денег и лицензий и по правилу панели на задачу; `/code-review` при ревью уровня 2 не зовём | `package.json`, `pnpm-lock.yaml`, воркфлоу, `deploy/`, `src/module.ts`, `docs/server/**` |

- **Ручной уровень** главнее автоматического: `tools/review-tier.sh --level N` или `REVIEW_TIER=N`; его же
  задаёт слово владельца («уровень 2», «панель», «без ревью») или строка «Уровень ревью: N» в описании PR.
  Вывод показывает оба: «вручную N, по путям M». Легенда уровней — `tools/review-tier.sh --levels`.
- Агент вправе **поднять** уровень сам (сомнение; правка выросла из рассуждения, а не из замера; в тексте
  цена или условия лицензии), **понизить** вправе только владелец: ручной уровень ниже автоматического
  печатает предупреждение. Пути с пометкой «слово владельца» — стоп до слова владельца.
- Ревью уровня 2 — двое проверяющих параллельно: «Безопасность» и «Инженер/QA» (QA — внутри роли
  инженера, мутаций не больше 3 на PR). В Codex Безопасность — `gpt-6.2-sol`, высокое усилие, Инженер/QA — `gpt-6.2-sol`, среднее; максимум усилия — никогда. Ревью проверяет образ, Dockerfile, ключи, порты, выкладку.
  Панель из пяти (Документация, Инженер, QA, Безопасность, CTO; в Codex Безопасность и CTO — `gpt-6.2-sol`, высокое усилие,
  остальные — `gpt-6.2-sol`, среднее) — если PR трогает деньги или лицензии, а также минимум раз на задачу перед последним PR, кроме задач только уровня 0.
- Повтор: после правок перепроверяет только нашедший замечание — продолжением того же агента, а не новым;
  полное ревью заново — только если PR переписан; серия связанных PR — одно ревью (двое или панель) на
  общий дифф.
- Находки чинятся в том же PR; отклонённая находка — с доводом и замером, а не молча. Отчёт —
  по-русски, коротко.

Если `/code-review` недоступен, сообщить владельцу и согласовать замену; не называть ручную проверку запуском скилла.

### Режим агентов: «экономия» и штатный

**Режим «экономия»** (с 14.11.2026, до слова владельца):

**Повод.** 14.11.2026 к 16:00 кончился недельный лимит токенов на все модели, и работа встала посреди
задач. Больше всего токенов ушло на то, что названо в правилах ниже, — цифры там же.

**Основная сессия** — та, где с вами разговаривает владелец. **Исполнитель** — сессия или агент
(субагент), который работает по заданию рядом с ней: пишет код и тексты, гоняет проверки. Проверяющие
ревью — не исполнители: их число задаёт уровень PR (правило 5).

1. **Один фоновый исполнитель.** Кроме основной сессии работает не больше одного исполнителя — одна
   фоновая сессия или один агент. Параллельные сессии шли по 3–3,6 тыс. сообщений каждая.
2. **Новые сессии и агентов запускают только по слову владельца.** Сессия, которую владелец сам попросил
   запустить, — в порядке. Чужую сессию останавливают, только спросив: она может работать по просьбе
   владельца.
3. **Исполнители — на Sonnet, усилие среднее.** Для ревью безопасности и CTO в согласованной Codex-панели — `gpt-6.2-sol`, высокое. Максимальное
   усилие — никогда. Один агент-исполнитель на Opus потратил 560 тыс. токенов.
4. **Проверки считают.** Мутаций — не больше 3 на PR (мутация — намеренная поломка кода, чтобы убедиться,
   что тест краснеет). Основная проверка репозитория в Linux — один прогон на PR; по ходу работы —
   точечные локальные запуски нужных тестов. На стенде — одна сборка за раз. Два агента, дорабатывавшие
   PR, сделали 38 и 63 мутации и потратили по 440–545 тыс. токенов.
5. **Ревью — по уровню PR.** Состав проверяющих, их модель и усилие, повтор — в таблице уровней и списке
   под ней выше. Одна панель из пяти стоила около 1,8 млн токенов.
6. **Узкие задания.** Исполнителю и проверяющему — файлы и строки, которые смотреть, а не «прочитай всё
   дерево». Отчёт — не больше 8 находок, коротко. Лишних прогонов — проверок, мутаций, агентов — нет.
7. **Основную сессию начинают заново каждое утро.** Контекст в 400 тыс. токенов и больше не тянут: каждый
   вызов перечитывает его целиком, а основная сессия на Opus с контекстом около 450 тыс. токенов платила
   за это на каждом вызове.
8. **Состояние сессий читают, а не будят.** Что делает сессия — в её событиях (`list_events`); каждое
   сообщение — новый ход сессии с перечитыванием её контекста. В цикле не опрашивают.
9. **Упёрлись в лимит — продолжают, а не начинают.** После сброса лимита — того же агента или ту же сессию
   сообщением; новых не запускают.

**Штатный режим** (возвращает владелец): Opus, высокое — деньги, лицензии, безопасность, установщик,
сложный дизайн; Sonnet — механика (ветки, тексты, снимки, чек-листы); низкое усилие — неприоритетное.

## Reports to the owner

Owner's rule (2026-12-07): the owner does not track numbers. In every report, question or merge request to the owner (in Russian):

- never a bare `#123`, PR number or SHA alone — always give the name of the thing in plain words first, then the number in brackets, e.g. «контраст меню в тёмной теме (PR #283)»;
- for each item: what it is about, what the visitor or developer sees before and after, why merge or not (risk, what breaks if not), what is needed from the owner;
- no jargon without a one-line explanation; short.

## Coordination with sibling repositories

The BX-SHEF family — this repository, [bx-shef/b24-js-sdk](https://github.com/bx-shef/b24-js-sdk) and [bx-shef/b24-icons](https://github.com/bx-shef/b24-icons) — coordinates **only through issues** (owner's rule, 2026-11-29; current plan — `docs/project-map.md`, audit parent — #304). The format is shared by the family (same rule in b24-icons and b24-js-sdk).

- **Reading** a sibling repository (code, issues, PRs, sites) is always fine; **writing** — only issues and issue comments.
- **Asking** a sibling: an issue in its repository (or a comment in an existing issue on the topic), in Russian. The first line is the marker
  `<!-- bx-shef:request from=bx-shef/b24-ui#<N> -->`
  (`#<N>` — the source issue here), then a checklist and a «Отчитаться» section saying where to report. Never push, open PRs or comment on PRs in a sibling repository.
- **Reporting back:** when done, the executor comments in the source issue named in the request with the marker
  `<!-- bx-shef:done from=bx-shef/<repo>#<номер исполненного issue> -->` and links to the PR/commit, then closes its own issue. Requests addressed to us (`bx-shef:request from=…` in an issue here) get the same treatment.
- **Watching:** check our requests at the start of work and before closing a plan item — no waiting loops. Search: `"bx-shef:request from=bx-shef/b24-ui" org:bx-shef`. The weekly scheduled check (`b24-ui: сверка с nuxt/ui v4 и запросы соседям`) summarises their status in the source issue.
- **Economy:** one issue per topic, no duplicate pings; batch questions instead of a comment per finding.

## Resources

- [Contribution Guide](https://b24-ui.bx-shef.by/raw/docs/getting-started/contribution.md)
- [Bitrix24 UI GitHub](https://github.com/bx-shef/b24-ui)
- Parent project: [bitrix24/b24ui](https://github.com/bitrix24/b24ui)
