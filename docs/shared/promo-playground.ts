/** Contract shared by the chat prompt and the playground link in the answer. */
export const PROMO_PLAYGROUND_FENCE = 'json b24-promo-preview'

export const promoPlaygroundInstructions = `Когда пользователь просит запустить промомодалку в /play/, дай короткое описание рисунка и один законченный блок с валидным JSON, как здесь:
\`\`\`${PROMO_PLAYGROUND_FENCE}
{"title":"Заголовок окна","description":"Текст окна","shapes":[{"d":"M 30 30 L 130 30 L 80 110 Z","fill":"#645AFF","motion":"pop"}]}
\`\`\`
Сайт сам соберёт App.vue и добавит ссылку. Не пиши URL песочницы, Vue, SVG-разметку или CSS вместо этого блока. Нарисуй именно описанный объект SVG-контурами d в области 240×216 с полями минимум 4%. До 24 контуров. Для цвета используются #RRGGBB, "none" или "gradient" (переход от фиолетового к синему и бирюзовому, только для fill).
У контура можно задать stroke (#RRGGBB или "none"), strokeWidth (0–16), opacity (0–1), motion ("reveal", "swing", "pop", "pulse", "draw", "shine", "ripple") и delay (0–2.4 секунды). Для рисования линии используй "draw" со stroke и fill "none". Для затихающих дуг используй "ripple", для волны света — "shine" с отдельным контуром. Добавь "motion":"turn" к объекту верхнего уровня для полного оборота цветка, либо "motion":"swing" для раскачивания колокольчика целиком. Отдельно задай задержки раскрытия лепестков. Для отскока с финальным пульсом используй "pop". Сайт запускает движение один раз и учитывает системное ограничение движения. Не добавляй другие поля.`
