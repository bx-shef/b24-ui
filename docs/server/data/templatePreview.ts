export const templatePreviewContent: Record<string, {
  description: string
  captureRevision: string
  desktop: string
  mobile: string
  scenario: { path: string, label: string, description: string }
}> = {
  landing: {
    description: 'Готовый проект на Nuxt и Битрикс24 UI для сайта продукта или услуги. Внутри — посадочная «Пульс» с анимированным терминалом, блоками возможностей и показателей, а также отдельная страница акции с формой.',
    captureRevision: '40647ca8d48b9ff6d743dc8dc0117247ca78ff38',
    desktop: '/api/template-preview/asset/landing-desktop.webp',
    mobile: '/api/template-preview/asset/landing-mobile.webp',
    scenario: {
      path: '/offers',
      label: 'Попробовать акцию',
      description: 'Выберите предложение по монтажу кухни и отправьте тестовую заявку. Подтверждение появится в браузере.'
    }
  }
}
