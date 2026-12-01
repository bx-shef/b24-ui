<template>
  <main class="min-h-dvh flex flex-col">
    <nav aria-label="Навигация" class="flex items-center justify-between p-4 sm:p-8">
      <B24Button label="На главную" to="/" color="air-secondary" />
      <B24Link to="/pricing">Тарифы</B24Link>
    </nav>
    <div class="flex-1 flex items-center justify-center px-4 pb-20">
      <B24PageCard class="max-w-sm w-full"><slot /></B24PageCard>
    </div>
    <B24Footer
      ><template #right><TemplateTools /></template
    ></B24Footer>
  </main>
</template>
