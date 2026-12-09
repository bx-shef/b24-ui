// Песочница /play/: собственных примеров оверлеев в ней нет (один App.vue с формой).
// Подставляем через hash REPL три канонических вызова и меряем их в iframe предпросмотра.
const { chromium } = require('playwright'); const zlib = require('zlib'); const fs = require('fs'); const path = require('path');
const measure = require('./measure.js'); const ROOT = path.resolve(__dirname, '..');
const code = `<script setup lang="ts">
import { ref } from 'vue'
const name = ref('')
</script>
<template>
  <div class="p-4 flex flex-wrap gap-2">
    <B24Modal title="Новый клиент" description="Форма в body, кнопки в footer">
      <B24Button label="modal-footer" />
      <template #body>
        <B24FormField label="Имя"><B24Input v-model="name" class="w-full" /></B24FormField>
      </template>
      <template #footer>
        <B24Button label="Создать" color="air-primary" />
        <B24Button label="Отмена" color="air-tertiary-no-accent" />
      </template>
    </B24Modal>
    <B24Modal title="Новый клиент" description="Форма и кнопки в body">
      <B24Button label="modal-body" />
      <template #body>
        <B24FormField label="Имя"><B24Input v-model="name" class="w-full" /></B24FormField>
        <div class="flex justify-end gap-2 mt-4">
          <B24Button label="Отмена" color="air-tertiary-no-accent" />
          <B24Button label="Создать" color="air-primary" />
        </div>
      </template>
    </B24Modal>
    <B24Modal title="Длинная форма" description="20 полей, кнопки в footer">
      <B24Button label="modal-long-footer" />
      <template #body>
        <div class="space-y-4"><B24FormField v-for="i in 20" :key="i" :label="'Поле ' + i"><B24Input class="w-full" /></B24FormField></div>
      </template>
      <template #footer>
        <B24Button label="Создать" color="air-primary" />
        <B24Button label="Отмена" color="air-tertiary-no-accent" />
      </template>
    </B24Modal>
    <B24Modal title="Длинная форма" description="20 полей, кнопки в body">
      <B24Button label="modal-long-body" />
      <template #body>
        <div class="space-y-4"><B24FormField v-for="i in 20" :key="i" :label="'Поле ' + i"><B24Input class="w-full" /></B24FormField>
        <div class="flex justify-end gap-2"><B24Button label="Отмена" color="air-tertiary-no-accent" /><B24Button label="Создать" color="air-primary" /></div></div>
      </template>
    </B24Modal>
    <B24Slideover title="Длинная форма" description="20 полей, кнопки в footer">
      <B24Button label="slideover-long-footer" />
      <template #body><div class="space-y-4"><B24FormField v-for="i in 30" :key="i" :label="'Поле ' + i"><B24Input class="w-full" /></B24FormField></div></template>
      <template #footer>
        <B24Button label="Сохранить" color="air-primary" />
        <B24Button label="Отмена" color="air-tertiary-no-accent" />
      </template>
    </B24Slideover>
    <B24Drawer title="Длинная форма" description="30 полей, кнопки в footer">
      <B24Button label="drawer-long-footer" />
      <template #body><div class="space-y-4"><B24FormField v-for="i in 30" :key="i" :label="'Поле ' + i"><B24Input class="w-full" /></B24FormField></div></template>
      <template #footer>
        <B24Button label="Сохранить" color="air-primary" />
        <B24Button label="Отмена" color="air-tertiary-no-accent" />
      </template>
    </B24Drawer>
    <B24Slideover title="Карточка" description="Кнопки в footer">
      <B24Button label="slideover-footer" />
      <template #body><B24FormField label="Имя"><B24Input v-model="name" class="w-full" /></B24FormField></template>
      <template #footer>
        <B24Button label="Сохранить" color="air-primary" />
        <B24Button label="Отмена" color="air-tertiary-no-accent" />
      </template>
    </B24Slideover>
    <B24Drawer title="Шторка" description="Кнопки в footer">
      <B24Button label="drawer-footer" />
      <template #body><B24FormField label="Имя"><B24Input v-model="name" class="w-full" /></B24FormField></template>
      <template #footer>
        <B24Button label="Сохранить" color="air-primary" />
        <B24Button label="Отмена" color="air-tertiary-no-accent" />
      </template>
    </B24Drawer>
  </div>
</template>`;
(async () => {
  const hash = '#' + zlib.deflateSync(Buffer.from(JSON.stringify({ 'App.vue': code })), { level: 9 }).toString('base64');
  const b = await chromium.launch(); const res = [];
  for (const [vpw, theme] of [[1440, 'light'], [1440, 'dark'], [800, 'light']]) {
    const ctx = await b.newContext({ viewport: { width: vpw, height: 900 }, colorScheme: theme, locale: 'ru-RU' }); const p = await ctx.newPage();
    await p.goto('https://b24-ui.bx-shef.by/play/' + hash, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(8000);
    const getFr = () => p.frames().find(f => f !== p.mainFrame());
    for (const id of ['modal-footer', 'modal-body', 'slideover-footer', 'drawer-footer', 'modal-long-footer', 'modal-long-body', 'slideover-long-footer', 'drawer-long-footer']) {
      const rec = { id: 'play-' + id, product: 'b24-ui play', component: id.split('-')[0], type: 'form', url: 'https://b24-ui.bx-shef.by/play/', vp: 'p' + vpw, w: vpw, h: 900, theme };
      try {
        await getFr().getByRole('button', { name: id, exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(900);
        const m = await getFr().evaluate(measure); if (!m) throw new Error('no dialog'); Object.assign(rec, m);
        rec.shot = `shots/play-${id}__p${vpw}-${theme}.png`; const el = await p.$('iframe'); await el.screenshot({ path: path.join(ROOT, rec.shot) });
        console.log('ok', vpw, theme, id, m.scroll.inner.map(x => x.slot).join(','), m.placement, JSON.stringify(m.dialog.rect), m.actions && m.actions.toDialogBottom);
        await getFr().locator('body').press('Escape').catch(() => {}); await p.waitForTimeout(900); if (await getFr().locator('[role=dialog]').count()) { await p.reload({ waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(8000); }
      } catch (e) { rec.error = e.message.split('\n')[0]; console.log('ERR', theme, id, rec.error); }
      res.push(rec);
    }
    if (theme === 'light') await p.screenshot({ path: path.join(ROOT, 'shots/_play-page.png') });
    await ctx.close();
  }
  fs.writeFileSync(path.join(ROOT, 'data/play.json'), JSON.stringify(res, null, 1)); await b.close();
})();
