<template>
  <B24Drawer
    title="Сохранение изменений"
    description="Нажмите кнопку закрытия, чтобы вернуться на страницу."
    :dismissible="false"
    :modal="false"
    :overlay="false"
    close
  >
    <B24Button label="Открыть" use-dropdown :b24ui="{ trailingIcon: 'rotate-180' }" />

    <template #body>
      <Placeholder class="h-48" />
    </template>
  </B24Drawer>
</template>
