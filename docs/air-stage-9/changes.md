# Изменения в screenshot-to-code

[Отчёт](README.md)

````diff
diff --git a/air-preview/.gitignore b/air-preview/.gitignore
new file mode 100644
index 0000000..d2f6de8
--- /dev/null
+++ b/air-preview/.gitignore
@@ -0,0 +1,2 @@
+/local/
+/.session-*/
diff --git a/air-preview/Buttons.vue b/air-preview/Buttons.vue
new file mode 100644
index 0000000..e2f72a9
--- /dev/null
+++ b/air-preview/Buttons.vue
@@ -0,0 +1,33 @@
+<script setup lang="ts">
+import { ref } from 'vue'
+const name = ref('')
+const result = ref('')
+</script>
+
+<template>
+  <B24App>
+    <main>
+      <h1>Карточка компании</h1>
+      <label>Компания
+        <B24Input v-model="name" placeholder="Название компании" />
+      </label>
+      <div class="row">
+        <strong>Реквизиты</strong>
+        <B24Button label="Сохранить" color="air-primary" @click="result = 'Реквизиты · ' + name" />
+      </div>
+      <div class="row">
+        <strong>Контакты</strong>
+        <B24Button label="Сохранить" color="air-primary" @click="result = 'Контакты · ' + name" />
+      </div>
+      <output>{{ result }}</output>
+    </main>
+  </B24App>
+</template>
+
+<style scoped>
+main { max-width: 540px; margin: 32px auto; background: white; padding: 22px; border-radius: 20px }
+h1 { font-size: 22px; font-weight: 600; margin-bottom: 20px }
+label { display: grid; gap: 6px; margin-bottom: 18px }
+.row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; padding: 16px 0; border-top: 1px solid #e1e7ec }
+output { color: #206552 }
+</style>
diff --git a/air-preview/Editing.md b/air-preview/Editing.md
new file mode 100644
index 0000000..fe663e4
--- /dev/null
+++ b/air-preview/Editing.md
@@ -0,0 +1,22 @@
+# Select a B24Button in a local Vue preview
+
+Run from air-preview in a clean checkout with Node 22.12+ and npm. Only use reviewed local code. Vite runs on the host at http://127.0.0.1:5199 with hot updates. Do not expose this server, use a tunnel or load untrusted generated files. This separate development tool does not run inside the stage 8 container.
+
+```sh
+npm ci --ignore-scripts --no-audit --no-fund
+mkdir local
+cp Buttons.vue local/App.vue
+node edit.mjs
+```
+
+Fill the company name. Click «Выбрать кнопку», then the second «Сохранить». Ask your local coding agent to read local/selection.json and the corresponding line of local/App.vue. The ticket is specific to that selection. The agent should run the following in another terminal with the current ticket and requested text, using argument arrays for arbitrary input.
+
+```sh
+node propose.mjs <ticket> "Сохранить контакты"
+```
+
+Replace the placeholder with the actual UUID. Review the old and new label. «Отмена» or Escape discards the proposal. «Применить» updates the file. Confirm the handlers still work. Restart after external edits. Use one tab, one editor and one proposal at a time. Keep a backup. A change between the final read and rename cannot be excluded.
+
+Only static literal labels on self-closing B24Button in local/App.vue are supported. A temporary copy has identifiers derived from source revision and UTF-16 offset. The agent receives no form values in the selection file. The CLI validates the current selection and prepares a proposal. The local server validates it again before writing. Vue template hot updates normally retain state. Script, style, structural edits and arbitrary components are out of scope.
+
+Run node --test target.test.mjs for parser checks. For browser checks use a separate disposable checkout initialized exactly as above. With the server running and local/App.vue identical to Buttons.vue run CHROME_PATH=/usr/bin/chromium node check.mjs 390. This test modifies the fixture and simulates an external edit. Stop the server, restore the fixture and repeat with 1280. See local/*.png for evidence.
diff --git a/air-preview/check.mjs b/air-preview/check.mjs
new file mode 100644
index 0000000..7a991f8
--- /dev/null
+++ b/air-preview/check.mjs
@@ -0,0 +1,108 @@
+import { chromium } from "playwright-core";
+import { readFileSync, writeFileSync } from "node:fs";
+import { execFileSync } from "node:child_process";
+import assert from "node:assert/strict";
+
+const source = () => readFileSync("local/App.vue", "utf8");
+const original = readFileSync("Buttons.vue", "utf8");
+assert.equal(source(), original);
+const width = Number(process.argv[2] || 1280);
+const browser = await chromium.launch({
+  executablePath: process.env.CHROME_PATH,
+});
+try {
+  const page = await browser.newPage({
+    viewport: { width, height: 844 },
+    isMobile: width < 600,
+    hasTouch: width < 600,
+  });
+  page.setDefaultTimeout(12000);
+  page.on("pageerror", (e) => console.error(e.message));
+  await page.goto("http://127.0.0.1:5199/");
+  const button = (name) => page.getByRole("button", { name, exact: true });
+  const save = button("Сохранить");
+  const status = page.locator("output");
+  const input = page.locator("input");
+  const company = "Ромашка";
+  await input.fill(company);
+  await save.first().click();
+  await page.getByText("Реквизиты · " + company).waitFor();
+  const check = async () => {
+    assert.equal(await input.inputValue(), company);
+    assert.equal(await status.innerText(), "Реквизиты · " + company);
+    assert.ok(
+      await page.evaluate(
+        () => document.documentElement.scrollWidth <= innerWidth,
+      ),
+    );
+  };
+  await page.evaluate(() => {
+    const b = document.querySelector("[data-air-id]");
+    const c = b.cloneNode(true);
+    c.id = "duplicate";
+    c.hidden = true;
+    b.after(c);
+  });
+  await button("Выбрать кнопку").click();
+  await save.first().click();
+  await page.getByText("Нет однозначной статической подписи").waitFor();
+  assert.equal(source(), original);
+  await page.evaluate(() => document.querySelector("#duplicate").remove());
+  await check();
+  const shot = (name) =>
+    page.screenshot({ path: "local/" + width + "-" + name + ".png" });
+  const label = "Сохранить контакты";
+  for (const action of ["Отмена", "Применить"]) {
+    await button("Выбрать кнопку").click();
+    await save.nth(1).click();
+    await page.getByText("Ожидается предложение агента").waitFor();
+    const selected = JSON.parse(readFileSync("local/selection.json", "utf8"));
+    assert.equal(selected.line, 20);
+    execFileSync(process.execPath, ["propose.mjs", selected.ticket, label]);
+    await button("Применить").waitFor();
+    assert.equal(source(), original);
+    await check();
+    await shot("diff");
+    await button(action).click();
+    if (action === "Отмена") {
+      await page.getByText("Правка отменена").waitFor();
+      assert.equal(source(), original);
+      await check();
+      await shot("cancel");
+    }
+  }
+  await button(label).waitFor();
+  await check();
+  assert.equal(await save.count(), 1);
+  assert.equal(
+    source(),
+    original.replace(
+      'label="Сохранить" color="air-primary" @click="result = \'Контакты',
+      'label="' + label + '" color="air-primary" @click="result = \'Контакты',
+    ),
+  );
+  await shot("apply");
+  await button(label).click();
+  assert.equal(await status.innerText(), "Контакты · " + company);
+  await shot("action");
+  await save.click();
+  await check();
+  await button("Выбрать кнопку").click();
+  await button(label).click();
+  await page.getByText("Ожидается предложение агента").waitFor();
+  const ticket = JSON.parse(
+    readFileSync("local/selection.json", "utf8"),
+  ).ticket;
+  execFileSync(process.execPath, ["propose.mjs", ticket, "Обновить"]);
+  await button("Применить").waitFor();
+  const manual = source() + "\n<!-- manual -->\n";
+  writeFileSync("local/App.vue", manual);
+  await button("Применить").click();
+  await page.getByText("Файл изменился. Запись отменена.").waitFor();
+  assert.equal(source(), manual);
+  await check();
+  await shot("stale");
+  console.log(width, "PASS");
+} finally {
+  await browser.close();
+}
diff --git a/air-preview/edit.mjs b/air-preview/edit.mjs
new file mode 100644
index 0000000..40a2be2
--- /dev/null
+++ b/air-preview/edit.mjs
@@ -0,0 +1,130 @@
+// Local, reviewed source only. Never handle uploaded code here.
+import { createServer } from "vite";
+import vue from "@vitejs/plugin-vue";
+import ui from "@bxshefby/b24ui-nuxt/vite";
+import { randomUUID } from "node:crypto";
+import {
+  copyFileSync,
+  mkdirSync,
+  mkdtempSync,
+  readFileSync,
+  writeFileSync,
+  renameSync,
+  rmSync,
+  lstatSync,
+} from "node:fs";
+import { resolve } from "node:path";
+import { inspect, patch } from "./target.mjs";
+
+const file = "local/App.vue";
+function read() {
+  if (!lstatSync(file).isFile()) throw Error("Нужен локальный App.vue");
+  return readFileSync(file, "utf8");
+}
+let source = read();
+const root = mkdtempSync(resolve(".session-"));
+process.once("SIGTERM", () => process.exit(0));
+process.once("SIGINT", () => process.exit(0));
+process.on("exit", () => rmSync(root, { recursive: true, force: true }));
+mkdirSync(root + "/src");
+copyFileSync("index.html", root + "/index.html");
+copyFileSync("picker.js", root + "/src/picker.js");
+writeFileSync(
+  root + "/src/base.css",
+  readFileSync("base.css", "utf8").replace(
+    "../node_modules",
+    "../../node_modules",
+  ),
+);
+writeFileSync(
+  root + "/src/main.ts",
+  readFileSync("main.ts", "utf8") + '\nimport "./picker"\n',
+);
+const component = root + "/src/App.vue";
+writeFileSync(component, inspect(source).preview);
+const secret = randomUUID();
+const server = await createServer({
+  root,
+  configFile: false,
+  envDir: false,
+  publicDir: false,
+  define: { __AIR_TOKEN__: JSON.stringify(secret) },
+  plugins: [vue(), ui({ dts: false, colorModeInitialValue: "light" })],
+  server: {
+    host: "127.0.0.1",
+    port: 5199,
+    strictPort: true,
+    cors: false,
+    fs: { allow: [root, resolve("node_modules")] },
+  },
+});
+let active;
+function reset() {
+  active = undefined;
+  for (const path of ["selection", "proposal"])
+    rmSync("local/" + path + ".json", { force: true });
+}
+reset();
+server.ws.on("air:edit", (msg, client) => {
+  if (msg?.secret !== secret) return;
+  const send = (data) => client.send("air:result", data);
+  try {
+    if (msg.action === "select") {
+      if (read() !== source)
+        throw Error("Файл изменился. Перезапустите просмотр.");
+      const target = inspect(source).targets.get(msg.id);
+      if (!target) throw Error("Нет однозначного соответствия");
+      reset();
+      const selected = { ...target, ticket: randomUUID() };
+      active = { client, selected };
+      writeFileSync("local/selection.json", JSON.stringify(selected, null, 2), {
+        flag: "wx",
+        mode: 0o600,
+      });
+      return send(selected);
+    }
+    if (
+      !active ||
+      client !== active.client ||
+      active.selected.ticket !== msg.ticket
+    )
+      throw Error("Выберите кнопку заново");
+    if (msg.action === "cancel") {
+      reset();
+      return send({ message: "Правка отменена" });
+    }
+    if (msg.action === "apply" && active.label && msg.label === active.label) {
+      const next = patch(source, active.selected.id, active.label);
+      const preview = inspect(next).preview;
+      if (read() !== source) throw Error("Файл изменился. Запись отменена.");
+      const tmp = file + "." + randomUUID();
+      writeFileSync(tmp, next, { flag: "wx", mode: lstatSync(file).mode });
+      renameSync(tmp, file);
+      source = next;
+      reset();
+      writeFileSync(component, preview);
+      return send({ message: "Подпись изменена в App.vue" });
+    }
+  } catch (error) {
+    if (active?.client === client) reset();
+    send({ message: error.message });
+  }
+});
+setInterval(() => {
+  if (!active || active.label) return;
+  try {
+    const p = JSON.parse(readFileSync("local/proposal.json", "utf8"));
+    if (p.ticket !== active.selected.ticket) return;
+    patch(read(), active.selected.id, p.label);
+    active.label = p.label;
+    active.client.send("air:result", { ...active.selected, proposal: p.label });
+  } catch (error) {
+    if (error.code === "ENOENT" && error.path === "local/proposal.json") return;
+    active.client.send("air:result", {
+      message: "Проверьте файл и выберите кнопку заново",
+    });
+    reset();
+  }
+}, 300);
+await server.listen();
+server.printUrls();
diff --git a/air-preview/picker.js b/air-preview/picker.js
new file mode 100644
index 0000000..d206060
--- /dev/null
+++ b/air-preview/picker.js
@@ -0,0 +1,91 @@
+const hot = import.meta.hot;
+const panel = document.createElement("aside");
+panel.id = "air-editor";
+panel.innerHTML = `<style>
+body{background:#eef5fc}
+[data-air-id][data-selected]{outline:3px solid #087bea;outline-offset:3px}
+#air-editor{max-width:540px;margin:20px auto;padding:18px;border:1px solid #ccddea;border-radius:18px;background:white;font:15px/1.5 system-ui}
+#air-editor button{border-radius:10px;padding:8px 14px;background:#edf2f8;margin:6px 6px 0 0}
+#air-editor button:first-of-type{background:#0874d1;color:white}
+#air-editor pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0}
+</style><div role="status">Правка подписи</div><pre></pre><button>Выбрать кнопку</button><button hidden>Отмена</button>`;
+document.body.append(panel);
+const [primary, cancel] = panel.querySelectorAll("button");
+const status = panel.querySelector("div");
+const diff = panel.querySelector("pre");
+let picking = false;
+let selected;
+const send = (action, data = {}) =>
+  hot.send("air:edit", { secret: __AIR_TOKEN__, action, ...data });
+function unique(id) {
+  return (
+    [...document.querySelectorAll("[data-air-id]")].filter(
+      (el) => el.getAttribute("data-air-id") === id,
+    ).length === 1
+  );
+}
+function clear(message) {
+  document
+    .querySelector("[data-air-id][data-selected]")
+    ?.removeAttribute("data-selected");
+  picking = false;
+  selected = undefined;
+  primary.disabled = cancel.disabled = false;
+  primary.textContent = "Выбрать кнопку";
+  primary.hidden = false;
+  cancel.hidden = true;
+  diff.textContent = "";
+  status.textContent = message;
+}
+primary.onclick = () => {
+  if (selected?.proposal) {
+    if (!unique(selected.id)) return cancel.click();
+    primary.disabled = cancel.disabled = true;
+    send("apply", { ticket: selected.ticket, label: selected.proposal });
+    return;
+  }
+  picking = true;
+  status.textContent = "Нажмите нужную кнопку в форме";
+  primary.hidden = true;
+  cancel.hidden = false;
+};
+cancel.onclick = () => {
+  if (selected) send("cancel", { ticket: selected.ticket });
+  clear("Правка отменена");
+};
+document.addEventListener(
+  "keydown",
+  (e) => {
+    if (e.key === "Escape" && !cancel.hidden) cancel.click();
+  },
+  true,
+);
+document.addEventListener(
+  "click",
+  (e) => {
+    if (!picking || panel.contains(e.target)) return;
+    e.preventDefault();
+    e.stopImmediatePropagation();
+    const button = e.target.closest("button,a,[role=button]");
+    const id = button?.dataset.airId;
+    if (!id || !unique(id)) return clear("Нет однозначной статической подписи");
+    cancel.hidden = true;
+    button.dataset.selected = "yes";
+    picking = false;
+    send("select", { id });
+  },
+  true,
+);
+hot.on("air:result", (data) => {
+  if (data.message) return clear(data.message);
+  cancel.hidden = false;
+  selected = data;
+  status.textContent =
+    "App.vue · строка " + data.line + " · позиция " + data.column;
+  diff.textContent = data.proposal
+    ? "− label: " + data.label + "\n+ label: " + data.proposal
+    : "Ожидается предложение агента";
+  primary.hidden = !data.proposal;
+  primary.textContent = "Применить";
+  cancel.hidden = false;
+});
diff --git a/air-preview/propose.mjs b/air-preview/propose.mjs
new file mode 100644
index 0000000..dfe0390
--- /dev/null
+++ b/air-preview/propose.mjs
@@ -0,0 +1,11 @@
+import { readFileSync, writeFileSync, renameSync } from "node:fs";
+import { patch } from "./target.mjs";
+const [ticket, label] = process.argv.slice(2);
+const selected = JSON.parse(readFileSync("local/selection.json", "utf8"));
+if (!ticket || ticket !== selected.ticket)
+  throw Error("Выберите элемент заново");
+patch(readFileSync("local/App.vue", "utf8"), selected.id, label);
+writeFileSync("local/proposal.tmp", JSON.stringify({ ticket, label }), {
+  mode: 0o600,
+});
+renameSync("local/proposal.tmp", "local/proposal.json");
diff --git a/air-preview/target.mjs b/air-preview/target.mjs
new file mode 100644
index 0000000..70ea3ef
--- /dev/null
+++ b/air-preview/target.mjs
@@ -0,0 +1,104 @@
+import { parse } from "vue/compiler-sfc";
+import { createHash } from "node:crypto";
+
+// All offsets are UTF-16 offsets in the exact SFC, including CRLF.
+export function inspect(source) {
+  const { descriptor, errors } = parse(source, {
+    filename: "App.vue",
+    sourceMap: false,
+  });
+  const template = descriptor.template;
+  if (
+    errors.length ||
+    !template?.ast ||
+    template.src ||
+    template.lang ||
+    /data-air-id/i.test(source)
+  )
+    throw Error("Нужен обычный шаблон App.vue без служебных меток");
+  const revision = createHash("sha256").update(source).digest("hex");
+  const targets = new Map();
+  function visit(node) {
+    if (node.type !== 1) return;
+    const directives = node.props.filter((p) => p.type === 7);
+    if (
+      directives.some((p) =>
+        ["for", "slot", "pre", "once", "memo"].includes(p.name),
+      )
+    )
+      return;
+    if (
+      node.tag === "B24Button" &&
+      !node.children.length &&
+      directives.every(
+        (p) =>
+          p.name === "on" ||
+          ["if", "else", "else-if", "show"].includes(p.name) ||
+          (p.name === "bind" &&
+            p.arg?.isStatic &&
+            !["label", "data-air-id"].includes(p.arg.content)),
+      )
+    ) {
+      const labels = node.props.filter(
+        (p) => p.type === 6 && p.name === "label",
+      );
+      const value = labels[0]?.value;
+      if (
+        labels.length === 1 &&
+        value &&
+        /^("[^"]*"|'[^']*')$/.test(value.loc.source)
+      ) {
+        const { offset, line, column } = node.loc.start;
+        const id = revision + "-" + offset;
+        targets.set(id, {
+          id,
+          file: "App.vue",
+          line,
+          column,
+          label: value.content,
+          start: value.loc.start.offset,
+          end: value.loc.end.offset,
+          offset,
+        });
+      }
+    }
+    node.children.forEach(visit);
+  }
+  template.ast.children.forEach(visit);
+  let preview = source;
+  for (const t of [...targets.values()].reverse()) {
+    const at = t.offset + "<B24Button".length;
+    preview =
+      preview.slice(0, at) + ' data-air-id="' + t.id + '"' + preview.slice(at);
+  }
+  return { targets, preview };
+}
+
+export function patch(source, id, label) {
+  const target = inspect(source).targets.get(id);
+  if (!target) throw Error("Файл изменился или элемент неоднозначен");
+  if (
+    typeof label !== "string" ||
+    !label.trim() ||
+    label.length > 80 ||
+    /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(label) ||
+    label === target.label
+  )
+    throw Error("Нужна новая подпись до 80 символов");
+  const escaped = label
+    .replaceAll("&", "&amp;")
+    .replaceAll('"', "&quot;")
+    .replaceAll("<", "&lt;")
+    .replaceAll(">", "&gt;");
+  const next =
+    source.slice(0, target.start) +
+    '"' +
+    escaped +
+    '"' +
+    source.slice(target.end);
+  const result = [...inspect(next).targets.values()].find(
+    (t) => t.offset === target.offset,
+  );
+  if (result?.label !== label) throw Error("Ошибка проверки новой подписи");
+  return next;
+}
diff --git a/air-preview/target.test.mjs b/air-preview/target.test.mjs
new file mode 100644
index 0000000..a3fac56
--- /dev/null
+++ b/air-preview/target.test.mjs
@@ -0,0 +1,41 @@
+import { test } from "node:test";
+import assert from "node:assert/strict";
+import { inspect, patch } from "./target.mjs";
+const button = '<B24Button label="ОК" @click="submit()" />';
+const wrap = (value) => "<template>\r\n<div>🚀" + value + "</div></template>";
+
+test("two identical controls, CRLF, Cyrillic, Unicode and handler preservation", () => {
+  const source = wrap(button + button);
+  const [first, second] = inspect(source).targets.values();
+  assert.notEqual(first.id, second.id);
+  assert.equal(
+    patch(source, second.id, "Да"),
+    wrap(button + button.replace("ОК", "Да")),
+  );
+  assert.throws(() => patch(source + " ", second.id, "Да"));
+  assert.throws(() => patch(source, "ОК", "Да"));
+});
+test("escaping never adds bindings or nodes", () => {
+  const source = wrap(button);
+  const [id] = inspect(source).targets.keys();
+  const label = '" @click="go"><script>&';
+  const next = patch(source, id, label);
+  assert.ok(
+    next.includes("&quot; @click=&quot;go&quot;&gt;&lt;script&gt;&amp;"),
+  );
+  assert.equal(inspect(next).targets.size, 1);
+  for (const text of ["", "  ", "a\nb", "ОК", "\u202ehello", "a".repeat(81)])
+    assert.throws(() => patch(source, id, text));
+});
+test("loops, slots, dynamic labels, spreads and multiple render targets are not edited", () => {
+  for (const body of [
+    '<div v-for="item in list">' + button + "</div>",
+    '<B24Button v-for="item in list" label="OK" />',
+    '<B24Button :label="value" />',
+    '<B24Button v-bind="args" label="OK" />',
+    '<B24Button label="OK">Other</B24Button>',
+    "<Other><template #default>" + button + "</template></Other>",
+  ])
+    assert.equal(inspect(wrap(body)).targets.size, 0);
+  assert.throws(() => inspect(wrap('<div data-air-id="fake"/>')));
+});
diff --git a/examples/b24ui_vue/README.md b/examples/b24ui_vue/README.md
index d2abffd..ee9a512 100644
--- a/examples/b24ui_vue/README.md
+++ b/examples/b24ui_vue/README.md
@@ -78,3 +78,5 @@ npx vite preview --host 127.0.0.1
 ```

 Open the local URL printed by Vite. In Limits, collapse and reopen the explanation, then close and reopen the panel. In Modes, choose the last item, reopen the menu and press Escape. The controls represent local examples only.
+
+See [local element selection](../../air-preview/Editing.md) to review a targeted button label change in trusted App.vue source.
````
