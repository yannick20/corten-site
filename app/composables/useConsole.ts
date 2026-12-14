export interface ConsoleProject {
  id: string
  name: string
  created_at?: string
  status?: string // active | archived
  api_key?: string | null
}

export interface ProjectUsage {
  project_id: string
  period: string
  requests: number
  documents: number
  storage_bytes: number
  pushes: number
  users: number
  ws_peak: number
  // Plan actif du projet (table plans) — limites en base
  plan_code?: string
  max_requests?: number
  max_documents?: number
  max_storage_bytes?: number
  max_users?: number
  max_pushes?: number
  max_ws_connections?: number
}

export interface ConsoleEdgeFunction {
  id: string
  name: string
  version: number
  verify_jwt: boolean
  timeout_ms: number
  secret_keys: string[]
  enabled: boolean
  updated_at?: string
}

export interface ConsoleCronJob {
  id: string
  name: string
  schedule: string
  target_type: string
  enabled: boolean
  next_run_at: string
  last_run_at?: string | null
  last_status?: string | null
}

export interface ConsoleRule {
  collection: string
  rule_text?: string
  read?: string
  write?: string
  encrypt?: boolean
}

export interface ConsoleSession {
  id: string
  device_name?: string | null
  platform?: string | null
  created_at: string
}

export interface ServerHealth {
  ok: boolean
  latencyMs: number | null
  checkedAt: string | null
}

export interface ConsoleKyc {
  id: string
  status: 'pending' | 'in_review' | 'verified' | 'rejected'
  account_type: 'individual' | 'company'
  rejection_reason?: string | null
  submitted_at: string
  reviewed_at?: string | null
  company_name?: string | null
}

export interface SubmitKycInput {
  account_type: 'individual' | 'company'
  document_type: 'passport' | 'id_card' | 'driver_license'
  company_name?: string
  company_reg_number?: string
  address_line1: string
  city: string
  postal_code?: string
  country: string
}

export function useConsole() {
  const config = useRuntimeConfig()
  const apiBase = computed(() => String(config.public.apiUrl || 'http://localhost:8080').replace(/\/$/, ''))

  const token = useCookie<string | null>('corten-console-token', { sameSite: 'lax', path: '/' })
  const refreshToken = useCookie<string | null>('corten-console-refresh', { sameSite: 'lax', path: '/' })
  const developerId = useCookie<string | null>('corten-console-dev-id', { sameSite: 'lax', path: '/' })
  const developerEmail = useCookie<string | null>('corten-console-email', { sameSite: 'lax', path: '/' })
  const selectedProjectId = useCookie<string | null>('corten-console-project', { sameSite: 'lax', path: '/' })

  const projects = useState<ConsoleProject[]>('console-projects', () => [])
  const projectsLoading = useState<boolean>('console-projects-loading', () => false)
  const projectsError = useState<string | null>('console-projects-error', () => null)
  // Remember freshly generated api_keys in memory (only returned once at create/rotate)
  const revealedKeys = useState<Record<string, string>>('console-revealed-keys', () => ({}))

  // Live telemetry for the active project
  const usage = useState<ProjectUsage | null>('console-usage', () => null)
  const functionsList = useState<ConsoleEdgeFunction[]>('console-functions', () => [])
  const functionsAvailable = useState<boolean>('console-functions-available', () => true)
  const cronJobs = useState<ConsoleCronJob[]>('console-cron-jobs', () => [])
  const rulesList = useState<ConsoleRule[]>('console-rules', () => [])
  const sessions = useState<ConsoleSession[]>('console-sessions', () => [])
  const health = useState<ServerHealth>('console-health', () => ({
    ok: false,
    latencyMs: null,
    checkedAt: null,
  }))
  const kyc = useState<ConsoleKyc | null>('console-kyc', () => null)
  const kycLoaded = useState<boolean>('console-kyc-loaded', () => false)
  const kycModalOpen = useState<boolean>('console-kyc-modal', () => false)
  const dashboardLoading = useState<boolean>('console-dashboard-loading', () => false)

  const isAuthenticated = computed(() => Boolean(token.value))
  const kycStatus = computed<'not_submitted' | 'pending' | 'in_review' | 'verified' | 'rejected'>(
    () => kyc.value?.status ?? 'not_submitted',
  )
  const isKycVerified = computed(() => kyc.value?.status === 'verified')

  const activeProject = computed<ConsoleProject | null>(() => {
    if (!projects.value.length) return null
    const found = projects.value.find((p) => p.id === selectedProjectId.value)
    return found ?? projects.value[0] ?? null
  })

  const activeApiKey = computed<string | null>(() => {
    const proj = activeProject.value
    if (!proj) return null
    return revealedKeys.value[proj.id] ?? proj.api_key ?? null
  })

  const usageRequestsPercent = computed(() => {
    const reqs = usage.value?.requests ?? 0
    const max = usage.value?.max_requests ?? 100_000
    return Math.min(Math.round((reqs / max) * 1000) / 10, 100)
  })

  // Modal « Choisissez votre plan » partagé (Paramètres + sidebar console)
  const upgradeModalOpen = useState<boolean>('console-upgrade-modal', () => false)

  // Photo de profil partagée (topbar, header, paramètres) — cache-bust
  // à chaque refresh pour forcer le rechargement après un changement.
  const avatarUrl = useState<string | null>('console-avatar-url', () => null)

  // Rôle exclusif du compte : true = ADMIN (équipe Corten) — la partie
  // développeur est bloquée côté backend ; false = développeur.
  const isAdminAccount = useState<boolean>('console-is-admin', () => false)

  const refreshAvatar = async () => {
    if (!token.value) {
      avatarUrl.value = null
      isAdminAccount.value = false
      return
    }
    try {
      const res = await authedFetch(`${apiBase.value}/console/profile`)
      if (res.ok) {
        const d = (await res.json())?.data ?? {}
        avatarUrl.value = d.avatar_url
          ? `${apiBase.value}/console/profile/avatar?t=${Date.now()}`
          : null
        isAdminAccount.value = d.is_admin === true
      } else {
        // Non-200 (401/403/…) : fail-safe — un compte qu'on ne peut pas
        // qualifier n'est pas traité comme admin (sinon le `true` d'une
        // session admin précédente traîne et expédie le dev vers /console/admin).
        isAdminAccount.value = false
      }
    } catch {
      isAdminAccount.value = false
    }
  }

  const initials = computed(() => {
    const mail = developerEmail.value || 'AL'
    const prefix = mail.split('@')[0] || 'AL'
    return prefix.slice(0, 2).toUpperCase()
  })

  function authHeaders(): Record<string, string> {
    return token.value ? { Authorization: `Bearer ${token.value}` } : {}
  }

  function clearSession() {
    token.value = null
    refreshToken.value = null
    developerId.value = null
    developerEmail.value = null
    selectedProjectId.value = null
    projects.value = []
    usage.value = null
    functionsList.value = []
    cronJobs.value = []
    rulesList.value = []
    sessions.value = []
    kyc.value = null
    kycLoaded.value = false
    kycModalOpen.value = false
    revealedKeys.value = {}
    projectsError.value = null
    avatarUrl.value = null
    isAdminAccount.value = false
  }

  let refreshPromise: Promise<boolean> | null = null

  async function tryRefreshSession(): Promise<boolean> {
    if (!refreshToken.value) return false
    if (refreshPromise) return refreshPromise
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${apiBase.value}/console/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            refresh_token: refreshToken.value,
            device_name: 'Corten Web Console',
            platform: 'web',
          }),
        })
        if (!res.ok) return false
        const body = await res.json()
        const data = body?.data ?? body
        if (!data?.access_token) return false
        token.value = data.access_token
        if (data.refresh_token) refreshToken.value = data.refresh_token
        if (data.developer_id) developerId.value = data.developer_id
        return true
      } catch {
        return false
      } finally {
        refreshPromise = null
      }
    })()
    return refreshPromise
  }

  async function forceLogoutToLogin() {
    clearSession()
    if (import.meta.client) {
      await navigateTo('/login?expired=1', { replace: true })
    }
  }

  /** Fetch helper with automatic 401 refresh + forced logout redirect on expiry. */
  async function authedFetch(url: string, init: RequestInit = {}): Promise<Response> {
    const headers: Record<string, string> = {
      ...(init.headers as Record<string, string> | undefined),
      ...authHeaders(),
    }
    const res = await fetch(url, { ...init, headers })
    if (res.status !== 401) return res

    const refreshed = await tryRefreshSession()
    if (refreshed) {
      const retryHeaders: Record<string, string> = {
        ...(init.headers as Record<string, string> | undefined),
        ...authHeaders(),
      }
      const retry = await fetch(url, { ...init, headers: retryHeaders })
      if (retry.status !== 401) return retry
    }

    await forceLogoutToLogin()
    return res
  }

  function selectProject(id: string) {
    selectedProjectId.value = id
    fetchProjectTelemetry(id)
  }

  async function checkHealth() {
    const start = performance.now()
    try {
      const res = await fetch(`${apiBase.value}/healthz`)
      const latencyMs = Math.max(1, Math.round(performance.now() - start))
      health.value = {
        ok: res.ok,
        latencyMs,
        checkedAt: new Date().toLocaleTimeString(),
      }
    } catch {
      health.value = {
        ok: false,
        latencyMs: null,
        checkedAt: new Date().toLocaleTimeString(),
      }
    }
  }

  async function fetchKyc() {
    if (!token.value) {
      kyc.value = null
      kycLoaded.value = false
      return
    }
    try {
      const res = await authedFetch(`${apiBase.value}/console/kyc`)
      if (res.status === 404) {
        kyc.value = null
      } else if (res.ok) {
        const body = await res.json()
        kyc.value = body?.data ?? null
      }
    } catch {
      // keep previous state on network error
    } finally {
      kycLoaded.value = true
    }
  }

  async function submitKyc(input: SubmitKycInput): Promise<void> {
    if (!token.value) throw new Error('Not authenticated')
    const res = await authedFetch(`${apiBase.value}/console/kyc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch {
        // ignore
      }
      throw new Error(msg)
    }
    await fetchKyc()
  }

  async function fetchProjectTelemetry(projectId?: string) {
    const pid = projectId ?? activeProject.value?.id
    if (!token.value) return
    dashboardLoading.value = true

    const tasks: Promise<void>[] = [checkHealth(), fetchKyc()]

    // Active developer sessions
    tasks.push(
      authedFetch(`${apiBase.value}/console/auth/sessions`)
        .then(async (r) => {
          if (r.ok) {
            const b = await r.json()
            sessions.value = Array.isArray(b?.data) ? b.data : []
          }
        })
        .catch(() => {}),
    )

    if (!pid) {
      usage.value = null
      functionsList.value = []
      cronJobs.value = []
      rulesList.value = []
      await Promise.all(tasks)
      dashboardLoading.value = false
      return
    }

    // 1. Project Usage (Cloud-only; 404 when no counters yet or self-hosted)
    tasks.push(
      authedFetch(`${apiBase.value}/console/projects/${encodeURIComponent(pid)}/usage`)
        .then(async (r) => {
          if (r.ok) {
            const b = await r.json()
            usage.value = b?.data ?? null
          } else if (r.status === 404) {
            usage.value = {
              project_id: pid,
              period: new Date().toISOString().slice(0, 10),
              requests: 0,
              documents: 0,
              storage_bytes: 0,
              pushes: 0,
              users: 0,
              ws_peak: 0,
            }
          }
        })
        .catch(() => {
          usage.value = null
        }),
    )

    // 2. Edge Functions (Cloud-only; 404 in Community self-hosted)
    tasks.push(
      authedFetch(`${apiBase.value}/console/functions?project=${encodeURIComponent(pid)}`)
        .then(async (r) => {
          if (r.status === 404) {
            functionsAvailable.value = false
            functionsList.value = []
          } else if (r.ok) {
            functionsAvailable.value = true
            const b = await r.json()
            functionsList.value = Array.isArray(b?.data) ? b.data : []
          }
        })
        .catch(() => {}),
    )

    // 3. Cron Jobs (all editions)
    tasks.push(
      authedFetch(`${apiBase.value}/console/cron?project=${encodeURIComponent(pid)}`)
        .then(async (r) => {
          if (r.ok) {
            const b = await r.json()
            cronJobs.value = Array.isArray(b?.data) ? b.data : []
          }
        })
        .catch(() => {}),
    )

    // 4. Collection Security Rules (all editions)
    tasks.push(
      authedFetch(`${apiBase.value}/console/rules?project=${encodeURIComponent(pid)}`)
        .then(async (r) => {
          if (r.ok) {
            const b = await r.json()
            rulesList.value = Array.isArray(b?.data) ? b.data : []
          }
        })
        .catch(() => {}),
    )

    await Promise.all(tasks)
    dashboardLoading.value = false
  }

  async function fetchProjects() {
    if (!token.value) {
      projects.value = []
      await checkHealth()
      return
    }
    projectsLoading.value = true
    projectsError.value = null
    try {
      const res = await authedFetch(`${apiBase.value}/console/projects`)
      if (res.status === 401) {
        return
      }
      if (!res.ok) {
        projectsError.value = `HTTP ${res.status}`
        return
      }
      const body = await res.json()
      const list: ConsoleProject[] = Array.isArray(body?.data) ? body.data : []
      projects.value = list
      if (list.length && (!selectedProjectId.value || !list.some((p) => p.id === selectedProjectId.value))) {
        // Préférer un projet actif (les archivés ne servent pas de projet courant).
        const active = list.find((p) => p.status !== 'archived') ?? list[0]!
        selectedProjectId.value = active.id
      } else if (!list.length) {
        selectedProjectId.value = null
      }
      await fetchProjectTelemetry(selectedProjectId.value ?? undefined)
    } catch {
      projectsError.value = 'Network error'
    } finally {
      projectsLoading.value = false
    }
  }

  async function createProject(name: string): Promise<ConsoleProject> {
    if (!token.value) throw new Error('Not authenticated')
    const res = await authedFetch(`${apiBase.value}/console/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim() }),
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch {
        // ignore
      }
      throw new Error(msg)
    }
    const body = await res.json()
    const created: ConsoleProject = body?.data ?? body
    if (created.api_key) {
      revealedKeys.value = { ...revealedKeys.value, [created.id]: created.api_key }
    }
    projects.value = [created, ...projects.value.filter((p) => p.id !== created.id)]
    selectedProjectId.value = created.id
    await fetchProjectTelemetry(created.id)
    return created
  }

  async function deleteProject(projectId: string): Promise<void> {
    if (!token.value) throw new Error('Not authenticated')
    const res = await authedFetch(`${apiBase.value}/console/projects/${encodeURIComponent(projectId)}`, {
      method: 'DELETE',
    })
    if (!res.ok && res.status !== 204) {
      throw new Error(`HTTP ${res.status}`)
    }
    projects.value = projects.value.filter((p) => p.id !== projectId)
    if (selectedProjectId.value === projectId) {
      selectedProjectId.value = projects.value[0]?.id ?? null
    }
    await fetchProjectTelemetry(selectedProjectId.value ?? undefined)
  }

  async function rotateKey(projectId: string): Promise<string | null> {
    if (!token.value) throw new Error('Not authenticated')
    const res = await authedFetch(`${apiBase.value}/console/projects/${encodeURIComponent(projectId)}/rotate-key`, {
      method: 'POST',
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const body = await res.json()
    const newKey: string | null = body?.data?.api_key ?? body?.api_key ?? null
    if (newKey) {
      revealedKeys.value = { ...revealedKeys.value, [projectId]: newKey }
    }
    return newKey
  }

  async function logout() {
    if (refreshToken.value) {
      try {
        await fetch(`${apiBase.value}/console/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken.value }),
        })
      } catch {
        // clear locally regardless
      }
    }
    clearSession()
  }

  return {
    apiBase,
    authedFetch,
    token,
    developerId,
    developerEmail,
    initials,
    isAuthenticated,
    projects,
    projectsLoading,
    projectsError,
    activeProject,
    activeApiKey,
    usage,
    usageRequestsPercent,
    functionsList,
    functionsAvailable,
    cronJobs,
    rulesList,
    sessions,
    health,
    avatarUrl,
    isAdminAccount,
    refreshAvatar,
    upgradeModalOpen,
    kyc,
    kycLoaded,
    kycStatus,
    isKycVerified,
    kycModalOpen,
    dashboardLoading,
    selectProject,
    checkHealth,
    fetchKyc,
    submitKyc,
    fetchProjects,
    fetchProjectTelemetry,
    createProject,
    deleteProject,
    rotateKey,
    logout,
  }
}
