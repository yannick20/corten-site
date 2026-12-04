<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()

useHead({ title: computed(() => l('Push Notifications — Corten Console', 'Notifications Push — Console Corten')) })

const features = computed(() => [
  { icon: '▸', label: l('Coming in v1.2 — interactive management UI', 'Arrive en v1.2 — interface de gestion interactive') },
  { icon: '▸', label: l('Full API coverage available now via the Dashboard and corten-cli', 'Couverture API complète dès maintenant via le Dashboard et corten-cli') },
])
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">🔔</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Push Notifications', 'Notifications Push') }}</h1>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{ l('Manage this module for your active project. The interactive management UI ships in v1.2 — every operation is already available via the REST API and corten-cli today.', 'Gérez ce module pour votre projet actif. L’interface de gestion interactive arrive en v1.2 — chaque opération est déjà disponible via l’API REST et corten-cli.') }}
      </p>
    </section>

    <!-- Placeholder Panel -->
    <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl shadow-md">
      <div class="flex flex-col gap-3">
        <div
          v-for="f in features"
          :key="f.label"
          class="flex items-start gap-2.5 font-body-sm text-body-sm text-text-muted"
        >
          <span class="text-amber-spark">{{ f.icon }}</span>
          <span>{{ f.label }}</span>
        </div>
      </div>
      <div class="mt-5 rounded-lg border border-steel-accent bg-code-surface p-space-md font-code-inline text-code-inline text-text-primary">
        <span class="text-text-muted">$ </span>{{ l('corten --help', 'corten --help') }}
      </div>
    </section>
  </div>
</template>
