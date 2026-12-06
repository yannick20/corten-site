<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l, locale } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Contact Inquiries — Corten Admin', 'Demandes de contact — Admin Corten')) })

interface AdminInquiry {
  id: string
  ticket_number: string
  topic: string
  full_name: string
  work_email: string
  company: string
  scale: string | null
  deployment: string | null
  message: string
  nda_requested: boolean
  status: string
  created_at: string
}

const STATUSES = ['', 'new', 'handled', 'closed'] as const
const statusFilter = ref<string>('')
const page = ref(1)
const pages = ref(1)
const total = ref(0)
const inquiries = ref<AdminInquiry[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const savingId = ref<string | null>(null)

async function loadInquiries() {
  loading.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/contact-inquiries?status=${encodeURIComponent(statusFilter.value)}&page=${page.value}&per_page=25`)
    if (res.ok) {
      const d = (await res.json())?.data ?? {}
      inquiries.value = d.items ?? []
      page.value = d.page ?? 1
      pages.value = d.pages ?? 1
      total.value = d.total ?? 0
    } else {
      error.value = `HTTP ${res.status}`
    }
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
onMounted(loadInquiries)
watch(statusFilter, () => {
  page.value = 1
  loadInquiries()
})

async function setStatus(inquiry: AdminInquiry, status: string) {
  savingId.value = inquiry.id
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/contact-inquiries/${inquiry.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (res.ok || res.status === 204) await loadInquiries()
    else error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    savingId.value = null
  }
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString(locale.value === 'fr' ? 'fr-FR' : 'en-US')
}
function statusBadge(s: string) {
  if (s === 'new') return 'bg-amber-spark/15 text-amber-spark'
  if (s === 'handled') return 'bg-emerald-400/15 text-emerald-400'
  return 'bg-charcoal-base text-text-muted'
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">📬</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Contact Inquiries', 'Demandes de contact') }}</h1>
        <span class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted">/console/admin/contact-inquiries</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Inquiries from the website contact form (Enterprise, self-hosted, migration…) — mark them handled or closed.',
            'Demandes issues du formulaire de contact du site (Enterprise, auto-hébergé, migration…) — marquez-les traitées ou closes.')
        }}
      </p>
    </section>

    <!-- 2. Filtres -->
    <section class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-1.5">
        <button
          v-for="s in STATUSES"
          :key="s"
          type="button"
          class="cursor-pointer rounded-lg border px-3 py-1.5 font-label-md text-label-md transition-colors"
          :class="statusFilter === s
            ? 'border-amber-spark bg-amber-spark/15 text-amber-spark'
            : 'border-steel-accent bg-charcoal-surface text-text-muted hover:text-text-primary'"
          @click="statusFilter = s"
        >
          {{ s || l('All', 'Toutes') }}
        </button>
      </div>
      <button
        type="button"
        class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
        @click="loadInquiries"
      >
        ⟳ {{ l('Refresh', 'Actualiser') }}
      </button>
    </section>

    <div v-if="error" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ error }}</div>
    <div v-if="loading && !inquiries.length" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg text-center font-body-sm text-body-sm text-text-muted">
      {{ l('Loading…', 'Chargement…') }}
    </div>

    <!-- 3. Cartes demandes -->
    <section v-if="inquiries.length" class="flex flex-col gap-4">
      <article
        v-for="iq in inquiries"
        :key="iq.id"
        class="flex flex-col gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <code class="font-code-inline text-[12px] text-amber-spark">{{ iq.ticket_number }}</code>
            <span class="rounded border border-steel-accent bg-charcoal-base px-1.5 py-0.5 font-label-caps text-[10px] uppercase text-text-muted">{{ iq.topic }}</span>
            <span
              v-if="iq.nda_requested"
              class="rounded border border-steel-accent bg-charcoal-base px-1.5 py-0.5 font-label-caps text-[10px] uppercase text-amber-spark"
            >NDA</span>
          </div>
          <span class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase" :class="statusBadge(iq.status)">{{ iq.status }}</span>
        </div>

        <div class="flex flex-wrap gap-x-6 gap-y-1 font-body-sm text-body-sm">
          <span class="text-text-primary"><strong>{{ iq.full_name }}</strong> · {{ iq.company }}</span>
          <a :href="`mailto:${iq.work_email}`" class="font-code-inline text-[12px] text-rust-light hover:underline">{{ iq.work_email }}</a>
          <span class="text-text-muted">{{ fmtDate(iq.created_at) }}</span>
        </div>

        <p class="rounded-lg border border-steel-accent/60 bg-code-surface p-2.5 font-body-sm text-body-sm text-text-muted">{{ iq.message }}</p>

        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-steel-accent/60 pt-3">
          <span v-if="iq.scale || iq.deployment" class="font-body-sm text-[11px] text-text-muted">
            {{ iq.scale }} · {{ iq.deployment }}
          </span>
          <span v-else />
          <div class="flex items-center gap-2">
            <button
              v-if="iq.status !== 'handled'"
              type="button"
              :disabled="savingId === iq.id"
              class="cursor-pointer rounded border border-emerald-400/50 bg-emerald-400/10 px-2.5 py-1.5 font-label-md text-label-md text-emerald-400 transition-colors hover:bg-emerald-400/20 disabled:opacity-50"
              @click="setStatus(iq, 'handled')"
            >
              {{ l('Mark handled', 'Marquer traitée') }}
            </button>
            <button
              v-if="iq.status !== 'closed'"
              type="button"
              :disabled="savingId === iq.id"
              class="cursor-pointer rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-label-md text-label-md text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
              @click="setStatus(iq, 'closed')"
            >
              {{ l('Close', 'Clore') }}
            </button>
            <button
              v-if="iq.status !== 'new'"
              type="button"
              :disabled="savingId === iq.id"
              class="cursor-pointer rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-label-md text-label-md text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
              @click="setStatus(iq, 'new')"
            >
              {{ l('Reopen', 'Réouvrir') }}
            </button>
          </div>
        </div>
      </article>

      <div class="rounded-xl border border-steel-accent bg-charcoal-surface">
        <AdminPagination :page="page" :pages="pages" :total="total" :per-page="25" @change="(p: number) => { page = p; loadInquiries() }" />
      </div>
    </section>

    <!-- État vide -->
    <section
      v-else-if="!loading"
      class="flex flex-col items-center gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl text-center shadow-md"
    >
      <span class="font-code-inline text-[28px] text-amber-spark">📬</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('No inquiry', 'Aucune demande') }}</h2>
      <p class="font-body-md text-body-md text-text-muted">
        {{ l(`No contact inquiry with status “${statusFilter || 'any'}”.`, `Aucune demande de contact avec le statut « ${statusFilter || 'quelconque'} ».`) }}
      </p>
    </section>
  </div>
</template>
