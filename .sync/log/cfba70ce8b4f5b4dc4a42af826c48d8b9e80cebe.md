# Port: fix(Avatar): keep emoji whole in initials from alt (#7500)

**Upstream:** `cfba70ce8b4f5b4dc4a42af826c48d8b9e80cebe` (nuxt/ui)
**Decision:** port

## Upstream change
The initials fallback took `charAt(0)` of each word and `substring(0, 2)`, both UTF-16 based, so a word starting with an
emoji produced half a surrogate pair (`�`). It now takes the first code point of each word and cuts by code points.

## b24ui
Ported on top of our fallback, which additionally strips `+ - * ) ( } ] [ {` from `alt` before splitting; that
`replace` is kept. Case `with alt starting a word with an emoji` (`Bitrix24 👋` → `B👋`); the `-vue` snapshot is generated,
the nuxt one is mirrored by hand (identical markup, not run locally). Restoring the old expression fails the case.

## Verify
`npx vitest run --project vue test/components/Avatar.spec.ts` — 40 passed.
