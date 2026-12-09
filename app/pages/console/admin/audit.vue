<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l, locale } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Audit Log — Corten Admin', 'Journal d’audit — Admin Corten')) })

interface AuditLog {
  id: string
  developer_id: string | null
  project_id: string | null
  action: string
  target: string
  ip: string
  success: boolean
  details: Record<string, unknown>
  created_at: string
}

const actionFilter = ref('')
const page = ref(1)
const pages = ref(1)
const total = ref(0)
const logs = ref<AuditLog[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

const ACTION_GROUPS = [
  'auth.login', 'auth.login_failed', 'auth.signup',
  'auth.mfa_challenge', 'auth.recovery_used', 'auth.mfa_email_toggle',
  'auth.mfa_totp_enabled', 'auth.mfa_totp_disabled', 'auth.recovery_regenerated',
  'auth.password_changed',
  'admin.developer_blocked', 'admin.developer_unblocked', 'admin.plan_updated', 'admin.kyc_reviewed',
] as const

async function loadLogs() {
  loading.value = true
  error.value = null
  try {
    const qs = new URLSearchParams({ page: String(page.value), per_page: '25' })
    if (actionFilter.value) qs.set('action', actionFilter.value)
    const res = await authedFetch(`${apiBase.value}/console/admin/audit-logs?${qs}`)
    if (res.ok) {
      const d = (await res.json())?.data ?? {}
      logs.value = d.items ?? []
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
onMounted(loadLogs)
watch(actionFilter, () => {
  page.value = 1
  loadLogs()
})

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString(locale.value === 'fr' ? 'fr-FR' : 'en-US')
}

function actionClass(action: string) {
  if (action.endsWith('_failed')) return 'text-error'
  if (action === 'auth.recovery_used' || action.includes('blocked')) return 'text-amber-spark'
  return 'text-on-surface-variant'
}
</script>

<template>
  <div class="flex flex-col gap-space-md">
    <header class="flex flex-wrap items-center justify-between gap-space-md">
      <div>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Audit Log', 'Journal d’audit') }}</h1>
        <p class="font-body-sm text-body-sm text-text-muted">
          {{ l('Append-only security trail — who did what, when, from where.', 'Piste de sécurité append-only — qui a fait quoi, quand, depuis où.') }}
        </p>
      </div>
      <span class="rounded-full bg-surface-container-high px-space-sm py-1 font-label-caps text-label-caps text-amber-spark">
        {{ total }} {{ l('entries', 'entrées') }}
      </span>
    </header>

    <p v-if="error" class="rounded bg-error-container/40 px-space-sm py-space-xs font-body-sm text-body-sm text-error">{{ error }}</p>

    <div class="flex flex-wrap items-center gap-space-sm">
      <select
        v-model="actionFilter"
        class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
      >
        <option value="">{{ l('All actions', 'Toutes les actions') }}</option>
        <option v-for="a in ACTION_GROUPS" :key="a" :value="a">{{ a }}</option>
      </select>
    </div>

    <div class="overflow-x-auto rounded-xl border border-steel-accent bg-charcoal-surface shadow-md">
      <table class="w-full min-w-[720px] text-left">
        <thead>
          <tr class="border-b border-steel-accent/60">
            <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Date', 'Date') }}</th>
            <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">Action</th>
            <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Target', 'Cible') }}</th>
            <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Developer', 'Développeur') }}</th>
            <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">IP</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="5" class="px-space-md py-space-lg text-center font-body-md text-body-md text-text-muted">…</td></tr>
          <tr v-else-if="!logs.length"><td colspan="5" class="px-space-md py-space-lg text-center font-body-md text-body-md text-text-muted">{{ l('No entries yet.', 'Aucune entrée pour le moment.') }}</td></tr>
          <tr v-for="log in logs" :key="log.id" class="border-b border-steel-accent/30 last:border-0">
            <td class="whitespace-nowrap px-space-md py-space-xs font-body-sm text-body-sm text-text-muted">{{ fmtDate(log.created_at) }}</td>
            <td class="px-space-md py-space-xs">
              <span class="font-code-inline text-code-inline" :class="actionClass(log.action)">{{ log.action }}</span>
              <span v-if="!log.success" class="ml-1 font-label-caps text-label-caps text-error">✗</span>
            </td>
            <td class="px-space-md py-space-xs font-body-sm text-body-sm text-on-surface">{{ log.target }}</td>
            <td class="px-space-md py-space-xs font-code-inline text-code-inline text-text-muted">{{ log.developer_id?.slice(0, 8) ?? '—' }}</td>
            <td class="px-space-md py-space-xs font-code-inline text-code-inline text-text-muted">{{ log.ip || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="pages > 1" class="flex items-center justify-center gap-space-sm">
      <button
        type="button"
        :disabled="page <= 1"
        class="cursor-pointer rounded-lg border border-steel-accent px-space-sm py-space-xs font-label-md text-label-md text-on-surface-variant hover:text-on-surface disabled:opacity-40"
        @click="page--; loadLogs()"
      >
        ←
      </button>
      <span class="font-label-md text-label-md text-text-muted">{{ page }} / {{ pages }}</span>
      <button
        type="button"
        :disabled="page >= pages"
        class="cursor-pointer rounded-lg border border-steel-accent px-space-sm py-space-xs font-label-md text-label-md text-on-surface-variant hover:text-on-surface disabled:opacity-40"
        @click="page++; loadLogs()"
      >
        →
      </button>
    </div>
  </div>
</template>
