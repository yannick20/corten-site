<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l, locale } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Developers — Corten Admin', 'Développeurs — Admin Corten')) })

interface AdminDeveloper {
  id: string
  email: string
  name: string | null
  is_admin: boolean
  verify_compte: boolean
  status: string
  kyc_status: string
  projects: number
  created_at: string
}

const search = ref('')
const page = ref(1)
const pages = ref(1)
const total = ref(0)
const developers = ref<AdminDeveloper[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

async function loadDevelopers() {
  loading.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/developers?search=${encodeURIComponent(search.value)}&page=${page.value}&per_page=25`)
    if (res.ok) {
        const d = (await res.json())?.data ?? {}
        developers.value = d.items ?? []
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
onMounted(loadDevelopers)
let debounce: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(debounce)
  debounce = setTimeout(() => { page.value = 1; loadDevelopers() }, 400)
})

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(locale.value === 'fr' ? 'fr-FR' : 'en-US')
}
function kycBadge(s: string) {
  if (!s) return { label: l('Not submitted', 'Non soumis'), cls: 'bg-charcoal-base text-text-muted' }
  if (s === 'verified') return { label: 'verified', cls: 'bg-emerald-400/15 text-emerald-400' }
  if (s === 'rejected') return { label: 'rejected', cls: 'bg-error-container/60 text-error' }
  return { label: s, cls: 'bg-amber-spark/15 text-amber-spark' }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">👥</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Developers', 'Développeurs') }}</h1>
        <span class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted">/console/admin/developers</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('All developer accounts — KYC status, email verification, admin flag and project count.',
            'Tous les comptes développeurs — statut KYC, vérification email, drapeau admin et nombre de projets.')
        }}
      </p>
    </section>

    <!-- 2. Recherche -->
    <section class="flex flex-wrap items-center justify-between gap-3">
      <input
        v-model="search"
        type="text"
        :placeholder="l('Search by email or name…', 'Rechercher par email ou nom…')"
        class="w-full max-w-sm rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary placeholder:text-text-muted/50 focus:border-rust-core focus:outline-none"
      >
      <button
        type="button"
        class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
        @click="loadDevelopers"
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
              <th class="px-4 py-2.5">{{ l('Developer', 'Développeur') }}</th>
              <th class="px-4 py-2.5">{{ l('Status', 'Statut') }}</th>
              <th class="px-4 py-2.5">KYC</th>
              <th class="px-4 py-2.5">{{ l('Email verified', 'Email vérifié') }}</th>
              <th class="px-4 py-2.5">{{ l('Projects', 'Projets') }}</th>
              <th class="px-4 py-2.5">{{ l('Created', 'Créé le') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
            <tr v-for="d in developers" :key="d.id" class="transition-colors hover:bg-rust-core/5">
              <td class="px-4 py-2.5">
                <div class="flex items-center gap-2">
                  <span class="font-medium text-text-primary">{{ d.name || d.email }}</span>
                  <span
                    v-if="d.is_admin"
                    class="rounded border border-amber-spark/50 bg-amber-spark/15 px-1.5 py-0.5 font-label-caps text-[10px] uppercase text-amber-spark"
                  >Admin</span>
                </div>
                <code class="font-code-inline text-[11px] text-text-muted">{{ d.email }} · {{ d.id.slice(0, 8) }}…</code>
              </td>
              <td class="px-4 py-2.5 font-body-sm text-text-muted">{{ d.status }}</td>
              <td class="px-4 py-2.5">
                <span class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase" :class="kycBadge(d.kyc_status).cls">
                  {{ kycBadge(d.kyc_status).label }}
                </span>
              </td>
              <td class="px-4 py-2.5">{{ d.verify_compte ? '✓' : '—' }}</td>
              <td class="px-4 py-2.5 font-code-inline text-text-primary">{{ d.projects }}</td>
              <td class="px-4 py-2.5 font-body-sm text-text-muted">{{ fmtDate(d.created_at) }}</td>
            </tr>
            <tr v-if="!loading && !developers.length">
              <td colspan="6" class="px-4 py-4 text-center font-body-sm text-body-sm text-text-muted">
                {{ l('No developer matches this search.', 'Aucun développeur ne correspond à cette recherche.') }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AdminPagination :page="page" :pages="pages" :total="total" :per-page="25" @change="(p: number) => { page = p; loadDevelopers() }" />
    </section>
  </div>
</template>
