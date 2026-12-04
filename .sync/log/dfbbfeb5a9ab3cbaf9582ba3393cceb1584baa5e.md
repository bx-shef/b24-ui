# Port: chore(deps): migrate AI SDK to v7 (#6636)

**Upstream:** `dfbbfeb5a9ab3cbaf9582ba3393cceb1584baa5e` (nuxt/ui)
**Decision:** port, частично (partial) — перенесено позже тремя коммитами;
запись пересмотрена 2026-11-30 (bx-shef/b24-ui#159)
**b24ui:** `e5c7e658` (#425, зависимости), `fd8b9dec` (примеры в документации),
`8351f143` (#34, чат сайта на v7)

## Что сделал апстрим

Переход на AI SDK v7:

- зависимости: `ai` ^6 → ^7, `@ai-sdk/anthropic` ^3 → ^4, `@ai-sdk/gateway`
  ^3 → ^4, `@ai-sdk/mcp` ^1 → ^2, `@ai-sdk/vue` ^3 → ^4 (корень, docs,
  playground, lockfile); в корневом `package.json` — необязательный peer
  `ai: ^6 || ^7`;
- клиент docs и playground: `new Chat({...})` → `useChat()`;
- серверные маршруты: `system` → `instructions`, `stepCountIs` →
  `isStepCount`, `.toUIMessageStreamResponse()` → `toUIMessageStream()` +
  `createUIMessageStreamResponse()`, `.toTextStreamResponse()` →
  `createTextStreamResponse()`, `onFinish` → `onEnd`, новые id моделей;
- тексты docs (chat, chat-prompt, editor, руководство миграции, блог) и
  справочник навыка. В `src/runtime` изменений нет.

## Почему раньше было skip

При обработке (2026-07-03, #238, `a2c59cf0`) переход отложили: мажорные версии,
модуль `bx-assistant` только у нас (на `@ai-sdk/vue` + `streamText`), рантайм
`src/` импортирует типы из `ai`, патч апстрима было не скачать. Запись `skip`
была верна на тот день.

## Что есть сейчас (сверено по коду)

| часть апстрима | у нас | где |
|---|---|---|
| `ai` ^7, `@ai-sdk/vue` ^4 | да: каталог `pnpm-workspace.yaml` — `ai: ^7.0.179`, `'@ai-sdk/vue': ^4.0.179` | `e5c7e658` (#425, 2026-08-18) поднял `ai` ^6.0.214 → ^7.0.66 и `@ai-sdk/vue` ^3 → ^4; потом каталог `92244b7f` (#602) |
| примеры AI SDK в docs на v7 (`instructions`, `toUIMessageStream` + `createUIMessageStreamResponse`, `isStepCount`, `onEnd`, `useChat()`) | да: `docs/content/docs/2.components/chat.md`, `chat-prompt.md`, `chat-reasoning.md` | `fd8b9dec` (2026-09-25, #635) |
| клиент чата `useChat()` вместо `new Chat()` | да: `docs/app/components/chat/Chat.vue` — `useChat as useAIChat` из `@ai-sdk/vue` | `8351f143` (#34, чат на DeepSeek) |
| серверный маршрут на v7 | да: `docs/server/api/ai.post.ts` — `isStepCount`, `createAgentUIStreamResponse` | `8351f143` (#34) |
| `@ai-sdk/anthropic`, `@ai-sdk/gateway`, `@ai-sdk/mcp` | n/a: у нас провайдер DeepSeek (`@ai-sdk/deepseek` ^3), шлюза и MCP-клиента нет | — |
| модуль `bx-assistant` | n/a: снят `8b08f7de` (2026-09-24) | — |
| чат и автодополнение в playgrounds, блог, `new Chat` в руководстве миграции | n/a: этих страниц у нас нет | — |
| необязательный peer `ai: ^6 \|\| ^7` | **нет**: `ai` у нас только в `devDependencies` (типы для `src/`); расхождение записано в `.sync/dep-parity.json` (`$note`: «`ai` is a peer there and a devDependency here») | — |

Поиск, которым это проверено:

    git log -G"ai: \^[67]" -- pnpm-workspace.yaml   # каталог с ^7 с первого дня (92244b7f)
    git log -G'"ai": "\^7'                           # переход ^6 → ^7 — e5c7e658
    git log -S"isStepCount"                          # fd8b9dec, 8351f143
    grep -rn "new Chat(" docs/content docs/app       # пусто

## Решение

`port`, частично. Весь смысл коммита — AI SDK v7 в зависимостях, примерах и
коде чата — у нас есть. Не взят один кусок: peer `ai` в корневом
`package.json`. Он не перенесён намеренно (форма зависимостей у нас своя), и
переносить его в этой записи не нужно; если понадобится — отдельной задачей с
проверкой `pnpm install --frozen-lockfile` и `test/utils/peer-dependencies.spec.ts`.

`b24ui_sha` — `e5c7e658`, коммит, который перевёл зависимости; два остальных
названы выше. `pr` остаётся `238` — PR, в котором запись сделана впервые.
