# Пример с перекрытием

[Отчёт](README.md)

## bad.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
const saved = ref(false)
</script>
<template>
  <B24App>
    <main>
      <h1>Настройки уведомлений</h1>
      <p>Получать сводку по сделкам в конце дня</p>
      <footer>
        <B24Button label="Сохранить" color="air-primary" @click="saved = true" />
        <span role="status">{{ saved ? 'Сохранено' : 'Есть изменения' }}</span>
      </footer>
    </main>
  </B24App>
</template>
<style scoped>
main { margin: 48px auto; padding: 22px; max-width: 460px; border-radius: 18px; background: white; box-shadow: 0 6px 30px #19497920 }
h1 { font-weight: 600; font-size: 21px; margin-bottom: 8px }
p { color: #566477; font-size: 15px }
footer { display: flex; align-items: center; gap: 12px; margin-top: 24px; position: relative }
span[role=status] { position: absolute; left: 0; padding: 10px 16px; border-radius: 10px; background: #fff2cd; color: #804400; font-size: 13px }
</style>

```

## fixed.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
const saved = ref(false)
</script>
<template>
  <B24App>
    <main>
      <h1>Настройки уведомлений</h1>
      <p>Получать сводку по сделкам в конце дня</p>
      <footer>
        <B24Button label="Сохранить" color="air-primary" @click="saved = true" />
        <span role="status">{{ saved ? 'Сохранено' : 'Есть изменения' }}</span>
      </footer>
    </main>
  </B24App>
</template>
<style scoped>
main { margin: 48px auto; padding: 22px; max-width: 460px; border-radius: 18px; background: white; box-shadow: 0 6px 30px #19497920 }
h1 { font-weight: 600; font-size: 21px; margin-bottom: 8px }
p { color: #566477; font-size: 15px }
footer { display: flex; align-items: center; gap: 12px; margin-top: 24px; position: relative }
span[role=status] { position: static; padding: 10px 16px; border-radius: 10px; background: #fff2cd; color: #804400; font-size: 13px }
</style>

```

В итоговом файле статус остаётся в потоке flex рядом с кнопкой. Обработчик сохранения и текст статуса сохранены.
