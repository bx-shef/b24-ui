<template>
  <B24App>
    <B24Header
      ><template #left>
        <a href="/" class="brandname">Дело и слово</a> </template
      ><template #right>
        <a href="https://www.bitrix24.ru/features/crm/">CRM в Битрикс24 ↗</a>
      </template></B24Header
    >
    <RouterView />
    <B24Footer
      ><template #left> <span>Юридическое бюро · Демонстрационный пример</span></template
      ><template #right
        ><a href="https://dashboard.templates.bx-shef.by/">Другой пример: Лавка заказов →</a>
      </template></B24Footer
    >
  </B24App>
</template>
