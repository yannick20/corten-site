<script setup lang="ts">
// Pagination des listes admin — branchée sur AdminPage { total, page, per_page, pages }.
const { l } = useI18n()

const props = defineProps<{
  page: number
  pages: number
  total: number
  perPage: number
}>()

const emit = defineEmits<{ change: [page: number] }>()

const rangeLabel = computed(() => {
  const from = props.total === 0 ? 0 : (props.page - 1) * props.perPage + 1
  const to = Math.min(props.page * props.perPage, props.total)
  return `${from}–${to} / ${props.total}`
})

function go(p: number) {
  if (p >= 1 && p <= props.pages && p !== props.page) emit('change', p)
}
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3 border-t border-steel-accent/60 px-4 py-2.5">
    <span class="font-body-sm text-[11px] text-text-muted">{{ rangeLabel }}</span>
    <div class="flex items-center gap-1.5">
      <button
        type="button"
        class="cursor-pointer rounded border border-steel-accent bg-charcoal-base px-2.5 py-1 font-label-sm text-label-sm text-text-muted transition-colors enabled:hover:border-rust-core enabled:hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="page <= 1"
        @click="go(page - 1)"
      >
        ← {{ l('Prev', 'Préc.') }}
      </button>
      <span class="font-code-inline text-[11px] text-text-primary px-1">
        {{ page }} / {{ pages }}
      </span>
      <button
        type="button"
        class="cursor-pointer rounded border border-steel-accent bg-charcoal-base px-2.5 py-1 font-label-sm text-label-sm text-text-muted transition-colors enabled:hover:border-rust-core enabled:hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="page >= pages"
        @click="go(page + 1)"
      >
        {{ l('Next', 'Suiv.') }} →
      </button>
    </div>
  </div>
</template>
