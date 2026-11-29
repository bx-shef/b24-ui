<script setup lang="ts">
const toast = useToast()

const groups = [{
  id: 'actions',
  label: 'Действия',
  items: [
    {
      label: 'Создать',
      icon: 'i-bx24-outline-circle-plus',
      children: [
        {
          label: 'Новый файл',
          icon: 'i-bx24-main-file-upload',
          suffix: 'Создать новый файл в текущей папке',
          onSelect(e: Event) {
            e.preventDefault()
            toast.add({ title: 'Новый файл создан!' })
          },
          kbds: ['meta', 'I']
        },
        {
          label: 'Новая папка',
          icon: 'i-bx24-outline-folder-plus',
          suffix: 'Создать новую папку в текущей папке',
          onSelect(e: Event) {
            e.preventDefault()
            toast.add({ title: 'Новая папка создана!' })
          },
          kbds: ['meta', 'F']
        },
        {
          label: 'Новый проект',
          icon: 'i-bx24-outline-add-product',
          suffix: 'Создать новый проект из шаблона',
          onSelect(e: Event) {
            e.preventDefault()
            toast.add({ title: 'Новый проект создан!' })
          },
          kbds: ['meta', 'P']
        }
      ]
    },
    {
      label: 'Поделиться',
      icon: 'i-bx24-button-share-black',
      children: [
        {
          label: 'Копировать ссылку',
          icon: 'i-bx24-outline-link',
          suffix: 'Скопировать ссылку на текущий элемент',
          onSelect(e: Event) {
            e.preventDefault()
            toast.add({ title: 'Ссылка скопирована в буфер обмена!' })
          },
          kbds: ['meta', 'L']
        },
        {
          label: 'Поделиться по email',
          icon: 'i-bx24-outline-mail-send',
          suffix: 'Поделиться текущим элементом по email',
          onSelect(e: Event) {
            e.preventDefault()
            toast.add({ title: 'Диалог отправки по email открыт!' })
          }
        },
        {
          label: 'Поделиться в соцсетях',
          icon: 'i-bx24-main-share-2',
          suffix: 'Поделиться текущим элементом в соцсетях',
          children: [
            {
              label: 'Twitter',
              icon: 'i-bx24-common-service-twitter',
              onSelect(e: Event) {
                e.preventDefault()
                toast.add({ title: 'Отправлено в Twitter!' })
              }
            },
            {
              label: 'Telegram',
              icon: 'i-bx24-social-telegram',
              onSelect(e: Event) {
                e.preventDefault()
                toast.add({ title: 'Отправлено в Telegram!' })
              }
            }
          ]
        }
      ]
    },
    {
      label: 'Настройки',
      icon: 'i-bx24-outline-settings-l',
      children: [
        {
          label: 'Общие',
          icon: 'i-bx24-main-filter-1',
          suffix: 'Настроить общие параметры',
          onSelect(e: Event) {
            e.preventDefault()
            toast.add({ title: 'Общие настройки открыты!' })
          }
        },
        {
          label: 'Внешний вид',
          icon: 'i-bx24-outline-palette',
          suffix: 'Настроить внешний вид',
          onSelect(e: Event) {
            e.preventDefault()
            toast.add({ title: 'Настройки внешнего вида открыты!' })
          }
        },
        {
          label: 'Безопасность',
          icon: 'i-bx24-outline-shield',
          suffix: 'Управление настройками безопасности',
          onSelect(e: Event) {
            e.preventDefault()
            toast.add({ title: 'Настройки безопасности открыты!' })
          }
        }
      ]
    }
  ]
}]
</script>

<template>
  <B24CommandPalette :groups="groups" class="flex-1" />
</template>
