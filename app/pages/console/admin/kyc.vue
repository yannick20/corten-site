<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l } = useI18n()
const { apiBase, authedFetch, developerId } = useConsole()

useHead({ title: computed(() => l('KYC Review — Corten Admin', 'Revue KYC — Admin Corten')) })

// ---------------------------------------------------------------------------
// Dossiers KYC (GET /console/admin/kyc?status=…)
// ---------------------------------------------------------------------------
interface AdminKyc {
  id: string
  developer_id: string
  email: string
  developer_name: string | null
  status: string
  rejection_reason: string | null
  account_type: string
  document_type: string | null
  document_front_id: string | null
  document_back_id: string | null
  selfie_file_id: string | null
  company_rccm_doc_id: string | null
  company_nui_doc_id: string | null
  company_scien_sciet_doc_id: string | null
  company_name: string | null
  company_reg_number: string | null
  company_vat_number: string | null
  address_line1: string | null
  city: string | null
  postal_code: string | null
  country: string | null
  submitted_at: string
}

const STATUSES = ['pending', 'in_review', 'verified', 'rejected'] as const
const statusFilter = ref<(typeof STATUSES)[number]>('pending')
const dossiers = ref<AdminKyc[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const actionError = ref<string | null>(null)

async function loadDossiers() {
  loading.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/kyc?status=${statusFilter.value}`)
    if (res.ok) dossiers.value = (await res.json())?.data ?? []
    else error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
onMounted(loadDossiers)
watch(statusFilter, loadDossiers)

// ---------------------------------------------------------------------------
// Décisions (POST /console/admin/kyc/{developer_id}/review)
// ---------------------------------------------------------------------------
const reviewingId = ref<string | null>(null)
const rejectOpen = ref<string | null>(null)
const rejectReason = ref('')

async function review(developerId: string, body: Record<string, unknown>) {
  reviewingId.value = developerId
  actionError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/kyc/${developerId}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok || res.status === 204) {
      rejectOpen.value = null
      rejectReason.value = ''
      await loadDossiers()
    } else {
      actionError.value = `HTTP ${res.status}${res.status === 404 ? ` — ${l('already reviewed', 'déjà examiné')}` : ''}`
    }
  } catch {
    actionError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    reviewingId.value = null
  }
}

function approve(developerId: string) {
  review(developerId, { decision: 'verified' })
}
function reject(developerId: string) {
  if (!rejectReason.value.trim()) return
  review(developerId, { decision: 'rejected', reason: rejectReason.value.trim() })
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('fr-FR')
}

// Documents selon le type de compte :
// - Particulier : FRONT + BACK + SELFIE
// - Entreprise : RCCM + NUI + SCIEN/SCIET
const DOCS = {
  individual: [
    { key: 'document_front_id', label: 'FRONT' },
    { key: 'document_back_id', label: 'BACK' },
    { key: 'selfie_file_id', label: 'SELFIE' },
  ],
  company: [
    { key: 'company_rccm_doc_id', label: 'RCCM' },
    { key: 'company_nui_doc_id', label: 'NUI' },
    { key: 'company_scien_sciet_doc_id', label: 'SCIEN / SCIET' },
  ],
} as const

function docsOf(d: AdminKyc): { id: string; label: string }[] {
  const keys = DOCS[d.account_type === 'company' ? 'company' : 'individual']
  return keys
    .map((doc) => ({ id: d[doc.key], label: doc.label }))
    .filter((x): x is { id: string; label: string } => Boolean(x.id))
}

// Aperçus de documents — fetch authentifié → blob URL (les <img> ne
// peuvent pas envoyer le header Bearer).
const docPreviews = ref<Record<string, string>>({})
const docTypes = ref<Record<string, string>>({})
const docErrors = ref<Record<string, boolean>>({})

async function loadDocPreview(id: string) {
  if (docPreviews.value[id] || docErrors.value[id]) return
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/kyc/docs/${id}`)
    if (!res.ok) {
      docErrors.value[id] = true
      return
    }
    const mime = res.headers.get('content-type') ?? 'application/octet-stream'
    docTypes.value[id] = mime
    docErrors.value[id] = false
    docPreviews.value[id] = URL.createObjectURL(await res.blob())
  } catch {
    docErrors.value[id] = true
  }
}
function accountLabel(t: string) {
  return t === 'individual' ? l('Individual', 'Particulier') : l('Company', 'Entreprise')
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">🪪</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('KYC Review', 'Revue KYC') }}</h1>
        <span class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted">/console/admin/kyc</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Examine developer identity dossiers and decide — approval unlocks project creation, key rotation and deletions for their account.',
            'Examinez les dossiers d’identité des développeurs et décidez — l’approbation débloque création de projet, rotation de clé et suppressions pour leur compte.')
        }}
      </p>
    </section>

    <!-- 2. Filtres de statut -->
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
          {{ s }}
        </button>
      </div>
      <button
        type="button"
        class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
        @click="loadDossiers"
      >
        ⟳ {{ l('Refresh', 'Actualiser') }}
      </button>
    </section>

    <div v-if="error" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ error }}</div>
    <div v-if="actionError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ actionError }}</div>

    <!-- 3. Liste des dossiers -->
    <div v-if="loading" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg text-center font-body-sm text-body-sm text-text-muted">
      {{ l('Loading…', 'Chargement…') }}
    </div>

    <section v-else-if="dossiers.length" class="flex flex-col gap-4">
      <article
        v-for="d in dossiers"
        :key="d.id"
        class="flex flex-col gap-4 rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md"
      >
        <!-- En-tête dossier -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-spark/50 bg-amber-spark/10 text-[16px] text-amber-spark">
              {{ d.account_type === 'individual' ? '👤' : '🏢' }}
            </div>
            <div>
              <div class="font-headline-sm text-headline-sm text-text-primary">{{ accountLabel(d.account_type) }} — {{ d.developer_name || d.email }}</div>
              <code class="font-code-inline text-[11px] text-text-muted">
                <a :href="`mailto:${d.email}`" class="text-rust-light hover:underline">{{ d.email }}</a> · {{ d.developer_id }}
              </code>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span class="rounded border border-steel-accent bg-charcoal-base px-2 py-0.5 font-label-caps text-label-caps uppercase text-text-muted">
              {{ d.status }}
            </span>
            <span class="font-body-sm text-[11px] text-text-muted">{{ l('submitted', 'soumis') }} {{ fmtDate(d.submitted_at) }}</span>
          </div>
        </div>

        <!-- Détails -->
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-2.5">
            <div class="font-label-caps text-label-caps text-text-muted">{{ l('Document', 'Document') }}</div>
            <div class="mt-0.5 font-code-inline font-body-sm text-body-sm text-text-primary">{{ d.document_type || '—' }}</div>
          </div>
          <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-2.5">
            <div class="font-label-caps text-label-caps text-text-muted">{{ l('Address', 'Adresse') }}</div>
            <div class="mt-0.5 truncate font-body-sm text-body-sm text-text-primary">
              {{ [d.address_line1, d.city, d.postal_code, d.country].filter(Boolean).join(', ') || '—' }}
            </div>
          </div>
          <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-2.5">
            <div class="font-label-caps text-label-caps text-text-muted">{{ l('Company', 'Entreprise') }}</div>
            <div class="mt-0.5 truncate font-body-sm text-body-sm text-text-primary">
              {{ d.company_name || '—' }}
              <span v-if="d.company_reg_number" class="font-code-inline text-[11px] text-text-muted">· {{ d.company_reg_number }}</span>
            </div>
          </div>
          <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-2.5">
            <div class="font-label-caps text-label-caps text-text-muted">VAT / NUI</div>
            <div class="mt-0.5 truncate font-code-inline font-body-sm text-body-sm text-text-primary">{{ d.company_vat_number || '—' }}</div>
          </div>
        </div>

        <!-- Motif de rejet précédent -->
        <div
          v-if="d.rejection_reason"
          class="rounded-lg border border-error/50 bg-error-container/30 px-3 py-2 font-body-sm text-body-sm text-error"
        >
          ⚠ {{ l('Previous rejection reason:', 'Motif du rejet précédent :') }} <strong>{{ d.rejection_reason }}</strong>
        </div>

        <!-- Pièces avec aperçus — selon le type de compte -->
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div
            v-for="doc in docsOf(d)"
            :key="doc.id"
            class="rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
          >
            <div class="mb-1.5 flex items-center justify-between gap-2">
              <span class="font-code-inline text-[11px] text-text-muted">{{ doc.label }} · {{ doc.id.slice(0, 8) }}…</span>
              <a
                v-if="docPreviews[doc.id]"
                :href="docPreviews[doc.id]"
                target="_blank"
                class="font-label-sm text-label-sm text-rust-light hover:underline"
              >{{ l('Open', 'Ouvrir') }} ↗</a>
            </div>
            <button
              v-if="!docPreviews[doc.id] && !docErrors[doc.id]"
              type="button"
              class="w-full cursor-pointer rounded border border-steel-accent bg-charcoal-base px-2.5 py-2 font-label-sm text-label-sm text-text-muted hover:border-rust-core hover:text-text-primary"
              @click="loadDocPreview(doc.id)"
            >
              {{ l('Decrypt & preview document', 'Déchiffrer et afficher le document') }}
            </button>
            <div v-else-if="docErrors[doc.id]" class="py-2 text-center font-body-sm text-[11px] text-error">
              {{ l('Cannot load document.', 'Impossible de charger le document.') }}
            </div>
            <div v-else class="overflow-hidden rounded border border-steel-accent/40 bg-charcoal-base">
              <img
                v-if="(docTypes[doc.id] ?? '').startsWith('image/')"
                :src="docPreviews[doc.id]"
                :alt="l('KYC document', 'Document KYC')"
                class="max-h-72 w-full object-contain"
              >
              <a v-else :href="docPreviews[doc.id]" target="_blank" class="block p-3 text-center font-label-md text-label-md text-rust-light hover:underline">
                {{ l('Open PDF document', 'Ouvrir le document PDF') }}
              </a>
            </div>
          </div>
        </div>

        <!-- Décision — uniquement sur les dossiers en attente (jamais son
             propre dossier : refusé par le backend ; verified/rejected :
             déjà examinés, le backend refuse toute re-décision) -->
        <div
          v-if="d.developer_id === developerId"
          class="flex items-center gap-2 border-t border-steel-accent/60 pt-3 font-body-sm text-[11px] text-amber-spark"
        >
          <span>🔒</span>
          {{ l('Your own dossier — another admin must review it (self-review is blocked).', 'Votre propre dossier — un autre admin doit l’examiner (auto-revue bloquée).') }}
        </div>
        <div
          v-else-if="d.status === 'verified'"
          class="flex items-center gap-2 border-t border-steel-accent/60 pt-3 font-body-sm text-[11px] text-emerald-400"
        >
          <span>✓</span>
          {{ l('Dossier approved — actions locked (create a new submission to update).', 'Dossier approuvé — actions verrouillées (une nouvelle soumission mettra à jour).') }}
        </div>
        <div
          v-else-if="d.status === 'rejected'"
          class="flex items-center gap-2 border-t border-steel-accent/60 pt-3 font-body-sm text-[11px] text-text-muted"
        >
          <span>ℹ</span>
          {{ l('Dossier rejected — the developer can submit a corrected version.', 'Dossier rejeté — le développeur peut soumettre une version corrigée.') }}
        </div>
        <div
          v-else
          class="flex flex-wrap items-center justify-between gap-3 border-t border-steel-accent/60 pt-3"
        >
          <button
            v-if="rejectOpen !== d.developer_id"
            type="button"
            :disabled="reviewingId === d.developer_id"
            class="rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
            @click="approve(d.developer_id)"
          >
            {{ reviewingId === d.developer_id ? '…' : l('✓ Approve (verified)', '✓ Approuver (verified)') }}
          </button>
          <span v-else />
          <button
            v-if="rejectOpen !== d.developer_id"
            type="button"
            class="rounded-lg border border-error/60 bg-error-container/40 px-4 py-2 font-label-md text-label-md text-error transition-colors hover:bg-error-container/70"
            @click="rejectOpen = d.developer_id; rejectReason = ''"
          >
            {{ l('✕ Reject…', '✕ Rejeter…') }}
          </button>

          <!-- Motif de rejet -->
          <div v-else class="flex w-full flex-wrap items-center justify-end gap-2">
            <input
              v-model="rejectReason"
              type="text"
              :placeholder="l('Rejection reason (required)', 'Motif du rejet (obligatoire)')"
              class="min-w-0 flex-1 rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary placeholder:text-text-muted/50 focus:border-rust-core focus:outline-none sm:max-w-sm"
              @keydown.enter="reject(d.developer_id)"
            >
            <button
              type="button"
              class="cursor-pointer rounded border border-steel-accent bg-charcoal-surface px-3 py-1.5 font-label-md text-label-md text-text-muted hover:text-text-primary"
              @click="rejectOpen = null"
            >
              {{ l('Cancel', 'Annuler') }}
            </button>
            <button
              type="button"
              :disabled="reviewingId === d.developer_id || !rejectReason.trim()"
              class="rounded-lg bg-error px-4 py-2 font-label-md text-label-md font-semibold text-on-error transition-colors hover:brightness-110 disabled:opacity-50"
              @click="reject(d.developer_id)"
            >
              {{ reviewingId === d.developer_id ? '…' : l('Confirm rejection', 'Confirmer le rejet') }}
            </button>
          </div>
        </div>
      </article>
    </section>

    <!-- État vide -->
    <section
      v-else
      class="flex flex-col items-center gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl text-center shadow-md"
    >
      <span class="font-code-inline text-[28px] text-amber-spark">✓</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('No dossier', 'Aucun dossier') }}</h2>
      <p class="font-body-md text-body-md text-text-muted">
        {{ l(`No KYC dossier with status “${statusFilter}”.`, `Aucun dossier KYC avec le statut « ${statusFilter} ».`) }}
      </p>
    </section>
  </div>
</template>
