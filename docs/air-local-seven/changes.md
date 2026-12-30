# Самостоятельные исправления

[Сравнение](README.md) · [Замеры](metrics.md)

## Экран 1 · v0 → v1

```diff
--- 1/v0/App.vue
+++ 1/v1/App.vue
@@ -48,3 +48,3 @@
           <B24DropdownMenu v-model:open="open" :items="units" :modal="false" :portal="false"
-            :content="{ side: 'top', sideOffset: 11, alignOffset: 4 }">
+            :content="{ side: 'top', sideOffset: 11, align: 'start', alignOffset: -25 }">
             <button type="button" class="unit">{{ draft.unit }}</button>
@@ -60,4 +60,4 @@
 .flow {min-height:100vh; background:#fff; border-left:3px solid #eef0f2; color:#333; font:14px/20px "Open Sans",sans-serif}
-ol {height:30px; overflow:hidden; display:flex; gap:17px; padding-left:24px; background:#f8fafb; font:600 13px/20px "Open Sans",sans-serif}
-li {margin-top:-7px; display:flex; gap:17px; align-items:flex-start; color:#727982}
+ol {height:30px; overflow:hidden; display:flex; gap:16px; padding-left:24px; background:#f8fafb; letter-spacing:-.18px; font:600 13px/20px "Open Sans",sans-serif}
+li {margin-top:-7px; display:flex; gap:16px; align-items:flex-start; color:#727982}
 li:first-child {color:#34373a}
@@ -67,5 +67,6 @@
 h1 {margin:0 4px 18px; font-weight:600}
-form>label,.caption {display:block; font:13px/17px Arial,sans-serif; color:#a2a8ae; margin-bottom:4px}
+form>label,.caption {display:block; font:13px/17px Arial,sans-serif; letter-spacing:-.09px; color:#a2a8ae; margin-bottom:4px}
 .field,.description,.number {width:100%; display:block}
 .field {margin-bottom:13px}
+.field :deep(input) {letter-spacing:-.42px}
 .description,.members {margin-bottom:27px}
@@ -73,6 +74,6 @@
 .flow :deep(textarea) {display:block; height:72px; min-height:72px; padding-top:7px; resize:vertical}
-.flow :deep(textarea::placeholder) {color:#b9bec4}
+.flow :deep(textarea::placeholder) {color:#b9bec4; letter-spacing:-.45px}
 .flow :deep(:is(input,textarea,button):focus-visible) {outline:2px solid #1696d8; outline-offset:1px}
 .members {border-radius:8px; height:auto; min-height:38px; padding:4px 5px; display:flex; align-items:center; gap:8px; flex-wrap:wrap}
-.chip {display:flex; align-items:center; height:28px; padding-left:13px; border-radius:5px; background:#dcf286; color:#545c64; font-size:13px}
+.chip {display:flex; align-items:center; height:28px; padding-left:13px; padding-right:3px; border-radius:5px; background:#dcf286; color:#545c64; font-size:13px}
 .chip button {width:24px; height:28px; color:#94a563}
@@ -84,6 +85,7 @@
 .unit {font-size:13px; line-height:19px; border-bottom:1px dashed; margin-bottom:4px}
-.duration :deep([role=menu]) {min-width:89px; width:89px; padding:10px 0; border:0; border-radius:18px; background:white; box-shadow:0 8px 20px #0003,0 0 6px #0000000a}
+.duration :deep([role=menu]) {min-width:89px; width:89px; padding:10px 0; border:0; border-radius:18px; background:white; box-shadow:0 8px 18px #0003,0 0 6px #0000000a}
 .duration :deep([data-slot=viewport]),.duration :deep([data-slot=group]) {padding:0; gap:0}
-.duration :deep([role=menuitem]) {padding:0 0 0 18px; height:36px; font:13px/20px "Open Sans",sans-serif; color:#333}
+.duration :deep([role=menuitem]) {margin:0; padding:0 0 0 18px; height:36px; font:13px/20px "Open Sans",sans-serif; color:#333}
 .weekends {margin:10px 0 0 2px; width:fit-content; border-bottom:1px solid #f0f1f2; padding-bottom:17px; gap:10px; align-items:center}
+.weekends :deep([data-slot=wrapper]) {margin:0}
 .weekends :deep([data-slot=label]) {font:15px/22px "Open Sans",sans-serif; color:#a2a8ae}
@@ -98,2 +100,3 @@
   .flow :deep(textarea) {height:104px}
+  .flow :deep(textarea::placeholder) {color:#717980; letter-spacing:normal}
   .unit,.add,.chip button,.duration :deep([role=menuitem]) {min-height:44px; min-width:44px}
```

## Экран 2 · v0 → v1

```diff
--- 2/v0/App.vue
+++ 2/v1/App.vue
@@ -1,2 +1,5 @@
 <script setup lang="ts">
+import { icons } from "@bxshefby/icons-json"
+import { addCollection } from "@iconify/vue"
+addCollection(icons)
 import { ref } from 'vue'
@@ -104,3 +107,3 @@
 section {display:grid; grid-template-rows:minmax(0,1fr) 56px; min-width:0}
-.viewport {overflow:auto; border-radius:3px; background:#eef2f3}
+.viewport {overflow:auto; margin-right:4px; box-shadow:4px 0 0 #bcbfc1;  border-radius:3px; background:#eef2f3}
 .viewport::-webkit-scrollbar {width:4px; height:4px}
@@ -111,7 +114,7 @@
 h2 {text-align:center; font-size:1.07em; font-weight:bold; line-height:1.3; border-bottom:0.24em solid #252525; margin-bottom:1.45em}
-.party {padding-left:1.7em; height:2.2em; display:flex; align-items:center; gap:1.75em}
+.party {padding-left:1.7em; height:2.2em; display:flex; align-items:center; gap:1.5em}
 .party i {width:24.75em; height:1.5em}
-table {width:102%; margin:2.94em 0 0 -.25em; border-collapse:collapse; text-align:center}
-td,th {border:1px solid #737373; font-weight:400; font-size:.94em; height:1.6em}
-th:nth-child(2) {width:54%}
+table {width:101.7%; margin:2.8em 0 0 -.25em; border-collapse:collapse; text-align:center}
+td,th {border:1px solid #737373; font-weight:400; font-size:.94em; height:1.58em}
+th:nth-child(2) {width:54.4%}
 .totals {display:flex; justify-content:flex-end; gap:7.25em; text-align:right; margin:2.5em -.8em 0 0}
@@ -122,3 +125,3 @@
 .details {padding-left:1.5em}
-.details>div {width:27em}
+.details>div {width:26em}
 .details>div:first-child {background:linear-gradient(90deg,transparent 10.5em,var(--mask) 10.5em); width:31em}
@@ -135,6 +138,6 @@
 .controls {color:#778387}
-.controls button {background:transparent; padding:0; width:24px; height:26px; min-width:0; border:0; color:#88969a; box-shadow:none}
+.controls button {background:transparent; padding:0 !important; display:grid; place-items:center; width:24px; height:26px; min-width:0; border:0; color:#88969a; box-shadow:none}
 .controls button:hover {background:white; color:#14679d}
 .controls button:focus-visible {outline:2px solid #1479bd}
-.controls svg {width:14px; height:14px}
+.controls svg {width:14px; height:14px; flex-shrink:0}
 aside {overflow:auto}
@@ -146,3 +149,3 @@
 .channels span {display:grid; place-items:center; width:18px; height:18px; color:white; background:#add7fa; border-radius:50%}
-.channels svg {width:14px; height:14px}
+.channels svg {width:14px; height:14px; flex-shrink:0}
 small {display:block; color:#d0d3d5}
```

## Экран 2 · v1 → v2

```diff
--- 2/v1/App.vue
+++ 2/v2/App.vue
@@ -113,6 +113,6 @@
 .paper i,.company {display:block; background:var(--mask)}
-h2 {text-align:center; font-size:1.07em; font-weight:bold; line-height:1.3; border-bottom:0.24em solid #252525; margin-bottom:1.45em}
+h2 {text-align:center; font-size:1.07em; font-weight:500; line-height:1.3; border-bottom:0.24em solid #252525; margin-bottom:1.45em}
 .party {padding-left:1.7em; height:2.2em; display:flex; align-items:center; gap:1.5em}
 .party i {width:24.75em; height:1.5em}
-table {width:101.7%; margin:2.8em 0 0 -.25em; border-collapse:collapse; text-align:center}
+table {width:101.4%; margin:2.8em 0 0 -.25em; border-collapse:collapse; text-align:center}
 td,th {border:1px solid #737373; font-weight:400; font-size:.94em; height:1.58em}
@@ -125,6 +125,6 @@
 .details {padding-left:1.5em}
-.details>div {width:26em}
+.details>div {width:25.5em}
 .details>div:first-child {background:linear-gradient(90deg,transparent 10.5em,var(--mask) 10.5em); width:31em}
 .details>div>div:nth-child(4) {margin-top:.9em}
-.signatures {margin-top:2.1em; margin-right:-2.3em}
+.signatures {margin-top:2.48em; margin-right:-2.3em}
 .signatures>div {display:flex; gap:1em; height:2em; align-items:end}
@@ -138,6 +138,6 @@
 .controls {color:#778387}
-.controls button {background:transparent; padding:0 !important; display:grid; place-items:center; width:24px; height:26px; min-width:0; border:0; color:#88969a; box-shadow:none}
+.controls button {background:transparent; padding:0 !important; --ui-btn-padding-left:0px; --ui-btn-padding-right:0px; --ui-btn-height:26px; display:grid; place-items:center; width:24px; height:26px; min-width:0; border:0; color:#88969a; box-shadow:none}
 .controls button:hover {background:white; color:#14679d}
 .controls button:focus-visible {outline:2px solid #1479bd}
-.controls svg {width:14px; height:14px; flex-shrink:0}
+.controls svg {width:16px; height:16px; flex-shrink:0}
 aside {overflow:auto}
```

## Экран 3 · v0 → v1

```diff
--- 3/v0/App.vue
+++ 3/v1/App.vue
@@ -2,2 +2,10 @@
 import { ref, nextTick } from 'vue'
+
+import { addIcon } from '@iconify/vue'
+import collection from '@bxshefby/icons-json/icons.json'
+
+const icons = ['main-document','main-info-circle','main-suitcase','outline-link','outline-cross-m','main-window-arrow','file-type-img','file-type-pdf','file-type-doc','outline-circle-minus','outline-circle-plus','outline-chevron-left-xs','outline-chevron-right-xs'] as const
+for (const name of icons) {
+  addIcon('bx24:'+name, {width:collection.width, height:collection.height, ...collection.icons[name]})
+}

@@ -89,6 +97,6 @@
 <style scoped>
-.portal{display:flex;min-height:100dvh;background:linear-gradient(#647e9c,#123357);border-top:3px solid #18295a;font:9px/1.25 Arial,sans-serif;color:#53585d;--mask:#d9dce1}
+.portal{display:flex;min-height:100dvh;background:linear-gradient(#647e9c,#123357);border-top:3px solid #18295a;font:8.8px/1.25 Arial,sans-serif;color:#53585d;--mask:#d9dce1}
 .rail{width:18px;flex:none;color:white;padding-top:11px}
 .rail>*{display:block;background:#3186ce;width:18px;height:23px;padding:5px 5px 5px 0;margin-bottom:4px}
-main{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:15px;border-radius:13px 0 0;padding:18px 1px 2px 15px;background:radial-gradient(circle at 49% 91%, transparent 145px,#acebc4 146px,#cbef9d 203px,transparent 204px),linear-gradient(105deg,transparent 69%,#dfefe4 69% 73%,transparent 73%) #eef2f3}
+main{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:15px;border-radius:13px 0 0;padding:18px 1px 2px 15px;background:radial-gradient(circle at 49% 90%, transparent 145px,#acebc4 146px,#cbef9d 203px,transparent 204px),linear-gradient(105deg,transparent 67%,#dfefe4 67% 71%,transparent 71%) #eef2f3}
 header,section,.sheet{border-radius:8px;background:white}
@@ -101,3 +109,3 @@
 .body{padding:9px 16px 16px}
-h2{font-size:13px;line-height:16px;color:#119cbc}
+h2{font-size:12.5px;line-height:16px;color:#119cbc}
 .notice{margin-top:7px;padding:7px 9px;display:flex;align-items:center;gap:4px;background:#e5f8ff;color:#147994;border-radius:6px;min-height:32px}
@@ -106,6 +114,6 @@
 .formats,.recent{display:grid;gap:7px}
-.formats{grid-template-columns:repeat(3,minmax(0,78px));margin-top:12px;font-size:8px;text-align:center}
+.formats{grid-template-columns:repeat(3,minmax(0,77px));margin-top:12px;font-size:8px;text-align:center}
 .formats>div,.recent button{border:1px solid #eff0f2;border-radius:4px;box-shadow:0 1px 4px #23395208}
 .formats>div{display:flex;align-items:center;flex-direction:column;min-height:77px;padding:13px 0 5px}
-.formats span{font-size:25px;margin-bottom:12px}
+.formats svg{font-size:25px;margin-bottom:12px}
 small{font-size:7px;color:#888}
@@ -122,3 +130,3 @@
 footer{border-top:1px solid #eee;padding-top:12px}
-footer .next{background:#37c4ef;color:white;border-radius:18px;min-width:90px;height:32px;padding:0 12px;font:700 8px Arial;text-transform:uppercase}
+footer .next{background:#37c4ef;color:white;border-radius:18px;width:90px;min-width:90px;height:32px;padding:0 12px;font:700 8px Arial;text-transform:uppercase}
 .summary{margin:18px 0;font-size:14px}
@@ -129,3 +137,3 @@
 .tools>span{background:white;height:24px;width:83px;border-radius:13px;margin-right:auto;justify-content:space-around;box-shadow:0 1px 3px #0001}
-.tools span span,.tools button{color:#a0a9af;font-size:14px}
+.tools span svg,.tools button{color:#a0a9af;font-size:14px}
 .tools button{padding:2px}
```

## Экран 3 · v1 → v2

```diff
--- 3/v1/App.vue
+++ 3/v2/App.vue
@@ -73,3 +73,3 @@
                 <button class="more" :aria-expanded="expanded" @click="expanded=!expanded">{{ expanded?'Свернуть':'Показать ещё' }}</button>
-                <footer><B24Button type="button" class="next" color="air-primary" label="Продолжить" @click="changeStep(true)" /></footer>
+                <footer><B24Button type="button" class="next" color="air-primary" @click="changeStep(true)"><span class="caption">Продолжить</span></B24Button></footer>
               </template>
@@ -130,3 +130,5 @@
 footer{border-top:1px solid #eee;padding-top:12px}
-footer .next{background:#37c4ef;color:white;border-radius:18px;width:90px;min-width:90px;height:32px;padding:0 12px;font:700 8px Arial;text-transform:uppercase}
+footer .next{background:#37c4ef;color:white;border-radius:18px;width:90px;min-width:90px;height:32px;padding:0!important;justify-content:center!important;font:700 8px Arial;text-transform:uppercase}
+.caption{flex:none;white-space:nowrap}
+.formats>div:first-child svg{filter:grayscale(1);opacity:.65}
 .summary{margin:18px 0;font-size:14px}
```

## Экран 4 · v0 → v1

```diff
--- 4/v0/App.vue
+++ 4/v1/App.vue
@@ -3,2 +3,3 @@

+const closeOptions = { size: 'md', 'aria-label': 'Закрыть' } as const
 const open = ref(true)
@@ -24,3 +25,3 @@
         description="Сотрудник не сможет войти в Битрикс24, но все его задачи, переписка и файлы сохранятся"
-        :close="{ 'aria-label': 'Закрыть' }"
+        :close="closeOptions"
         :confirm="{ warning: true, actions: [
@@ -31,9 +32,9 @@
         :b24ui="{
-          content: 'md:w-full md:max-w-[786px] md:max-h-dvh! md:rounded-[18px]',
-          header: 'min-h-0 py-3.5 pr-6',
-          title: 'text-[17px] font-semibold leading-6',
-          body: 'text-[15px] leading-[24.4px] text-[#262626]',
-          risk: 'mt-5 gap-4 pt-4 pb-[14px] border-[#e8d8d6] text-[#262626]',
-          footer: 'gap-3 md:flex-nowrap md:pb-[23px]',
-          confirm: 'bg-[#007bff]! hover:bg-[#0069da]! rounded-[10px] min-h-[46px]!',
+          content: 'md:w-full md:max-w-[786px] md:max-h-dvh! md:rounded-[18px] bg-[linear-gradient(160deg,#ffd4d2,white_35%)]!',
+          overlay: 'bg-[#36354b]!', header: 'min-h-0 py-3.5 pr-6',
+          title: 'text-[17px] font-semibold! font-[Open_Sans,Arial,sans-serif]! leading-6',
+          body: 'text-[14px] leading-[24.4px] text-[#262626]',
+          risk: 'mt-[21px] gap-4 pt-4 pb-[14px] border-[#e8d8d6] text-[#262626]',
+          footer: 'gap-3 md:flex-nowrap md:pb-[23px] [&_[data-slot=baseLine]]:px-2! [&_[data-slot=labelInner]]:text-[15px]! [&_[data-slot=labelInner]]:font-semibold! [&_[data-slot=alternative]]:md:w-[305px] [&_[data-slot=cancel]]:md:w-[70px] [&_[data-slot=cancel]_[data-slot=labelInner]]:text-[14px]!',
+          confirm: 'md:w-[299px] bg-[#007bff]! hover:bg-[#0069da]! rounded-[10px] min-h-[46px]!',
           cancel: 'text-[#858b91]! rounded-[10px] min-h-[46px]!'
```

## Экран 4 · v1 → v2

```diff
--- 4/v1/App.vue
+++ 4/v2/App.vue
@@ -34,6 +34,6 @@
           overlay: 'bg-[#36354b]!', header: 'min-h-0 py-3.5 pr-6',
-          title: 'text-[17px] font-semibold! font-[Open_Sans,Arial,sans-serif]! leading-6',
+          title: 'text-[16.5px] font-medium! font-[family-name:Open_Sans,Arial,sans-serif]! leading-6',
           body: 'text-[14px] leading-[24.4px] text-[#262626]',
           risk: 'mt-[21px] gap-4 pt-4 pb-[14px] border-[#e8d8d6] text-[#262626]',
-          footer: 'gap-3 md:flex-nowrap md:pb-[23px] [&_[data-slot=baseLine]]:px-2! [&_[data-slot=labelInner]]:text-[15px]! [&_[data-slot=labelInner]]:font-semibold! [&_[data-slot=alternative]]:md:w-[305px] [&_[data-slot=cancel]]:md:w-[70px] [&_[data-slot=cancel]_[data-slot=labelInner]]:text-[14px]!',
+          footer: 'gap-3 md:flex-nowrap md:pb-[23px] [&_[data-slot=baseLine]]:px-0! [&_[data-slot=labelInner]]:text-[14.5px]! [&_[data-slot=labelInner]]:font-[family-name:Open_Sans,Arial,sans-serif]! [&_[data-slot=labelInner]]:font-[600]! [&_[data-slot=alternative]]:md:w-[305px] [&_[data-slot=cancel]]:md:w-[70px] [&_[data-slot=cancel]_[data-slot=labelInner]]:text-[13px]!',
           confirm: 'md:w-[299px] bg-[#007bff]! hover:bg-[#0069da]! rounded-[10px] min-h-[46px]!',
```

## Экран 5 · v0 → v1

```diff
--- 5/v0/App.vue
+++ 5/v1/App.vue
@@ -41,3 +41,3 @@
             <button type="button" aria-label="Скопировать ссылку" class="copy" @click="copyLink">
-              <B24Icon name="i-bx24-main-link-bold" />
+              <B24Icon name="i-bx24-outline-link" />
             </button>
@@ -90,3 +90,3 @@
 <style scoped>
-main { background:#272450; min-height:100dvh; color:#333; }
+main { background:#282359; min-height:100dvh; color:#333; }
 article { max-width:390px; margin:auto; background:#f9fafc; border-radius:11px; overflow:hidden; }
@@ -94,3 +94,3 @@
 .top { display:flex; align-items:flex-start; gap:7px; }
-h1 { flex:1; font:500 15px/16px Arial,sans-serif; color:#111; overflow-wrap:anywhere; }
+h1 { flex:1; font:500 15px/16px Arial,sans-serif; color:#111; -webkit-text-stroke:.24px; overflow-wrap:anywhere; }
 button { display:grid; place-items:center; width:26px; height:28px; font-size:20px; color:#111; }
@@ -99,4 +99,4 @@
 .rate { margin-top:6px; background:#e0f0b5; color:#617b16; border-radius:10px; text-align:center; font:9px/18px Arial,sans-serif; width:39px; }
-header p { margin-top:4px; font:13px/18px Arial,sans-serif; color:#545e6a; overflow-wrap:anywhere; }
-.tabs { padding:11px 18px 8px; gap:12px; min-height:202px; }
+header p { margin-top:4px; font:13px/18px Arial,sans-serif; letter-spacing:-.1px; color:#545e6a; overflow-wrap:anywhere; }
+.tabs { padding:11px 18px 6px; gap:12px; min-height:202px; }
 .tabs :deep(.rail) { border:0; background:#eef2f3; border-radius:6px; gap:4px; padding:2px; }
@@ -106,5 +106,7 @@
 .empty { text-align:center; padding-left:9px; font:13px/18px "Open Sans",sans-serif; }
-.empty h2 { display:flex; align-items:center; gap:8px; margin:0 11px; font:12px/17px Arial,sans-serif; color:#545e6a; }
+.empty h2 { display:flex; align-items:center; gap:8px; margin:0 11px; position:relative; top:1px; font:12px/17px Arial,sans-serif; color:#545e6a; }
 .empty h2::before,.empty h2::after { content:''; flex:1; height:1px; background:#c8c9cb; }
-svg { margin:10px auto 2px; }
+.empty svg { margin:11px auto 3px; }
+.top :deep(svg) { margin:0; width:21px; height:21px; stroke:currentColor; stroke-width:0.45; }
+.empty p { letter-spacing:.15px; }
 .papers { filter:drop-shadow(0 3px 4px #6ba7b74d); }
```

## Экран 5 · v1 → v2

```diff
--- 5/v1/App.vue
+++ 5/v2/App.vue
@@ -41,3 +41,5 @@
             <button type="button" aria-label="Скопировать ссылку" class="copy" @click="copyLink">
-              <B24Icon name="i-bx24-outline-link" />
+              <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke-linecap="round">
+                <path d="M9 6 11 4a3.5 3.5 0 0 1 5 5l-2 2a3.5 3.5 0 0 1-5 0M11 14l-2 2a3.5 3.5 0 0 1-5-5l2-2a3.5 3.5 0 0 1 5 0" />
+              </svg>
             </button>
@@ -97,3 +99,3 @@
 button:hover { background:#eef2f3; border-radius:6px; }
-.copy { color:#828b95; margin-right:6px; }
+.copy { color:#828b95; margin-right:7px; }
 .rate { margin-top:6px; background:#e0f0b5; color:#617b16; border-radius:10px; text-align:center; font:9px/18px Arial,sans-serif; width:39px; }
@@ -109,3 +111,4 @@
 .empty svg { margin:11px auto 3px; }
-.top :deep(svg) { margin:0; width:21px; height:21px; stroke:currentColor; stroke-width:0.45; }
+.top :deep(svg) { margin:0; width:21px; height:21px; stroke:currentColor; stroke-width:0.75; }
+.top .copy svg { width:19px; height:19px; stroke-width:2.15; }
 .empty p { letter-spacing:.15px; }
```
