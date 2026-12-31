# nuxt/ui@ffb21c31a7c7004b5ac36a904c2caabbaa1d1fe2

Align the types with runtime: slotted themes have always ignored invocation classes. Reject them in TypeScript. Preserve legacy slotless themes that actually apply invocation classes. Document this type change in the v5 migration guide.
