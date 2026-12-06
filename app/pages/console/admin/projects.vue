<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l, locale } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Projects — Corten Admin', 'Projets — Admin Corten')) })

interface AdminProject {
  id: string
  name: string
  status: string
  developer_email: string | null
  plan_code: string | null
  created_at: string
}

const search = ref('')
const page = ref(1)
const pages = ref(1)
const total = ref(0)
const projects = ref<AdminProject[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

async function loadProjects() {
  loading.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/projects?search=${encodeURIComponent(search.value)}&page=${page.value}&per_page=25`)
    if (res.ok) {
        const d = (await res.json())?.data ?? {}
        projects.value = d.items ?? []
        page.value = d.page ?? 1
        pages.value = d.pages ?? 1
        total.value = d.total ?? 0
      }
    else error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
onMounted(loadProjects)
let debounce: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(debounce)
  debounce = setTimeout(() => { page.value = 1; loadProjects() }, 400)
})

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(locale.value === 'fr' ? 'fr-FR' : 'en-US')
}
function statusBadge(s: string) {
  if (s === 'archived') return 'bg-charcoal-base text-text-muted'
  return 'bg-emerald-400/15 text-emerald-400'
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">▦</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Projects', 'Projets') }}</h1>
        <span class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted">/console/admin/projects</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('All platform projects with owner and active plan — archived projects included.',
            'Tous les projets de la plateforme avec propriétaire et plan actif — projets archivés inclus.')
        }}
      </p>
    </section>

    <!-- 2. Recherche -->
    <section class="flex flex-wrap items-center justify-between gap-3">
      <input
        v-model="search"
        type="text"
        :placeholder="l('Search by project name…', 'Rechercher par nom de projet…')"
        class="w-full max-w-sm rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary placeholder:text-text-muted/50 focus:border-rust-core focus:outline-none"
      >
      <button
        type="button"
        class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
        @click="loadProjects"
      >
        ⟳ {{ l('Refresh', 'Actualiser') }}
      </button>
    </section>

    <div v-if="error" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ error }}</div>

    <!-- 3. Table -->
    <section class="overflow-hidden rounded-xl border border-steel-accent bg-charcoal-surface shadow-md">
      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps uppercase text-text-muted">
              <th class="px-4 py-2.5">{{ l('Project', 'Projet') }}</th>
              <th class="px-4 py-2.5">{{ l('Owner', 'Propriétaire') }}</th>
              <th class="px-4 py-2.5">{{ l('Plan', 'Plan') }}</th>
              <th class="px-4 py-2.5">{{ l('Status', 'Statut') }}</th>
              <th class="px-4 py-2.5">{{ l('Created', 'Créé le') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
            <tr v-for="p in projects" :key="p.id" class="transition-colors hover:bg-rust-core/5">
              <td class="px-4 py-2.5">
                <div class="font-medium text-text-primary">{{ p.name }}</div>
                <code class="font-code-inline text-[11px] text-text-muted">{{ p.id.slice(0, 8) }}…</code>
              </td>
              <td class="px-4 py-2.5 font-body-sm text-text-muted">{{ p.developer_email || '—' }}</td>
              <td class="px-4 py-2.5">
                <span class="rounded border border-steel-accent bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[11px] text-text-primary">
                  {{ p.plan_code || '—' }}
                </span>
              </td>
              <td class="px-4 py-2.5">
                <span class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase" :class="statusBadge(p.status)">
                  {{ p.status }}
                </span>
              </td>
              <td class="px-4 py-2.5 font-body-sm text-text-muted">{{ fmtDate(p.created_at) }}</td>
            </tr>
            <tr v-if="!loading && !projects.length">
              <td colspan="5" class="px-4 py-4 text-center font-body-sm text-body-sm text-text-muted">
                {{ l('No project matches this search.', 'Aucun projet ne correspond à cette recherche.') }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AdminPagination :page="page" :pages="pages" :total="total" :per-page="25" @change="(p: number) => { page = p; loadProjects() }" />
    </section>
  </div>
</template>
