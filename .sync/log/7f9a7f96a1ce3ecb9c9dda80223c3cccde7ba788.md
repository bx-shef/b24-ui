# Port: test(NavigationMenu): dispatch the trailing click through test utils (#7549)

**Upstream:** `7f9a7f96a1ce3ecb9c9dda80223c3cccde7ba788` (nuxt/ui)
**Decision:** port (test only)

## Upstream change
The "toggles a horizontal item with `to` from its trailing area" case no longer builds a `MouseEvent` by hand and
awaits `nextTick`; it listens for the click on the wrapper root and dispatches it with `wrapper.trigger('click')`
(which awaits the re-render itself), then asserts `defaultPrevented` on the captured event.

## b24ui
Same case, same markup, ported 1:1; the now unused `nextTick` import is dropped. No `src/` change, no snapshots.

## Verify
`npx vitest run --project vue test/components/NavigationMenu` — 33 passed.
