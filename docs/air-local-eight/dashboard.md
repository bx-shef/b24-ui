# Изменения [dashboard](https://github.com/bx-shef/b24-ui-template-dashboard/tree/51309107544e689ada945e802d489d4d8d81759e)

[Сравнение](README.md) · [Как повторить](replay.md)

```diff
--- a/app/pages/settings.vue
+++ b/app/pages/settings.vue
@@ -27,7 +27,7 @@
 </script>

 <template>
-  <B24DashboardPanel id="settings" :b24ui="{ body: 'lg:py-6' }">
+  <B24DashboardPanel class="min-h-0" id="settings" :b24ui="{ body: 'lg:py-6' }">
     <template #header>
       <B24DashboardNavbar title="Настройки">
         <template #leading>
@@ -47,7 +47,7 @@
     </template>

     <template #body>
-      <div class="flex flex-col gap-4 sm:gap-6 lg:gap-12 w-full min-w-0 max-w-3xl">
+      <div class="flex flex-col gap-4 sm:gap-6 lg:gap-12 w-full min-w-0 max-w-3xl has-[form#settings]:min-h-0 has-[form#settings]:flex-1">
         <NuxtPage />
       </div>
     </template>
--- a/app/pages/settings/index.vue
+++ b/app/pages/settings/index.vue
@@ -1,7 +1,7 @@
 <script setup lang="ts">
 import { useLocalStorage } from '@vueuse/core'
 import * as z from 'zod'
-import type { FormSubmitEvent } from '@bxshefby/b24ui-nuxt'
+import type { FormErrorEvent, FormSubmitEvent } from '@bxshefby/b24ui-nuxt'

 const fileRef = ref<HTMLInputElement>()

@@ -52,6 +52,18 @@
   reader.readAsDataURL(image)
 }

+function onInvalid(event: FormErrorEvent) {
+  const first = event.errors[0]
+  if (!first?.name) return
+  const name = first.name
+  // In 3.2.0 the form unlocks inputs after emitting the error.
+  requestAnimationFrame(() => {
+    const field = document.querySelector<HTMLElement>(`form#settings [name="${CSS.escape(name)}"]`)
+    field?.focus({ preventScroll: true })
+    field?.scrollIntoView({ block: 'center' })
+  })
+}
+
 function onFileClick() {
   fileRef.value?.click()
 }
@@ -60,108 +72,119 @@
 <template>
   <B24Form
     id="settings"
+    class="flex min-h-0 flex-1 flex-col"
     :schema="profileSchema"
     :state="profile"
     @submit="onSubmit"
+    @error="onInvalid"
   >
-    <B24PageCard
-      title="Профиль"
-      description="Этот профиль видят коллеги."
-      variant="plain"
-      orientation="horizontal"
-      class="mb-4"
-    >
+    <div class="min-h-0 flex-1 overflow-y-auto">
+      <B24PageCard
+        title="Профиль"
+        description="Этот профиль видят коллеги."
+        variant="plain"
+        orientation="horizontal"
+        class="mb-4"
+      />
+
+      <B24PageCard variant="outline-no-accent">
+        <B24FormField
+          name="name"
+          label="Имя"
+          description="Отображается в счетах и письмах клиентам."
+          required
+          :b24ui="{ container: 'max-sm:w-full sm:w-64' }"
+          class="flex max-sm:flex-col justify-between items-start gap-4"
+        >
+          <B24Input
+            class="w-full"
+            v-model="profile.name"
+            autocomplete="off"
+          />
+        </B24FormField>
+        <B24Separator />
+        <B24FormField
+          name="email"
+          label="Эл. почта"
+          description="Адрес для входа, чеков и новостей."
+          required
+          :b24ui="{ container: 'max-sm:w-full sm:w-64' }"
+          class="flex max-sm:flex-col justify-between items-start gap-4"
+        >
+          <B24Input
+            class="w-full"
+            v-model="profile.email"
+            type="email"
+            autocomplete="off"
+          />
+        </B24FormField>
+        <B24Separator />
+        <B24FormField
+          name="username"
+          label="Логин"
+          description="Ваш логин для входа и ссылки на профиль."
+          required
+          :b24ui="{ container: 'max-sm:w-full sm:w-64' }"
+          class="flex max-sm:flex-col justify-between items-start gap-4"
+        >
+          <B24Input
+            class="w-full"
+            v-model="profile.username"
+            autocomplete="off"
+          />
+        </B24FormField>
+        <B24Separator />
+        <B24FormField
+          name="avatar"
+          label="Фото"
+          description="JPG, GIF или PNG до 1 МБ."
+          class="flex max-sm:flex-col justify-between sm:items-center gap-4"
+        >
+          <div class="flex flex-wrap items-center gap-3">
+            <B24Avatar
+              :src="profile.avatar"
+              :alt="profile.name"
+              size="lg"
+            />
+            <B24Button
+              label="Выбрать"
+              color="air-tertiary-no-accent"
+              @click="onFileClick"
+            />
+            <input
+              ref="fileRef"
+              type="file"
+              class="hidden"
+              accept=".jpg, .jpeg, .png, .gif"
+              @change="onFileChange"
+            >
+          </div>
+        </B24FormField>
+        <B24Separator />
+        <B24FormField
+          name="bio"
+          label="О себе"
+          description="Кратко расскажите о себе."
+          class="flex max-sm:flex-col justify-between items-start gap-4"
+          :b24ui="{ container: 'w-full' }"
+        >
+          <B24Textarea
+            v-model="profile.bio"
+            :rows="5"
+            autoresize
+            class="w-full"
+          />
+        </B24FormField>
+      </B24PageCard>
+    </div>
+    <div class="shrink-0 flex justify-end border-t border-default bg-default py-3 max-sm:px-4">
       <B24Button
         form="settings"
         label="Сохранить изменения"
         color="air-primary"
         type="submit"
-        class="w-fit lg:ms-auto"
+        class="w-full sm:w-fit"
       />
-    </B24PageCard>
-
-    <B24PageCard variant="outline-no-accent">
-      <B24FormField
-        name="name"
-        label="Имя"
-        description="Отображается в счетах и письмах клиентам."
-        required
-        class="flex max-sm:flex-col justify-between items-start gap-4"
-      >
-        <B24Input
-          v-model="profile.name"
-          autocomplete="off"
-        />
-      </B24FormField>
-      <B24Separator />
-      <B24FormField
-        name="email"
-        label="Эл. почта"
-        description="Адрес для входа, чеков и новостей."
-        required
-        class="flex max-sm:flex-col justify-between items-start gap-4"
-      >
-        <B24Input
-          v-model="profile.email"
-          type="email"
-          autocomplete="off"
-        />
-      </B24FormField>
-      <B24Separator />
-      <B24FormField
-        name="username"
-        label="Логин"
-        description="Ваш логин для входа и ссылки на профиль."
-        required
-        class="flex max-sm:flex-col justify-between items-start gap-4"
-      >
-        <B24Input
-          v-model="profile.username"
-          autocomplete="off"
-        />
-      </B24FormField>
-      <B24Separator />
-      <B24FormField
-        name="avatar"
-        label="Фото"
-        description="JPG, GIF или PNG до 1 МБ."
-        class="flex max-sm:flex-col justify-between sm:items-center gap-4"
-      >
-        <div class="flex flex-wrap items-center gap-3">
-          <B24Avatar
-            :src="profile.avatar"
-            :alt="profile.name"
-            size="lg"
-          />
-          <B24Button
-            label="Выбрать"
-            color="air-tertiary-no-accent"
-            @click="onFileClick"
-          />
-          <input
-            ref="fileRef"
-            type="file"
-            class="hidden"
-            accept=".jpg, .jpeg, .png, .gif"
-            @change="onFileChange"
-          >
-        </div>
-      </B24FormField>
-      <B24Separator />
-      <B24FormField
-        name="bio"
-        label="О себе"
-        description="Кратко расскажите о себе."
-        class="flex max-sm:flex-col justify-between items-start gap-4"
-        :b24ui="{ container: 'w-full' }"
-      >
-        <B24Textarea
-          v-model="profile.bio"
-          :rows="5"
-          autoresize
-          class="w-full"
-        />
-      </B24FormField>
-    </B24PageCard>
+    </div>
   </B24Form>
 </template>
--- a/app/components/inbox/InboxList.vue
+++ b/app/components/inbox/InboxList.vue
@@ -1,4 +1,5 @@
 <script setup lang="ts">
+import { formatInboxDate } from "~/utils/report-time"
 import type { Mail } from '~/types'

 const props = defineProps<{
```
