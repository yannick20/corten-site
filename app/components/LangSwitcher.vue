<script setup lang="ts">
const { locale, setLocale } = useI18n()
</script>

<template>
  <div
    class="inline-flex items-center rounded border border-steel-accent bg-surface-container-low p-0.5 font-label-caps text-[10px]"
    role="group"
    aria-label="Language switcher"
  >
    <button
      type="button"
      class="cursor-pointer rounded-sm px-2 py-1 transition-colors"
      :class="locale === 'en'
        ? 'bg-rust-core font-bold text-on-primary-container'
        : 'text-text-muted hover:text-text-primary'"
      :aria-pressed="locale === 'en'"
      @click="setLocale('en')"
    >
      EN
    </button>
    <button
      type="button"
      class="cursor-pointer rounded-sm px-2 py-1 transition-colors"
      :class="locale === 'fr'
        ? 'bg-rust-core font-bold text-on-primary-container'
        : 'text-text-muted hover:text-text-primary'"
      :aria-pressed="locale === 'fr'"
      @click="setLocale('fr')"
    >
      FR
    </button>
  </div>
</template>
