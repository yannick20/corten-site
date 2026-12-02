<script setup lang="ts">
// Bloc de code avec en-tête fichier + bouton copier.
const props = defineProps<{
  file: string
  code: string
  tag?: string
}>()
const copied = ref(false)
async function copy() {
  await navigator.clipboard.writeText(props.code)
  copied.value = true
  setTimeout(() => (copied.value = false), 1600)
}
</script>

<template>
  <div class="mb-space-lg overflow-hidden rounded bg-code-surface shadow-sm">
    <div class="font-code-inline text-body-sm flex items-center justify-between bg-surface-container-lowest px-space-md py-2 text-text-muted">
      <span class="flex items-center gap-2">
        <span class="h-2.5 w-2.5 rounded-full bg-rust-core" />
        <span>{{ props.file }}</span>
      </span>
      <span class="flex items-center gap-space-md">
        <span v-if="props.tag" class="font-label-caps text-label-caps text-amber-spark">{{ props.tag }}</span>
        <button
          class="flex items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-surface-container-high hover:text-on-surface"
          :class="copied ? 'text-amber-spark' : ''"
          @click="copy"
        >
          <span class="font-label-caps text-label-caps">{{ copied ? 'Copied!' : 'Copy' }}</span>
        </button>
      </span>
    </div>
    <pre class="font-code-inline text-code-inline overflow-x-auto p-space-md leading-relaxed text-text-primary"><code>{{ props.code }}</code></pre>
  </div>
</template>
