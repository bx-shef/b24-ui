# Правки относительно общих черновиков

[Сравнение](metrics.md) · [Исходники до правок](../air-stage-5/initial.md)

Файлы для проверки в отдельной копии. В библиотеку эти изменения не включены. Каждый итоговый diff дан относительно старта.

## A

```diff
--- a/Call.vue
+++ b/Call.vue
@@ -69,0 +70,8 @@
+@media(min-width:680px){
+#score>p:first-child{max-width:450px}
+.criteria{margin-top:10px}
+.summary{margin-top:17px}
+}
+.criteria summary::after{content:'⌄';float:right;color:#888}
+.spark{background:radial-gradient(circle at center,#19beff,#a540da 45%,transparent 68%);height:47px;line-height:47px}
+.report footer{font-size:11px;padding-top:5px}
--- a/Catalog.vue
+++ b/Catalog.vue
@@ -64,0 +65,5 @@
+.catalog article{background:radial-gradient(ellipse at 95% 70%,#edfafa,transparent 55%),linear-gradient(165deg,#fff 12%,#eff7fc 55%,#f3f2ff)}
+.catalog footer button{height:34px;font-weight:600}
+.catalog header strong{letter-spacing:-.45px}
+.message{font-size:14px;line-height:20px}
+@media(max-width:480px){.catalog footer{flex-wrap:wrap;justify-content:center;padding-block:8px}}
--- a/Delete.vue
+++ b/Delete.vue
@@ -31,0 +32,8 @@
+.deletion [data-slot=title]{font-size:18px;font-weight:500}
+.deletion [data-slot=description]{font-size:13px;line-height:20px}
+.deletion [data-slot=footer] button:first-child{background:#007df6;font-weight:600}
+@media(min-width:440px){
+.deletion [data-slot=title],.deletion [data-slot=description]{position:relative;left:9px;top:9px;max-width:370px}
+.deletion [data-slot=close]{top:10px;right:10px}
+}
+@media(max-width:439px){.deletion [data-slot=footer]{padding-top:16px}}
--- a/Offices.vue
+++ b/Offices.vue
@@ -66,0 +67,8 @@
+.office-root [data-slot=message] button{padding-inline:10px;font-size:15px;font-weight:600}
+@media(min-width:860px){
+.office-root [data-slot=title]{font-size:24px}
+.office-root [data-slot=body]{margin-top:40px}
+.benefit{margin-bottom:38px}
+.benefit p{margin-top:8px}
+.office-art{transform:translate(-4px,12px)}
+}
--- a/Rules.vue
+++ b/Rules.vue
@@ -72,0 +73,11 @@
+.rules section h2{display:flex;align-items:center;gap:6px;line-height:24px}
+.rules section h2>*{color:#228efe;width:22px;height:22px}
+.rule>div{color:#30343b}
+@media(min-width:760px){
+.rules section{padding-top:24px}
+.rules section>p{margin-bottom:22px}
+.rule{gap:14px;padding-inline:16px}
+.rule>div{min-height:132px}
+.rule>div [data-slot=body]{padding:20px 16px}
+.rule>button>*{width:20px;height:20px}
+}
```

## B

```diff
--- a/Call.vue
+++ b/Call.vue
@@ -69,0 +70,9 @@
+.report nav button:first-child{padding-inline:2px;letter-spacing:-.25px}
+.report nav button:first-child :deep([data-slot=label]),.report nav button:first-child :deep([data-slot=labelInner]){padding:0;font-size:12px;overflow:visible;white-space:nowrap}
+.report nav>*{font-size:12.5px}
+@media(min-width:680px){
+.report h1{letter-spacing:-1px}
+#score>p{max-width:450px;font-size:15px;position:relative;top:-6px}
+.criteria{margin-top:10px}
+.criteria>div{font-size:15px}
+}
--- a/Catalog.vue
+++ b/Catalog.vue
@@ -64,0 +65,6 @@
+.catalog header strong{font-size:19.5px}
+.catalog .message{font-size:14.4px;line-height:20px}
+.catalog footer button{font-weight:500;padding-inline:6px;letter-spacing:-.25px}
+@media(max-width:600px){.catalog footer>span{font-size:12px;white-space:normal;overflow-wrap:anywhere}.catalog footer button{flex-shrink:0}}
+.catalog article{background:linear-gradient(155deg,#fff,#f4f9fe 48%,#eefaf9)}
+
--- a/Delete.vue
+++ b/Delete.vue
@@ -31,0 +32,4 @@
+.deletion [data-slot=title]{font-size:18px!important;font-weight:500!important;transform:translate(9px,10px)}
+.deletion [data-slot=description]{margin-inline:9px;line-height:20px;position:relative;top:8px}
+.deletion [data-slot=footer] button:first-child{background:#007cff;font-weight:600}
+@media(max-width:420px){.deletion [data-slot=footer]{padding-top:22px}}
--- a/Offices.vue
+++ b/Offices.vue
@@ -66,0 +67,9 @@
+.office-root [data-slot=message] button{padding-inline:10px;font-weight:600}
+@media(min-width:860px){
+.office-root [data-slot=title]{font-size:24px!important;line-height:28px}
+.office-art{transform:translate(-4px,14px)}
+.office-root [data-slot=body]{position:relative;top:7px}
+.benefit>div{padding-top:9px}
+.benefit p{margin-top:8px;font-size:14.5px}
+.office-root [data-slot=message] button{margin-top:34px}
+}
--- a/Rules.vue
+++ b/Rules.vue
@@ -72,0 +73,14 @@
+.rules section h2{display:flex;gap:8px;align-items:center;line-height:28px}
+.rules section h2>*{width:20px;color:#008cff}
+.edit-title button[aria-label="Подтвердить"]{background:#007cff;color:white}
+@media(min-width:760px){
+.rules section{padding-top:24px}
+.rules section>p{margin-bottom:16px;font-size:14px}
+.rule>div{min-height:130px;border-radius:20px}
+.rule>button{width:30px;display:grid;place-items:center}
+.rule>button>*{width:20px;height:20px}
+.rule h3{font-size:17px}
+.rule [data-slot=body]{padding:19px 17px}
+.rule p{line-height:19px}
+}
+@media(max-width:759px){.rules [data-slot=footer] button:first-child{width:100%}}
```
