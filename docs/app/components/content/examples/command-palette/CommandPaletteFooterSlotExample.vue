<script setup lang="ts">
const groups = [
  {
    id: 'actions',
    items: [
      {
        label: 'Добавить новый файл',
        suffix: 'Создать новый файл в текущей папке',
        icon: 'i-bx24-main-file-upload',
        kbds: ['meta', 'I']
      },
      {
        label: 'Добавить новую папку',
        suffix: 'Создать новую папку в текущей папке',
        icon: 'i-bx24-outline-folder-plus',
        kbds: ['meta', 'F']
      },
      {
        label: 'Найти файлы',
        suffix: 'Поиск по всем файлам проекта',
        icon: 'i-bx24-crm-crm-search',
        kbds: ['meta', 'P']
      },
      {
        label: 'Настройки',
        suffix: 'Открыть настройки приложения',
        icon: 'i-bx24-outline-settings-l',
        kbds: ['meta', ',']
      }
    ]
  },
  {
    id: 'recent',
    label: 'Недавние',
    items: [
      {
        label: 'project.vue',
        suffix: 'components/',
        icon: 'i-bx24-file-type-vue'
      },
      {
        label: 'readme.md',
        suffix: 'docs/',
        icon: 'i-bx24-file-type-markdown'
      },
      {
        label: 'package.json',
        suffix: 'root/',
        icon: 'i-bx24-file-type-node'
      }
    ]
  }
]
</script>

<template>
  <B24CommandPalette :groups="groups" class="flex-1 h-80">
    <template #footer>
      <div class="flex items-center justify-between gap-2">
        <B24Icon name="i-bx24-common-service-bitrix24" class="size-5 text-label ms-1" />
        <div class="flex items-center gap-1">
          <B24Button label="Открыть команды" size="sm">
            <template #trailing>
              <B24Kbd value="enter" size="sm" />
            </template>
          </B24Button>
          <B24Separator orientation="vertical" class="h-4" />
          <B24Button label="Действия" size="sm">
            <template #trailing>
              <B24Kbd value="meta" size="sm" />
              <B24Kbd value="k" size="sm" />
            </template>
          </B24Button>
        </div>
      </div>
    </template>
  </B24CommandPalette>
</template>
