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
const detail = ref<AdminDeveloper | null>(null)
const savingStatus = ref<string | null>(null)

// Fiche complète (profil + projets) — GET /console/admin/developers/{id}
interface AdminProjectLite {
  id: string
  name: string
  status: string
  plan_code: string | null
}
interface DeveloperProfile {
  full_name: string | null
  company: string | null
  country: string | null
  city: string | null
  phone: string | null
  website: string | null
  bio: string | null
  timezone: string | null
}
interface DeveloperDetail extends AdminDeveloper {
  profile: DeveloperProfile | null
  projects: AdminProjectLite[]
}
const detailFull = ref<DeveloperDetail | null>(null)
const detailLoading = ref(false)

async function openDetail(d: AdminDeveloper) {
  detail.value = d
  detailFull.value = null
  detailLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/developers/${d.id}`)
    if (res.ok) detailFull.value = (await res.json())?.data ?? null
  } catch { /* le modal de base reste affiché */ } finally {
    detailLoading.value = false
  }
}

async function setStatus(d: AdminDeveloper, status: string) {
  savingStatus.value = d.id
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/developers/${d.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (res.ok || res.status === 204) {
      if (detail.value?.id === d.id) detail.value = { ...d, status }
      if (detailFull.value?.id === d.id) detailFull.value = { ...detailFull.value, status }
      await loadDevelopers()
    } else {
      error.value = `HTTP ${res.status}`
    }
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    savingStatus.value = null
  }
}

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
              <th class="px-4 py-2.5 text-right">{{ l('Actions', 'Actions') }}</th>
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
              <td class="px-4 py-2.5">
                <span
                  class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                  :class="d.status === 'active' ? 'bg-emerald-400/15 text-emerald-400' : d.status === 'suspended' ? 'bg-error-container/60 text-error' : 'bg-charcoal-base text-text-muted'"
                >
                  {{ d.status === 'suspended' ? l('blocked', 'bloqué') : d.status }}
                </span>
              </td>
              <td class="px-4 py-2.5">
                <span class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase" :class="kycBadge(d.kyc_status).cls">
                  {{ kycBadge(d.kyc_status).label }}
                </span>
              </td>
              <td class="px-4 py-2.5">{{ d.verify_compte ? '✓' : '—' }}</td>
              <td class="px-4 py-2.5 font-code-inline text-text-primary">{{ d.projects }}</td>
              <td class="px-4 py-2.5 font-body-sm text-text-muted">{{ fmtDate(d.created_at) }}</td>
              <td class="px-4 py-2.5 text-right">
                <div class="inline-flex items-center gap-2">
                  <button
                    type="button"
                    class="cursor-pointer rounded border border-steel-accent bg-charcoal-base px-2 py-1 font-label-sm text-label-sm text-text-primary transition-colors hover:border-rust-core"
                    @click="openDetail(d)"
                  >
                    {{ l('Details', 'Détails') }}
                  </button>
                  <button
                    v-if="d.status === 'active'"
                    type="button"
                    :disabled="savingStatus === d.id"
                    class="cursor-pointer rounded border border-error/60 bg-error-container/40 px-2 py-1 font-label-sm text-label-sm text-error transition-colors hover:bg-error-container/70 disabled:opacity-50"
                    @click="setStatus(d, 'suspended')"
                  >
                    {{ savingStatus === d.id ? '…' : l('Block', 'Bloquer') }}
                  </button>
                  <button
                    v-else-if="d.status === 'suspended'"
                    type="button"
                    :disabled="savingStatus === d.id"
                    class="cursor-pointer rounded border border-emerald-400/50 bg-emerald-400/10 px-2 py-1 font-label-sm text-label-sm text-emerald-400 transition-colors hover:bg-emerald-400/20 disabled:opacity-50"
                    @click="setStatus(d, 'active')"
                  >
                    {{ savingStatus === d.id ? '…' : l('Activate', 'Activer') }}
                  </button>
                  <span v-else class="font-body-sm text-[11px] text-text-muted">{{ l('pending signup', 'inscription en cours') }}</span>
                </div>
              </td>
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
    <!-- Modal détail du compte -->
    <Teleport to="body">
      <div
        v-if="detail"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        @click.self="detail = null"
      >
        <div class="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-6 shadow-2xl">
          <div class="mb-4 flex items-center justify-between">
            <div>
              <span class="font-label-caps text-[10px] uppercase text-amber-spark">{{ l('Developer account', 'Compte développeur') }}</span>
              <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ detail.name || detail.email }}</h3>
            </div>
            <button type="button" class="cursor-pointer text-text-muted hover:text-text-primary" @click="detail = null">✕</button>
          </div>

          <div class="flex flex-col gap-2.5">
            <div class="rounded-lg border border-steel-accent bg-code-surface p-3 font-body-sm text-body-sm">
              <div class="flex justify-between gap-2"><span class="text-text-muted">Email</span><span class="text-text-primary">{{ detail.email }}</span></div>
              <div class="mt-1 flex justify-between gap-2"><span class="text-text-muted">ID</span><code class="font-code-inline text-[11px] text-text-primary">{{ detail.id }}</code></div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div class="rounded-lg border border-steel-accent bg-code-surface p-2.5">
                <div class="font-label-caps text-label-caps text-text-muted">{{ l('Account status', 'Statut du compte') }}</div>
                <span
                  class="mt-1 inline-block rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                  :class="detail.status === 'active' ? 'bg-emerald-400/15 text-emerald-400' : detail.status === 'suspended' ? 'bg-error-container/60 text-error' : 'bg-charcoal-base text-text-muted'"
                >
                  {{ detail.status === 'suspended' ? l('blocked', 'bloqué') : detail.status }}
                </span>
              </div>
              <div class="rounded-lg border border-steel-accent bg-code-surface p-2.5">
                <div class="font-label-caps text-label-caps text-text-muted">KYC</div>
                <span class="mt-1 inline-block rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase" :class="kycBadge(detail.kyc_status).cls">
                  {{ kycBadge(detail.kyc_status).label }}
                </span>
              </div>
              <div class="rounded-lg border border-steel-accent bg-code-surface p-2.5">
                <div class="font-label-caps text-label-caps text-text-muted">{{ l('Email verified', 'Email vérifié') }}</div>
                <div class="mt-1 text-text-primary">{{ detail.verify_compte ? '✓' : '—' }}</div>
              </div>
              <div class="rounded-lg border border-steel-accent bg-code-surface p-2.5">
                <div class="font-label-caps text-label-caps text-text-muted">{{ l('Role', 'Rôle') }}</div>
                <div class="mt-1 text-text-primary">{{ detail.is_admin ? 'Admin' : l('Developer', 'Développeur') }}</div>
              </div>
              <div class="rounded-lg border border-steel-accent bg-code-surface p-2.5">
                <div class="font-label-caps text-label-caps text-text-muted">{{ l('Projects', 'Projets') }}</div>
                <div class="mt-1 font-code-inline text-text-primary">{{ detail.projects }}</div>
              </div>
              <div class="rounded-lg border border-steel-accent bg-code-surface p-2.5">
                <div class="font-label-caps text-label-caps text-text-muted">{{ l('Created', 'Créé le') }}</div>
                <div class="mt-1 font-body-sm text-[12px] text-text-primary">{{ fmtDate(detail.created_at) }}</div>
              </div>
            </div>

            <!-- Fiche complète (profil + projets) -->
            <div v-if="detailLoading" class="rounded-lg border border-steel-accent bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
              {{ l('Loading full profile…', 'Chargement du profil complet…') }}
            </div>
            <template v-else-if="detailFull">
              <div v-if="detailFull.profile" class="rounded-lg border border-steel-accent bg-code-surface p-3">
                <div class="mb-2 font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Profile', 'Profil') }}</div>
                <div class="flex flex-col gap-1 font-body-sm text-body-sm">
                  <div class="flex justify-between gap-2"><span class="text-text-muted">{{ l('Full name', 'Nom complet') }}</span><span class="text-text-primary">{{ detailFull.profile.full_name || '—' }}</span></div>
                  <div class="flex justify-between gap-2"><span class="text-text-muted">{{ l('Company', 'Société') }}</span><span class="text-text-primary">{{ detailFull.profile.company || '—' }}</span></div>
                  <div class="flex justify-between gap-2"><span class="text-text-muted">{{ l('Phone', 'Téléphone') }}</span><span class="font-code-inline text-[12px] text-text-primary">{{ detailFull.profile.phone || '—' }}</span></div>
                  <div class="flex justify-between gap-2"><span class="text-text-muted">{{ l('Location', 'Localisation') }}</span><span class="text-text-primary">{{ [detailFull.profile.city, detailFull.profile.country].filter(Boolean).join(', ') || '—' }}</span></div>
                  <div class="flex justify-between gap-2"><span class="text-text-muted">{{ l('Website', 'Site web') }}</span><span class="text-text-primary">{{ detailFull.profile.website || '—' }}</span></div>
                  <div class="flex justify-between gap-2"><span class="text-text-muted">{{ l('Timezone', 'Fuseau') }}</span><span class="font-code-inline text-[12px] text-text-primary">{{ detailFull.profile.timezone || '—' }}</span></div>
                  <div v-if="detailFull.profile.bio" class="mt-1 border-t border-steel-accent/40 pt-1.5 text-text-muted">{{ detailFull.profile.bio }}</div>
                </div>
              </div>

              <div class="rounded-lg border border-steel-accent bg-code-surface p-3">
                <div class="mb-2 font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Projects', 'Projets') }} ({{ detailFull.projects.length }})</div>
                <div class="flex flex-col gap-1.5">
                  <div
                    v-for="p in detailFull.projects"
                    :key="p.id"
                    class="flex items-center justify-between gap-2 rounded border border-steel-accent/60 bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm"
                  >
                    <div class="min-w-0">
                      <div class="truncate text-text-primary">{{ p.name }}</div>
                      <code class="font-code-inline text-[10px] text-text-muted">{{ p.id.slice(0, 10) }}…</code>
                    </div>
                    <div class="flex shrink-0 items-center gap-1.5">
                      <span class="rounded border border-steel-accent bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] text-text-primary">{{ p.plan_code || '—' }}</span>
                      <span
                        class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                        :class="p.status === 'archived' ? 'bg-charcoal-base text-text-muted' : 'bg-emerald-400/15 text-emerald-400'"
                      >{{ p.status }}</span>
                    </div>
                  </div>
                  <div v-if="!detailFull.projects.length" class="text-center text-text-muted">
                    {{ l('No projects.', 'Aucun projet.') }}
                  </div>
                </div>
              </div>

            </template>
            <div class="flex items-center justify-between gap-2 border-t border-steel-accent/60 pt-3">
              <p class="font-body-sm text-[11px] text-text-muted">
                {{ l('Blocking prevents new logins immediately (existing JWTs stay valid until expiry).', 'Le blocage empêche immédiatement les nouvelles connexions (les JWT existants restent valides jusqu’à expiration).') }}
              </p>
              <button
                v-if="detail.status !== 'pending'"
                type="button"
                :disabled="savingStatus === detail.id"
                class="shrink-0 rounded-lg px-3 py-1.5 font-label-md text-label-md font-semibold transition-colors disabled:opacity-50"
                :class="detail.status === 'active'
                  ? 'border border-error/60 bg-error-container/40 text-error hover:bg-error-container/70'
                  : 'border border-emerald-400/50 bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/20'"
                @click="setStatus(detail, detail.status === 'active' ? 'suspended' : 'active')"
              >
                {{ savingStatus === detail.id ? '…' : (detail.status === 'active' ? l('Block account', 'Bloquer le compte') : l('Activate account', 'Activer le compte')) }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
