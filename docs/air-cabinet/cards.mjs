import { chromium } from './pw/index.mjs'
import { readFileSync } from 'node:fs'
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
const p = await b.newPage({ viewport: { width: 1600, height: 400 } })
const data = [
  [
    'support',
    'after-support',
    'Обращение в поддержку',
    'Две области для ввода',
    'Детали по запросу',
    1080,
    'Закрыли форму и вернулись? Текст остался на месте.',
  ],
  [
    'notes',
    'after-notes',
    'Уведомления',
    'Ответы ниже баннера',
    'Сразу видно, есть ли ответы',
    580,
    'Важное объявление можно развернуть. Промоблок ушёл вниз.',
  ],
  [
    'apps',
    'after-apps',
    'Мои приложения',
    'Пять полей над таблицей',
    'Фильтр в одной строке',
    598,
    'В том же окне видны шесть строк и кнопки навигации.',
  ],
  [
    'rows',
    'result',
    'Какие черновики относятся к BY?',
    'Полный список',
    'Статус + регион',
    566,
    'Под условия попали два приложения из двенадцати.',
  ],
]
for (const [i, [key, newname, title, left, right, h, caption]] of data.entries()) {
  const pic = (name) => 'data:image/png;base64,' + readFileSync('shots/' + name + '.png', 'base64')
  await p.setContent(`<!doctype html><meta charset=utf-8><style>
*{box-sizing:border-box}body{margin:0;color:#142b43;background:#f8fafc;padding:46px 48px 40px;font:26px "Open Sans",Arial}
header,footer,section,aside{display:flex;align-items:center;justify-content:space-between}header{color:#54718d;font-weight:600;font-size:23px;letter-spacing:1.6px}
strong{background:#006bea;color:white;border-radius:13px;padding:6px 15px;letter-spacing:0;margin-right:18px}
h1{font-size:58px;letter-spacing:-1.6px;line-height:1.13;margin:36px 0 34px}
aside{justify-content:start;font-size:30px;font-weight:600;gap:16px;margin-bottom:18px}
b{background:#e4ebf2;color:#415c72;font-size:21px;letter-spacing:1px;padding:7px 15px;border-radius:30px}
article+article b{background:#006bea;color:white}
div{border:1px solid #d9e5ee;width:738px;height:${h}px;background:#eef2f5;border-radius:24px;overflow:hidden;position:relative}
img{width:100%;display:block}
footer{margin-top:32px;font-size:28px;font-weight:600}small{font-size:21px;font-weight:400;color:#53718e}
em{display:block;position:absolute;top:${i === 0 ? 705 : 340}px;left:32px;right:32px;background:white;border-radius:20px;padding:24px;font-style:normal;font-size:26px;line-height:1.4}em span{color:#006bea;display:block;font-weight:bold;margin-bottom:9px}
</style><header><label><strong>B24 UI</strong> КАБИНЕТ РАЗРАБОТЧИКА</label>0${i + 1} / 04</header>
<h1>${title}</h1><section><article><aside><b>ДО</b>${left}</aside><div><img src="${pic('before-' + key)}"></div></article>
<article><aside><b>ПОСЛЕ</b>${right}</aside><div><img src="${pic(newname)}">${i === 0 ? '<em><span>Что проверили</span>Пустое обращение не уходит. Черновик сохраняется при закрытии формы. Диагностика выключена по умолчанию.</em>' : i === 3 ? '<em><span>Проверка результата</span>Открыли карточку и вернулись к списку. Оба условия и обе строки остались.</em>' : ''}</div></article></section>
<footer>${caption}<small>Прототип по скриншотам · Тестовые данные</small></footer>`)
  await p.screenshot({ path: 'cards/0' + (i + 1) + '-' + key + '.png', fullPage: true })
}
await b.close()
