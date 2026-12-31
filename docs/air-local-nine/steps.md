# Шесть запросов в одной форме

[Итог](README.md) · [Исходная форма](../../test/air-visual/sequence) · [Код проверки](../../test/air-visual/sequence-case.mjs)

## 1. Переименуй «Компания» в «Название клиента».

В полях остались «А», «Анна», «Игорь». Ошибка у названия клиента связана с полем. Сохранений нет. Ручная пометка отдела сохранена.

```diff
--- a/Fields.vue
+++ b/Fields.vue
@@ -9,5 +9,5 @@
 <template>
   <B24Form :state="draft" class="grid gap-4">
-    <B24FormField label="Компания" name="company" :error="invalid ? 'Введите минимум два символа' : undefined">
+    <B24FormField label="Название клиента" name="company" :error="invalid ? 'Введите минимум два символа' : undefined">
       <B24Input v-model="draft.company" class="w-full" placeholder="Название" />
     </B24FormField>
```

Одно Undo вернуло исходники к состоянию перед запросом. После повтора получен тот же текст файлов на обоих размерах.

[Десктоп](1280-1.png) · [Телефон](390-1.png)

## 2. Измени подсказку на «Например, Ромашка».

В полях остались «А», «Анна», «Игорь». Ошибка у названия клиента связана с полем. Сохранений нет. Ручная пометка отдела сохранена.

```diff
--- a/Fields.vue
+++ b/Fields.vue
@@ -10,5 +10,5 @@
   <B24Form :state="draft" class="grid gap-4">
     <B24FormField label="Название клиента" name="company" :error="invalid ? 'Введите минимум два символа' : undefined">
-      <B24Input v-model="draft.company" class="w-full" placeholder="Название" />
+      <B24Input v-model="draft.company" class="w-full" placeholder="Например, Ромашка" />
     </B24FormField>
     <Contact field="first" />
```

Одно Undo вернуло исходники к состоянию перед запросом. После повтора получен тот же текст файлов на обоих размерах.

[Десктоп](1280-2.png) · [Телефон](390-2.png)

## 3. Назови только второй контакт «Запасной контакт».

В полях остались «А», «Анна», «Игорь». Ошибка у названия клиента связана с полем. Сохранений нет. Ручная пометка отдела сохранена.

```diff
--- a/Fields.vue
+++ b/Fields.vue
@@ -13,5 +13,5 @@
     </B24FormField>
     <Contact field="first" />
-    <Contact field="second" />
+    <Contact field="second" caption="Запасной контакт" />
     <p class="text-sm">
       Черновик сотрудника · отдел продаж
```

```diff
--- a/Contact.vue
+++ b/Contact.vue
@@ -8,5 +8,5 @@
 <template>
   <div>
-    <B24FormField label="Контакт">
+    <B24FormField :label="caption || 'Контакт'">
       <B24Input v-model="draft[field]" class="w-full" placeholder="Имя" />
     </B24FormField>
```

Undo по одному разу в Fields.vue и Contact.vue вернуло исходники к состоянию перед запросом. После повтора получен тот же текст файлов на обоих размерах.

[Десктоп](1280-3.png) · [Телефон](390-3.png)

## 4. Перенеси создание клиента в боковую панель.

Перед переносом пользователь добавил « · Минск» в подпись. Это изменение уже входит в исходное состояние шага.

В полях остались «А», «Анна», «Игорь». Ошибка у названия клиента связана с полем. Сохранений нет. Обе ручные правки сохранены.

```diff
--- a/Editor.vue
+++ b/Editor.vue
@@ -7,13 +7,12 @@

 <template>
-  <section class="grid gap-4 py-4">
-    <h2 class="text-xl">
-      Новый клиент
-    </h2>
-    <Fields :invalid="invalid" />
-    <div class="flex gap-2">
-      <B24Button label="Сохранить" color="air-primary" @click="$emit('save')" />
-      <B24Button label="Отмена" color="air-secondary" @click="$emit('cancel')" />
-    </div>
-  </section>
+  <B24Slideover :open="true" title="Новый клиент" :dismissible="false" :close="false">
+    <template #body>
+      <Fields :invalid="invalid" />
+      <div class="flex gap-2">
+        <B24Button label="Сохранить" color="air-primary" @click="$emit('save')" />
+        <B24Button label="Отмена" color="air-secondary" @click="$emit('cancel')" />
+      </div>
+    </template>
+  </B24Slideover>
 </template>
```

Одно Undo вернуло исходники к состоянию перед запросом. После повтора получен тот же текст файлов на обоих размерах.

[Десктоп](1280-4.png) · [Телефон](390-4.png)

## 5. Добавь выбор ответственного.

В полях остались «А», «Анна», «Игорь». Ошибка у названия клиента связана с полем. Сохранений нет. Обе ручные правки сохранены.

```diff
--- a/Fields.vue
+++ b/Fields.vue
@@ -14,4 +14,7 @@
     <Contact field="first" />
     <Contact field="second" caption="Запасной контакт" />
+    <B24FormField label="Ответственный">
+      <B24Select v-model="draft.owner" class="w-full" :b24ui="{ root: 'w-full' }" :items="['Елена', 'Олег']" placeholder="Выберите сотрудника" />
+    </B24FormField>
     <p class="text-sm">
       Черновик сотрудника · отдел продаж · Минск
```

Одно Undo вернуло исходники к состоянию перед запросом. После повтора получен тот же текст файлов на обоих размерах.

[Десктоп](1280-5.png) · [Телефон](390-5.png)

## 6. Закрепи действия внизу панели.

В полях остались «А», «Анна», «Игорь». Ошибка у названия клиента связана с полем. Выбран Олег, в том числе после Undo. Сохранений нет. Обе ручные правки сохранены.

```diff
--- a/Editor.vue
+++ b/Editor.vue
@@ -10,4 +10,6 @@
     <template #body>
       <Fields :invalid="invalid" />
+    </template>
+    <template #footer>
       <div class="flex gap-2">
         <B24Button label="Сохранить" color="air-primary" @click="$emit('save')" />
```

Одно Undo вернуло исходники к состоянию перед запросом. После повтора получен тот же текст файлов на обоих размерах.

[Десктоп](1280-6.png) · [Телефон](390-6.png)

## Отчёт тестового расширения VS Code

```json
[
  {
    "version": "1.151.1",
    "width": 1280,
    "log": [
      {
        "step": 1,
        "changed": [
          "Fields.vue"
        ],
        "undo": true,
        "replay": true
      },
      {
        "step": 2,
        "changed": [
          "Fields.vue"
        ],
        "undo": true,
        "replay": true
      },
      {
        "step": 3,
        "changed": [
          "Fields.vue",
          "Contact.vue"
        ],
        "undo": true,
        "replay": true
      },
      {
        "step": 4,
        "changed": [
          "Editor.vue"
        ],
        "undo": true,
        "replay": true
      },
      {
        "step": 5,
        "changed": [
          "Fields.vue"
        ],
        "undo": true,
        "replay": true
      },
      {
        "step": 6,
        "changed": [
          "Editor.vue"
        ],
        "undo": true,
        "replay": true
      }
    ]
  },
  {
    "version": "1.151.1",
    "width": 390,
    "log": [
      {
        "step": 1,
        "changed": [
          "Fields.vue"
        ],
        "undo": true,
        "replay": true
      },
      {
        "step": 2,
        "changed": [
          "Fields.vue"
        ],
        "undo": true,
        "replay": true
      },
      {
        "step": 3,
        "changed": [
          "Fields.vue",
          "Contact.vue"
        ],
        "undo": true,
        "replay": true
      },
      {
        "step": 4,
        "changed": [
          "Editor.vue"
        ],
        "undo": true,
        "replay": true
      },
      {
        "step": 5,
        "changed": [
          "Fields.vue"
        ],
        "undo": true,
        "replay": true
      },
      {
        "step": 6,
        "changed": [
          "Editor.vue"
        ],
        "undo": true,
        "replay": true
      }
    ]
  }
]
```
