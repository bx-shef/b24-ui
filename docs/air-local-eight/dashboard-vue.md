# Изменения [dashboard-vue](https://github.com/bx-shef/b24-ui-template-dashboard-vue/tree/dc8bff9271a85720a213e1437e0935a4b7dff096)

[Сравнение](README.md) · [Как повторить](replay.md)

```diff
--- a/src/pages/customers.vue
+++ b/src/pages/customers.vue
@@ -8,7 +8,7 @@
 import B24DropdownMenu from '@bxshefby/b24ui-nuxt/components/DropdownMenu.vue'
 import B24Checkbox from '@bxshefby/b24ui-nuxt/components/Checkbox.vue'

-import { useTemplateRef, h, ref, computed, watch } from 'vue'
+import { type ComputedRef, nextTick, useTemplateRef, h, ref, computed, watch } from 'vue'
 import { upperFirst } from 'scule'
 import type { TableColumn } from '@bxshefby/b24ui-nuxt/components/Table.vue'
 import { getPaginationRowModel, type Row } from '@tanstack/table-core'
@@ -48,7 +48,7 @@
   table.value?.tableApi.resetRowSelection(true)
 }
 const columnVisibility = ref()
-const rowSelection = ref({ 1: true })
+const rowSelection = ref({})

 function getRowItems(
   row: Row<User>,
@@ -118,7 +118,7 @@
       h(B24Checkbox, {
         modelValue: row.getIsSelected(),
         'onUpdate:modelValue': (value: unknown) => row.toggleSelected(!!value),
-        'aria-label': 'Выбрать строку',
+        'aria-label': `Выбрать: ${row.original.name}`,
       }),
   },
   {
@@ -136,7 +136,6 @@
         }),
         h('div', undefined, [
           h('p', { class: 'font-medium text-highlighted' }, row.original.name),
-          h('p', { class: '' }, `@${row.original.name}`),
         ]),
       ])
     },
@@ -248,6 +247,18 @@
   },
 })

+const searchBox = useTemplateRef<HTMLDivElement>('searchBox')
+const noMatches: ComputedRef<boolean> = computed<boolean>(() => table.value?.tableApi?.getFilteredRowModel().rows.length === 0)
+
+async function resetFilters() {
+  statusFilter.value = 'all'
+  await nextTick()
+  email.value = ''
+  table.value?.tableApi?.setPageIndex(0)
+  await nextTick()
+  searchBox.value?.querySelector('input')?.focus()
+}
+
 const pagination = ref({
   pageIndex: 0,
   pageSize: 10,
@@ -255,7 +266,7 @@
 </script>

 <template>
-  <B24DashboardPanel id="customers">
+  <B24DashboardPanel class="min-h-0" id="customers">
     <template #header>
       <B24DashboardNavbar title="Клиенты">
         <template #leading>
@@ -269,12 +280,13 @@
     </template>

     <template #body>
-      <div class="flex flex-wrap items-center justify-between gap-1.5">
+      <div ref="searchBox" class="flex flex-wrap items-center justify-between gap-2 max-sm:px-3">
         <B24Input
           v-model="email"
-          class="max-w-sm"
+          class="w-full sm:max-w-sm"
+          aria-label="Электронная почта клиента"
           icon="i-bx24-outline-search"
-          placeholder="Найти по адресу…"
+          placeholder="Найти по эл. почте…"
         />

         <div class="flex flex-wrap items-center gap-1.5">
@@ -346,31 +358,42 @@
         </div>
       </div>

-      <B24Table
-        ref="table"
-        v-model:column-filters="columnFilters"
-        v-model:column-visibility="columnVisibility"
-        v-model:row-selection="rowSelection"
-        v-model:pagination="pagination"
-        :get-row-id="(row: User) => String(row.id)"
-        :pagination-options="{
-          getPaginationRowModel: getPaginationRowModel(),
-        }"
-        class="shrink-0"
-        :data="data ?? []"
-        :columns="columns"
-        :b24ui="{
-          base: 'table-fixed border-separate border-spacing-0',
-          thead: '[&>tr]:bg-elevated/50 [&>tr]:after:content-none',
-          tbody: '[&>tr]:last:[&>td]:border-b-0',
-          th: 'py-2 first:rounded-l-lg last:rounded-r-lg border-y border-(--ui-color-base-3) first:border-l last:border-r',
-          td: 'border-b border-(--ui-color-base-3)',
-          separator: 'h-0',
-        }"
-      />
+      <div v-if="noMatches" class="flex flex-col items-center gap-3 px-4 py-10 text-center">
+        <div role="status">
+          <p class="font-semibold text-highlighted">{{ data.length ? 'Клиенты не найдены' : 'Клиентов пока нет' }}</p>
+          <p class="mt-1 text-sm text-muted">{{ data.length ? 'Измените адрес или статус подписки.' : 'Добавьте первого клиента кнопкой «Новый клиент».' }}</p>
+        </div>
+        <B24Button v-if="data.length" label="Сбросить фильтры" color="air-secondary" @click="resetFilters" />
+      </div>
+
+      <div v-show="!noMatches" class="min-w-0 shrink-0">
+        <B24Table
+          ref="table"
+          v-model:column-filters="columnFilters"
+          v-model:column-visibility="columnVisibility"
+          v-model:row-selection="rowSelection"
+          v-model:pagination="pagination"
+          :get-row-id="(row: User) => String(row.id)"
+          :pagination-options="{
+            getPaginationRowModel: getPaginationRowModel(),
+          }"
+          class="shrink-0"
+          :data="data ?? []"
+          :columns="columns"
+          :b24ui="{
+            base: 'table-fixed border-separate border-spacing-0',
+            thead: '[&>tr]:bg-elevated/50 [&>tr]:after:content-none',
+            tbody: '[&>tr]:last:[&>td]:border-b-0',
+            th: 'last:sticky last:right-0 last:bg-default last:z-10 py-2 first:rounded-l-lg last:rounded-r-lg border-y border-(--ui-color-base-3) first:border-l last:border-r',
+            td: 'last:sticky last:right-0 last:bg-default last:z-10 border-b border-(--ui-color-base-3)',
+            separator: 'h-0',
+          }"
+        />
+      </div>

       <div
-        class="flex items-center justify-between gap-3 border-t border-default pt-4 mt-auto"
+        v-if="!noMatches"
+        class="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-default py-4 max-sm:px-3"
       >
         <div class="text-sm text-muted">
           {{
--- a/src/pages/index.vue
+++ b/src/pages/index.vue
@@ -37,7 +37,7 @@
 </script>

 <template>
-  <B24DashboardPanel id="home">
+  <B24DashboardPanel class="min-h-0" id="home">
     <template #header>
       <B24DashboardNavbar title="Обзор" :b24ui="{ right: 'gap-3' }">
         <template #leading>
--- a/src/components/NotificationsSlideover.vue
+++ b/src/components/NotificationsSlideover.vue
@@ -1,20 +1,28 @@
 <script setup lang="ts">
+import { computed, ref } from 'vue'
 import { useDashboard } from '../composables/useDashboard'

 import { notifications } from '../composables/useWorkspace'
 const relativeTime = new Intl.RelativeTimeFormat('ru', { numeric: 'auto' })

 const { isNotificationsSlideoverOpen } = useDashboard()
+const unreadOnly = ref(false)
+const entries = computed(() => unreadOnly.value ? notifications.filter(item => item.unread) : notifications)
 </script>

 <template>
   <B24Slideover v-model:open="isNotificationsSlideoverOpen" title="Уведомления">
     <template #body>
+      <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-default pb-3">
+        <B24Button type="button" :color="unreadOnly ? 'air-primary' : 'air-secondary'" :aria-pressed="unreadOnly" label="Только непрочитанные" @click="unreadOnly = !unreadOnly" />
+        <span role="status" class="text-sm text-muted">{{ entries.length }} из {{ notifications.length }}</span>
+      </div>
       <RouterLink
-        v-for="notification in notifications"
+        v-for="notification in entries"
         :key="notification.id"
         to="/inbox"
-        class="px-3 py-2.5 rounded-md hover:bg-elevated/50 flex items-center gap-3 relative -mx-3 first:-mt-3 last:-mb-3"
+        :aria-label="[notification.unread ? 'Непрочитано' : 'Прочитано', notification.sender.name, notification.body, 'Открыть входящие'].join('. ')"
+        class="px-3 py-2.5 rounded-md hover:bg-elevated/50 flex items-center gap-3 relative -mx-3 focus-visible:ring-2 focus-visible:ring-primary"
         @click="isNotificationsSlideoverOpen = false"
       >
         <B24Chip color="air-primary-alert" :show="!!notification.unread" inset>
@@ -25,8 +33,8 @@
           />
         </B24Chip>

-        <div class="text-sm flex-1">
-          <p class="flex items-center justify-between">
+        <div class="min-w-0 flex-1 text-sm">
+          <p class="flex flex-wrap items-center justify-between gap-x-2">
             <span class="text-highlighted font-medium">{{
               notification.sender.name
             }}</span>
@@ -45,9 +53,10 @@
             />
           </p>

-          <p class="text-dimmed">
+          <p class="break-words text-highlighted">
             {{ notification.body }}
           </p>
+          <span v-if="notification.unread" class="text-xs font-medium text-highlighted">Непрочитано</span>
         </div>
       </RouterLink>
     </template>
```
