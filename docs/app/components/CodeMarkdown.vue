<script lang="ts">
/**
 * Подсвеченный код примера (ComponentExampleBody, ComponentCodeBody) без разобранного дерева в payload.
 *
 * Раньше дерево разбора (AST MDC с подсветкой) лежало в `useAsyncData` и уходило в `__NUXT_DATA__`:
 * 150–390 КБ на пример, 4,4 МБ на странице Table (bx-shef/b24-ui#214) — при том что тот же код уже
 * есть в HTML. Теперь:
 * - сервер разбирает и рисует код как прежде (HTML с подсветкой — без JS, поиск, SEO), но обычным
 *   `await`, а не `useAsyncData`: в payload ничего не попадает;
 * - при гидрации браузер берёт готовую разметку сервера как есть (Static-узел Vue с пустым
 *   содержимым «усыновляет» DOM, без разбора и без расхождения);
 * - живым (копирование, «Развернуть») блок становится при первом касании, наведении или фокусе:
 *   тогда код разбирается в браузере (как при переходе по сайту без перезагрузки) и разметка
 *   заменяется такой же: новое дерево собирается в Suspense вне страницы и встаёт на место
 *   готовой разметки целиком (без пустого кадра и сдвига); нажатие кнопки, случившееся до
 *   замены, повторяется на новой кнопке;
 * - смена кода (правка пропсов в ComponentCode) и показ без SSR — разбор в браузере, как раньше;
 * - свёрнутый код («Показать код») сервер подсвечивает только в видимых строках, остальное — текстом
 *   (`trimCollapsedCode`); нажатие «Показать код» оживляет блок с полной подсветкой;
 * - `defer-highlight` (скрытый вариант кода: Vue, пока выбран Nuxt): сервер и браузер рисуют код
 *   без подсветки — одним текстовым узлом в тех же обёртках (`<pre>`, «Показать код», копирование),
 *   а подсвечивают, когда блок становится виден (`active`). На странице Table подсветка обоих
 *   вариантов давала 60 `<pre>` и ~33 тыс. из 38 тыс. узлов DOM (bx-shef/b24-ui#218): виден один.
 *   Код без подсветки той же высоты, поэтому подсветка при выборе Vue приходит без сдвига.
 */
import { Suspense, createStaticVNode, defineComponent, getCurrentInstance, h, nextTick, onMounted, resolveComponent, shallowRef, watch } from 'vue'

export default defineComponent({
  props: {
    /** Markdown блока кода (```lang …```, ::code-collapse, ::div{class="nuxt-only"}) */
    markdown: { type: String, required: true },
    /** Отформатировать Prettier перед разбором */
    prettier: { type: Boolean, default: false },
    class: { type: null, default: undefined },
    /** Не подсвечивать, пока блок не виден (`active`): на сервере — никогда */
    deferHighlight: { type: Boolean, default: false },
    /** Блок виден (выбран его фреймворк) — для `defer-highlight` */
    active: { type: Boolean, default: true }
  },
  async setup(props) {
    // Гидрация: Vue выставляет vnode.el до setup — компонент берёт готовый DOM сервера
    const ssrEl = import.meta.client ? (getCurrentInstance()?.vnode.el as HTMLElement | null) : null
    const MDCRenderer = resolveComponent('MDCRenderer')
    const { $prettier } = useNuxtApp()

    // Подсветка: всегда, кроме скрытого варианта; он подсвечивается в браузере, когда виден, и дальше
    // остаётся подсвеченным (обратный переключатель ничего не перерисовывает)
    let everActive = false
    function wantHighlight() {
      if (!props.deferHighlight) return true
      if (import.meta.server) return false
      everActive ||= props.active
      return everActive
    }
    // Что сейчас нарисовано: разметка сервера скрытого варианта — без подсветки
    let highlighted = !props.deferHighlight

    async function parse(markdown: string, highlight: boolean) {
      if (!props.prettier) {
        return cachedParseMarkdown(markdown, { highlight })
      }
      let formatted = markdown
      try {
        formatted = await $prettier.format(markdown, {
          trailingComma: 'none',
          semi: false,
          singleQuote: true,
          printWidth: 100
        })
      } catch {
        // не отформатировался — разбираем как есть
      }
      return cachedParseMarkdown(formatted, { highlight })
    }

    const ast = shallowRef<Awaited<ReturnType<typeof parse>> | null>(null)
    const adopted = shallowRef(!!ssrEl && ssrEl.nodeType === 1 && ssrEl.childNodes.length > 0)
    const adoptCount = adopted.value ? ssrEl!.childNodes.length : 0
    const root = shallowRef<HTMLElement | null>(null)
    // Пустой Static-узел на число узлов сервера: Vue при гидрации берёт их как есть. Один и тот же
    // объект на все отрисовки: в сборке Vue не переносит el/anchor на новый Static-узел, и снятие
    // нового падало бы на пустом el.
    // Без key: копия узла при повторной отрисовке (cloneVNode) берёт key только из props, и узел с
    // `key = 'ssr'` не совпадал со своей копией (key null) — Vue снимал разметку сервера и вставлял её
    // заново из строки. Вторая такая отрисовка (смена пропса `active`, потом готовое дерево) оставляла
    // новую копию без учёта: после замены на странице было два блока кода. Без key копии совпадают,
    // el и anchor у них — от разметки сервера
    const ssrNodes = adopted.value ? createStaticVNode('', adoptCount) : null

    let version = 0
    // Подсветка уже запрошена (разбор в пути) — второй разбор не нужен
    let requested = false
    async function update(markdown: string) {
      const current = ++version
      const highlight = wantHighlight()
      requested = highlight
      const next = await parse(markdown, highlight)
      if (current === version) {
        highlighted = highlight
        ast.value = next
      }
    }

    watch(() => props.markdown, update)

    // Скрытый вариант стал виден (переключатель или выбор, запомненный в cookie) — подсвечиваем.
    // После гидрации, а не в setup: до неё браузер обязан нарисовать то же, что сервер
    function highlightIfShown() {
      if (props.active && !highlighted && !requested && wantHighlight()) {
        update(props.markdown)
      }
    }
    if (props.deferHighlight) {
      onMounted(highlightIfShown)
      watch(() => props.active, highlightIfShown)
    }

    if (import.meta.server) {
      // Свёрнутый код («Показать код»): подсветка только видимых строк, остальное — текстом
      // (trimCollapsedCode). Развернуть — первое нажатие оживляет блок с полной подсветкой
      ast.value = trimCollapsedCode(await parse(props.markdown, wantHighlight()))
    } else if (!adopted.value) {
      update(props.markdown)
    }

    // Нажатие до «оживления»: запоминаем номер кнопки и повторяем его на новой разметке
    let pendingButton = -1

    function upgrade() {
      if (adopted.value && (!ast.value || (!highlighted && wantHighlight()))) {
        update(props.markdown)
      }
    }

    function onClick(event: MouseEvent) {
      if (!adopted.value) return
      const button = (event.target as HTMLElement | null)?.closest?.('button')
      if (button && root.value) {
        pendingButton = Array.from(root.value.querySelectorAll('button')).indexOf(button)
      }
      upgrade()
    }

    // Новое дерево готово (Suspense собрал его вне страницы и вставил) — убираем разметку сервера
    async function onResolve() {
      if (!adopted.value) return
      adopted.value = false
      if (pendingButton < 0) return
      await nextTick()
      const button = root.value?.querySelectorAll('button')[pendingButton] as HTMLButtonElement | undefined
      pendingButton = -1
      button?.click()
    }

    return () => {
      const children = []
      if (adopted.value) {
        children.push(ssrNodes!)
      }
      if (ast.value) {
        children.push(h(Suspense, { key: 'mdc', onResolve }, {
          default: () => h(MDCRenderer as any, { body: ast.value!.body, data: ast.value!.data })
        }))
      }
      return h('div', {
        'ref': root,
        'class': props.class,
        'data-code-markdown': '',
        ...(adopted.value
          ? { onPointerenter: upgrade, onTouchstartPassive: upgrade, onFocusin: upgrade, onClickCapture: onClick }
          : {})
      }, children)
    }
  }
})
</script>
