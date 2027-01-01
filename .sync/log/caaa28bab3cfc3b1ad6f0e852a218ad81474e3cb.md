# nuxt/ui@caaa28bab3cfc3b1ad6f0e852a218ad81474e3cb

В обоих проектах тестирования уже вызван enableAutoUnmount(afterEach) через test/nuxt/setup.ts и test/utils/setup.ts. Повторный вызов в test/components/Toast.spec.ts был бы дублированием глобального механизма Vue Test Utils.
