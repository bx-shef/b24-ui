<template>
  <main>
    <section class="intro">
      <h1>Справочник управляющего кофейней</h1>
      <p>Регламенты открытия смены, приёмки поставки и передачи кассы для команды кофейни.</p>
      <div class="intro-actions">
        <B24Button to="/guide/start" label="Открыть регламент смены" /><B24Button
          to="/guide/content"
          label="Приёмка поставки"
        />
      </div>
    </section>
    <B24Container
      ><h2 class="section-head">Регламенты кофейни</h2>
      <B24PageGrid>
        <B24PageCard
          title="Открытие смены"
          description="Касса, оборудование и готовность команды."
          to="/guide/start"
        />
        <B24PageCard
          title="Приёмка поставки"
          description="Количество, сроки и расхождения в накладной."
          to="/guide/content"
        />
        <B24PageCard
          title="Передача смены"
          description="Остатки, задачи и ответственный за следующий шаг."
          to="/guide/handover"
        /> </B24PageGrid
    ></B24Container>
  </main>
</template>
