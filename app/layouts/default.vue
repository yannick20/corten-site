<template>
  <div class="flex min-h-screen flex-col">
    <AppHeader />
    <main class="w-full min-h-screen bg-charcoal-base pt-16">
      <slot />
    </main>
    <AppFooter />
  </div>
</template>
