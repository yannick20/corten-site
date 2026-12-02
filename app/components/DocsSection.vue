<script setup lang="ts">
// Section à l'ancienne : bloc arrondi, cercle numéroté (optionnel),
// eyebrow ambre, titre, badge à droite.
const props = defineProps<{
  title: string
  eyebrow?: string
  step?: number
  badge?: string
}>()
</script>

<template>
  <section class="mb-space-lg rounded bg-surface-container-low p-space-md lg:p-space-lg">
    <div class="mb-space-sm flex items-center justify-between gap-space-sm">
      <div class="flex items-center gap-space-sm">
        <span
          v-if="props.step"
          class="font-code-inline text-code-inline flex h-6 w-6 shrink-0 items-center justify-center rounded bg-primary-container font-bold text-on-primary-container"
        >{{ props.step }}</span>
        <div>
          <div v-if="props.eyebrow" class="font-label-caps text-label-caps mb-0.5 uppercase text-amber-spark">{{ props.eyebrow }}</div>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ props.title }}</h2>
        </div>
      </div>
      <span v-if="props.badge" class="font-label-caps text-label-caps shrink-0 text-text-muted">{{ props.badge }}</span>
    </div>
    <div class="font-body-md text-body-md text-on-surface-variant [&_code]:font-code-inline [&_code]:text-amber-spark [&_strong]:text-text-primary">
      <slot />
    </div>
  </section>
</template>
