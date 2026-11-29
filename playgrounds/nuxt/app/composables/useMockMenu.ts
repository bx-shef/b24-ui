import type { NavigationMenuItem, DropdownMenuItem } from '@bxshefby/b24ui-nuxt'
import { computed, ref } from 'vue'
import { createSharedComposable } from '@vueuse/core'

const _useMockMenu = () => {
  const toast = useToast()

  const action = ref('Action 1')
  const menuTop = computed<NavigationMenuItem[]>(() => {
    return [
      {
        label: 'Action 1',
        type: 'trigger' as NavigationMenuItem['type'],
        active: action.value === 'Action 1',
        icon: 'i-bx24-crm-item',
        onSelect() {
          action.value = 'Action 1'
          console.warn(action.value)
        }
      },
      {
        label: 'Action 2',
        type: 'trigger' as NavigationMenuItem['type'],
        active: action.value === 'Action 2',
        icon: 'i-bx24-main-send',
        onSelect() {
          action.value = 'Action 2'
          console.warn(action.value)
        }
      },
      {
        label: 'Action 3',
        type: 'trigger' as NavigationMenuItem['type'],
        active: action.value === 'Action 3',
        icon: 'i-bx24-main-link-3',
        onSelect() {
          action.value = 'Action 3'
          console.warn(action.value)
        }
      }
    ]
  })

  const loading = ref(false)
  const dropdownMenuItems = computed<DropdownMenuItem[][]>(() => [
    [
      {
        label: 'My account',
        avatar: { src: '/avatar/employee.png' },
        type: 'label' as DropdownMenuItem['type']
      }
    ],
    [
      {
        label: 'Profile',
        description: 'View your profile',
        icon: 'i-bx24-main-person',
        slot: 'custom' as DropdownMenuItem['type'],
        onSelect(e: Event) {
          e.preventDefault()
          toast.add({ title: 'Action', description: 'Profile clicked', icon: 'i-bx24-main-person' })
        }
      },
      {
        label: 'Billing',
        description: 'Manage billing',
        icon: 'i-bx24-main-credit-debit-card',
        kbds: ['shift', 'b'],
        onSelect() {
          toast.add({ title: 'Action', description: 'Billing clicked', icon: 'i-bx24-main-credit-debit-card' })
        }
      },
      {
        label: 'Settings',
        icon: 'i-bx24-actions-settings-2',
        kbds: ['?'],
        onSelect() {
          toast.add({ title: 'Action', description: 'Settings clicked', icon: 'i-bx24-actions-settings-2' })
        }
      }
    ],
    [
      {
        label: 'Team',
        icon: 'i-bx24-main-persons-3',
        filter: {
          placeholder: 'Search members...'
        },
        children: [
          {
            label: 'Bitrix24',
            avatar: { src: 'https://github.com/bitrix24.png' }
          }, {
            label: 'Bitrix',
            avatar: { src: 'https://github.com/bitrix-tools.png' }
          }
        ]
      },
      {
        label: 'Invite users',
        icon: 'i-bx24-crm-person-plus-2',
        children: [
          [
            {
              label: 'Invite by email',
              icon: 'i-bx24-main-send'
            },
            {
              label: 'Invite by link',
              icon: 'i-bx24-main-link-3',
              kbds: ['shift', 'i'],
              onSelect(e: Event) {
                e?.preventDefault()
                toast.add({ title: 'Action', description: 'Invite by link clicked', icon: 'i-bx24-main-link-3' })
              }
            }
          ],
          [
            {
              label: 'More',
              description: 'Import from more sources',
              icon: 'i-bx24-actions-plus-in-circle',
              children: [
                {
                  label: 'Import from Bitrix24',
                  icon: 'i-bx24-common-service-bitrix24',
                  to: 'https://bitrix24.com',
                  target: '_blank',
                  onSelect(e: Event) {
                    e.preventDefault()
                    toast.add({ title: 'Action', description: 'Import from Bitrix24 clicked', icon: 'i-bx24-common-service-bitrix24' })
                  }
                },
                {
                  label: 'Import from Slack',
                  icon: 'i-bx24-social-slack',
                  to: 'https://slack.com',
                  target: '_blank',
                  onSelect(e: Event) {
                    e.preventDefault()
                    toast.add({ title: 'Action', description: 'Import from Slack clicked', icon: 'i-bx24-social-slack' })
                  }
                }
              ]
            }
          ]
        ]
      },
      {
        label: 'New team',
        icon: 'i-bx24-main-circle-plus',
        kbds: ['shift', 'a'],
        loading: loading.value,
        onSelect(e: Event) {
          e?.preventDefault()

          if (loading.value) {
            return
          }

          loading.value = true
          const toastItem = toast.add({
            icon: 'i-bx24-animated-loader-wait',
            title: 'Action loading',
            description: 'New team loading',
            color: 'air-primary-warning'
          })
          setTimeout(() => {
            loading.value = false
            toast.update(toastItem.id, {
              icon: 'i-bx24-main-circle-check-thin',
              title: 'Action stop',
              description: 'New team loading stops',
              color: 'air-primary-success'
            })
          }, 2000)
        }
      }
    ],
    [
      {
        label: 'GitHub',
        to: 'https://github.com/bitrix24/b24ui',
        target: '_blank',
        onSelect(e: Event) {
          e.preventDefault()
        }
      },
      {
        label: 'Support',
        icon: 'i-bx24-main-pulse-circle',
        to: '/components/dropdown-menu'
      },
      {
        type: 'separator' as DropdownMenuItem['type']
      },
      {
        label: 'Keyboard Shortcuts',
        icon: 'i-bx24-main-key'
      },
      {
        label: 'API',
        icon: 'i-bx24-crm-item',
        disabled: true
      }
    ],
    [
      {
        type: 'separator' as DropdownMenuItem['type']
      },
      {
        label: 'Logout',
        icon: 'i-bx24-actions-cross-circle-50',
        kbds: ['shift', 'q'],
        onSelect() {
          toast.add({ title: 'Action', description: 'Logout clicked', icon: 'i-bx24-actions-cross-circle-50' })
        }
      }
    ]
  ])

  return {
    action,
    menuTop,
    dropdownMenuItems
  }
}

/**
 * Export a shared composable for use in multiple components.
 */
export const useMockMenu = createSharedComposable(_useMockMenu)
