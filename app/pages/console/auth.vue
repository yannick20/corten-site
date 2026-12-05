<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated, usage } = useConsole()

useHead({ title: computed(() => l('Authentication — Corten Console', 'Authentification — Console Corten')) })

// ---------------------------------------------------------------------------
// Statuts / métriques réelles
// ---------------------------------------------------------------------------
const usersCount = computed(() => usage.value?.users ?? 0)

// ---------------------------------------------------------------------------
// Référence API (endpoints /v1/auth réels du backend)
// ---------------------------------------------------------------------------
interface ApiRef {
  method: string
  path: string
  description: string
}

const apiRefs = computed<ApiRef[]>(() => [
  {
    method: 'POST',
    path: '/v1/auth/signup',
    description: l('Register a user — email + password, verification email sent.', 'Inscrit un utilisateur — email + mot de passe, email de vérification envoyé.'),
  },
  {
    method: 'POST',
    path: '/v1/auth/login',
    description: l('Sign in — returns access + refresh JWTs.', 'Connexion — renvoie les JWT access + refresh.'),
  },
  {
    method: 'POST',
    path: '/v1/auth/refresh',
    description: l('Renew the access JWT from the refresh token.', 'Renouvelle le JWT access à partir du refresh token.'),
  },
  {
    method: 'POST',
    path: '/v1/auth/oauth/google',
    description: l('Sign in with Google (OAuth code exchange).', 'Connexion avec Google (échange de code OAuth).'),
  },
  {
    method: 'POST',
    path: '/v1/auth/oauth/apple',
    description: l('Sign in with Apple.', 'Connexion avec Apple.'),
  },
  {
    method: 'POST',
    path: '/v1/auth/oauth/github',
    description: l('Sign in with GitHub.', 'Connexion avec GitHub.'),
  },
  {
    method: 'POST',
    path: '/v1/auth/verify-email',
    description: l('Confirm the email from the signed verification token.', 'Confirme l’email depuis le token de vérification signé.'),
  },
  {
    method: 'POST',
    path: '/v1/auth/password',
    description: l('Change password (current password required).', 'Change le mot de passe (mot de passe actuel requis).'),
  },
  {
    method: 'POST',
    path: '/v1/auth/forgot',
    description: l('Send a password reset email (signed reset token).', 'Envoie un email de réinitialisation (token signé).'),
  },
  {
    method: 'POST',
    path: '/v1/auth/reset',
    description: l('Reset the password from the reset token.', 'Réinitialise le mot de passe depuis le token.'),
  },
  {
    method: 'GET',
    path: '/v1/auth/sessions',
    description: l('List the user active sessions (device management).', 'Liste les sessions actives de l’utilisateur (gestion des appareils).'),
  },
  {
    method: 'DELETE',
    path: '/v1/auth/sessions/{id}',
    description: l('Revoke one session (device logout).', 'Révoque une session (déconnexion d’un appareil).'),
  },
  {
    method: 'POST',
    path: '/v1/auth/logout',
    description: l('Log out the current session.', 'Déconnecte la session courante.'),
  },
  {
    method: 'POST',
    path: '/v1/auth/logout-all',
    description: l('Revoke all sessions of the user.', 'Révoque toutes les sessions de l’utilisateur.'),
  },
])

const methodColor: Record<string, string> = {
  POST: 'bg-emerald-400/15 text-emerald-400',
  GET: 'bg-rust-core/15 text-rust-light',
  DELETE: 'bg-error-container/60 text-error',
}

// ---------------------------------------------------------------------------
// Providers — configuration PAR PROJET (GET/PUT/DELETE /console/oauth)
// ---------------------------------------------------------------------------
const PROVIDERS_META = [
  { key: 'google', name: 'Google OAuth 2.0', icon: '🌐', endpoint: '/v1/auth/oauth/google', scopes: 'openid email profile' },
  { key: 'apple', name: 'Apple Sign In', icon: '🍎', endpoint: '/v1/auth/oauth/apple', scopes: 'name email' },
  { key: 'github', name: 'GitHub OAuth', icon: '🐙', endpoint: '/v1/auth/oauth/github', scopes: 'read:user user:email' },
] as const

interface OAuthConfig {
  provider: string
  client_id: string
  updated_at: string
}

const oauthConfigs = ref<OAuthConfig[]>([])
const oauthLoading = ref(false)
const oauthError = ref<string | null>(null)
const oauthSaving = ref<string | null>(null)

const openProvider = ref<string | null>(null)
const formClientId = ref('')
const formClientSecret = ref('')

function configFor(key: string): OAuthConfig | undefined {
  return oauthConfigs.value.find((c) => c.provider === key)
}

function toggleProvider(key: string) {
  if (openProvider.value === key) {
    openProvider.value = null
    return
  }
  openProvider.value = key
  const existing = configFor(key)
  formClientId.value = existing?.client_id ?? ''
  formClientSecret.value = ''
}

async function loadOauthConfigs() {
  if (!isAuthenticated.value || !activeProject.value) return
  oauthLoading.value = true
  oauthError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/oauth?project=${encodeURIComponent(activeProject.value.id)}`)
    if (res.ok) {
      oauthConfigs.value = (await res.json())?.data ?? []
    } else {
      oauthError.value = `HTTP ${res.status}`
    }
  } catch {
    oauthError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    oauthLoading.value = false
  }
}

async function saveProvider(key: string) {
  if (!activeProject.value) return
  if (!formClientId.value.trim() || !formClientSecret.value.trim()) {
    oauthError.value = l('client_id and client_secret are required.', 'client_id et client_secret sont requis.')
    return
  }
  oauthSaving.value = key
  oauthError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/oauth/${key}?project=${encodeURIComponent(activeProject.value.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: formClientId.value.trim(), client_secret: formClientSecret.value.trim() }),
    })
    if (res.ok) {
      openProvider.value = null
      formClientSecret.value = ''
      await loadOauthConfigs()
    } else {
      oauthError.value = `HTTP ${res.status}`
    }
  } catch {
    oauthError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    oauthSaving.value = null
  }
}

async function removeProvider(key: string) {
  if (!activeProject.value) return
  oauthSaving.value = key
  oauthError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/oauth/${key}?project=${encodeURIComponent(activeProject.value.id)}`, { method: 'DELETE' })
    if (res.ok || res.status === 404) {
      openProvider.value = null
      await loadOauthConfigs()
    } else {
      oauthError.value = `HTTP ${res.status}`
    }
  } catch {
    oauthError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    oauthSaving.value = null
  }
}

// ---------------------------------------------------------------------------
// curl exemples (copiables)
// ---------------------------------------------------------------------------
const loginCurl = computed(() =>
  `curl -X POST https://api.corten.dev/v1/auth/login \\\n  -H "X-Project: ${activeProject.value?.name || 'my-project'}" \\\n  -H "Content-Type: application/json" \\\n  -d '{ "email": "user@app.com", "password": "…" }'`,
)
const sessionCurl = computed(() =>
  `curl "https://api.corten.dev/v1/auth/sessions" \\\n  -H "Authorization: Bearer <user_jwt>"`,
)

const copiedKey = ref<string | null>(null)
async function copyText(key: string, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    setTimeout(() => (copiedKey.value = null), 1500)
  } catch { /* clipboard indisponible */ }
}

// ---------------------------------------------------------------------------
// Flux d'authentification (4 étapes)
// ---------------------------------------------------------------------------
const authFlow = [
  {
    step: '1',
    title: l('Signup / Login', 'Inscription / Connexion'),
    text: l('Email+password or OAuth — passwords hashed Argon2id.', 'Email+mot de passe ou OAuth — mots de passe hachés Argon2id.'),
  },
  {
    step: '2',
    title: l('Email verification', 'Vérification email'),
    text: l('Signed token emailed — account stays pending until verified.', 'Token signé envoyé par email — le compte reste en attente jusqu’à vérification.'),
  },
  {
    step: '3',
    title: l('JWT pair issued', 'Paire de JWT émise'),
    text: l('Access (short) + refresh (long, rotating) — sessions tracked per device.', 'Access (court) + refresh (long, rotatif) — sessions suivies par appareil.'),
  },
  {
    step: '4',
    title: l('Authenticated calls', 'Appels authentifiés'),
    text: l('Bearer JWT on /v1/* — user_id injected, rules and ownership enforced.', 'Bearer JWT sur /v1/* — user_id injecté, règles et ownership appliqués.'),
  },
]

onMounted(async () => {
  await fetchProjects()
  await loadOauthConfigs()
})
watch(() => activeProject.value?.id, () => loadOauthConfigs())
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">🔒</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Authentication', 'Authentification') }}</h1>
        <span
          v-if="activeProject"
          class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
        >{{ activeProject.name }}</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('End-user authentication for your apps — email+password, OAuth providers, JWT sessions with device management, Argon2id hashing.',
            'Authentification des utilisateurs de vos apps — email+mot de passe, fournisseurs OAuth, sessions JWT avec gestion des appareils, hachage Argon2id.')
        }}
      </p>
    </section>

    <!-- Non connecté -->
    <section
      v-if="!isAuthenticated"
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to view your authentication settings.', 'Connectez-vous pour voir vos paramètres d’authentification.') }}
      </p>
      <NuxtLink
        to="/login"
        class="shrink-0 rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light"
      >
        {{ l('Sign in', 'Connexion') }}
      </NuxtLink>
    </section>

    <template v-else>
      <!-- 2. Bandeau de statut -->
      <section class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-steel-accent bg-charcoal-surface px-4 py-2.5">
        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2 rounded-full border border-steel-accent bg-surface-dim px-2.5 py-0.5">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            <span class="font-label-caps text-label-caps uppercase text-emerald-400">{{ l('Auth engine active', 'Moteur d’authentification actif') }}</span>
          </div>
          <span class="font-code-inline font-body-sm text-body-sm text-text-muted">Argon2id · JWT access + refresh</span>
          <span class="text-steel-accent">•</span>
          <span class="font-body-sm text-body-sm text-text-muted">
            {{ usersCount.toLocaleString() }} {{ l('users registered', 'utilisateurs enregistrés') }}
          </span>
        </div>
        <div class="flex items-center gap-2">
          <span class="rounded border border-steel-accent bg-surface-dim px-2.5 py-0.5 font-label-caps text-label-caps uppercase text-text-primary">
            {{ l('End-user JWT required', 'JWT utilisateur requis') }}
          </span>
        </div>
      </section>

      <!-- 3. KPI Cards -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" :aria-label="l('Authentication metrics', 'Métriques Authentification')">
        <div class="flex flex-col justify-between gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Registered users', 'Utilisateurs enregistrés') }}</span>
            <span class="text-[16px] text-amber-spark">👥</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ usersCount.toLocaleString() }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('across the project', 'sur le projet') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">OAuth {{ l('providers', 'fournisseurs') }}</span>
            <span class="text-[16px] text-rust-light">🌐</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">3</div>
          <span class="font-body-sm text-body-sm text-text-muted">Google · Apple · GitHub</span>
        </div>
        <div class="flex flex-col justify-between gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Password hashing', 'Hachage des mots de passe') }}</span>
            <span class="text-[16px] text-rust-light">🔑</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">Argon2id</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('memory-hard', 'résistant mémoire') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Sessions', 'Sessions') }}</span>
            <span class="text-[16px] text-amber-spark">🎫</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">JWT</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('access + refresh, device tracked', 'access + refresh, suivi par appareil') }}</span>
        </div>
      </section>

      <!-- 4. Identity Providers (grille de cartes) -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span class="text-[18px] text-amber-spark">🌐</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Identity Providers & OAuth', 'Fournisseurs d’identité & OAuth') }}</h2>
            <span class="rounded-lg border border-steel-accent bg-charcoal-base px-2.5 py-0.5 font-label-caps text-label-caps uppercase text-amber-spark">
              {{ l('Per project', 'Par projet') }}
            </span>
          </div>
          <button
            type="button"
            class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
            @click="loadOauthConfigs"
          >
            ⟳ {{ l('Refresh', 'Actualiser') }}
          </button>
        </div>

        <div v-if="oauthError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
          {{ oauthError }}
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <!-- Carte Email & Password (moteur intégré, pas de config) -->
          <div class="flex flex-col justify-between gap-4 rounded-xl border border-steel-accent bg-surface-container-low p-5">
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-3">
                <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-steel-accent bg-code-surface text-[16px] text-text-primary">🔑</div>
                <div>
                  <div class="font-semibold font-headline-sm text-[15px] text-text-primary">{{ l('Email & Password (Argon2id)', 'Email & Mot de passe (Argon2id)') }}</div>
                  <div class="mt-0.5 inline-flex items-center gap-1.5 font-code-inline text-[11px] text-emerald-400">
                    <span class="h-1.5 w-1.5 rounded-full bg-emerald-400" />{{ l('Active', 'Actif') }}
                  </div>
                </div>
              </div>
            </div>
            <div class="flex flex-col gap-2 rounded-lg border border-steel-accent bg-code-surface p-3 font-code-inline text-[11px]">
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-muted">{{ l('Hashing', 'Hachage') }}</span>
                <span class="truncate text-amber-spark">Argon2id</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-muted">{{ l('Verify email', 'Vérification email') }}</span>
                <span class="truncate text-text-primary">{{ l('signed token', 'token signé') }}</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-muted">{{ l('Recovery', 'Récupération') }}</span>
                <span class="truncate text-text-primary">forgot / reset</span>
              </div>
            </div>
          </div>

          <!-- Cartes OAuth (configurables) -->
          <div
            v-for="p in PROVIDERS_META"
            :key="p.key"
            class="flex flex-col justify-between gap-4 rounded-xl border bg-surface-container-low p-5"
            :class="openProvider === p.key ? 'border-rust-core/60' : 'border-steel-accent'"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-3">
                <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-steel-accent bg-code-surface text-[16px]" :class="configFor(p.key) ? 'text-text-primary' : 'text-text-muted'">{{ p.icon }}</div>
                <div>
                  <div class="font-semibold font-headline-sm text-[15px] text-text-primary">{{ p.name }}</div>
                  <div
                    class="mt-0.5 inline-flex items-center gap-1.5 font-code-inline text-[11px]"
                    :class="configFor(p.key) ? 'text-amber-spark' : 'text-text-muted'"
                  >
                    <span class="h-1.5 w-1.5 rounded-full" :class="configFor(p.key) ? 'bg-amber-spark' : 'bg-steel-accent'" />
                    {{ configFor(p.key) ? l('Enabled', 'Configuré') : l('Disabled', 'Non configuré') }}
                  </div>
                </div>
              </div>
            </div>

            <div class="flex flex-col gap-2 rounded-lg border border-steel-accent bg-code-surface p-3 font-code-inline text-[11px]">
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-muted">Client ID</span>
                <span class="truncate" :class="configFor(p.key) ? 'text-text-primary' : 'text-text-muted'">
                  {{ configFor(p.key)?.client_id || l('Not configured', 'Non configuré') }}
                </span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-muted">Scopes</span>
                <span class="truncate text-amber-spark">{{ p.scopes }}</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-muted">Endpoint</span>
                <span class="truncate text-text-primary">{{ p.endpoint }}</span>
              </div>
            </div>

            <!-- Formulaire de configuration -->
            <div v-if="openProvider === p.key" class="flex flex-col gap-2.5 rounded-lg border border-steel-accent/60 bg-charcoal-base p-3">
              <label class="flex flex-col gap-1">
                <span class="font-label-sm text-label-sm text-text-muted">client_id</span>
                <input
                  v-model="formClientId"
                  type="text"
                  :placeholder="p.key === 'github' ? 'Iv1.xxxxxxxxxxxxxxxx' : 'xxxxx.apps.googleusercontent.com'"
                  class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-code-inline text-body-sm text-text-primary placeholder:text-text-muted/50 focus:border-rust-core focus:outline-none"
                >
              </label>
              <label class="flex flex-col gap-1">
                <span class="font-label-sm text-label-sm text-text-muted">client_secret</span>
                <input
                  v-model="formClientSecret"
                  type="password"
                  :placeholder="l('stored encrypted (AES-256-GCM), never returned', 'stocké chiffré (AES-256-GCM), jamais renvoyé')"
                  autocomplete="new-password"
                  class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-code-inline text-body-sm text-text-primary placeholder:text-text-muted/50 focus:border-rust-core focus:outline-none"
                >
              </label>
              <div class="flex items-center justify-between gap-2">
                <button
                  v-if="configFor(p.key)"
                  type="button"
                  :disabled="oauthSaving === p.key"
                  class="rounded border border-error/60 bg-error-container/40 px-2.5 py-1.5 font-label-md text-label-md text-error transition-colors hover:bg-error-container/70 disabled:opacity-50"
                  @click="removeProvider(p.key)"
                >
                  {{ l('Remove', 'Retirer') }}
                </button>
                <span v-else />
                <button
                  type="button"
                  :disabled="oauthSaving === p.key"
                  class="rounded bg-rust-core px-3 py-1.5 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
                  @click="saveProvider(p.key)"
                >
                  {{ oauthSaving === p.key ? '…' : l('Save', 'Enregistrer') }}
                </button>
              </div>
            </div>

            <button
              v-else
              type="button"
              class="flex w-full items-center justify-center gap-1.5 rounded-lg border border-steel-accent bg-charcoal-base px-3 py-2 font-label-md text-label-md text-text-primary transition-colors duration-150 hover:border-rust-core"
              @click="toggleProvider(p.key)"
            >
              <span class="text-text-muted">⚙</span>
              {{ configFor(p.key) ? l('Configure', 'Configurer') : l('Setup', 'Configurer') }}
            </button>
          </div>
        </div>
        <p class="mt-4 font-body-sm text-[11px] text-text-muted">
          {{
            l('Credentials are per project — the secret is encrypted (AES-256-GCM, project key) and never returned by the API. Without a project config the server falls back to its instance env vars.',
              'Les identifiants sont par projet — le secret est chiffré (AES-256-GCM, clé projet) et jamais renvoyé par l’API. Sans config projet, le serveur retombe sur les variables d’environnement de l’instance.')
          }}
        </p>
      </section>

      <!-- API reference -->
      <div class="grid grid-cols-1 items-start gap-6">
        <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
          <div class="mb-4 flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <span class="text-[18px] text-rust-light">📨</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Authentication API Reference', 'Référence API Authentification') }}</h2>
            </div>
            <span class="font-label-caps text-label-caps text-text-muted">/v1/auth/*</span>
          </div>
          <div class="flex flex-col gap-2">
            <div
              v-for="ref in apiRefs"
              :key="ref.path + ref.method"
              class="flex items-center justify-between gap-3 rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
            >
              <div class="flex min-w-0 items-center gap-2.5">
                <span
                  class="shrink-0 rounded px-2 py-0.5 font-code-inline text-[10px] font-semibold uppercase"
                  :class="methodColor[ref.method] ?? 'bg-charcoal-base text-text-muted'"
                >{{ ref.method }}</span>
                <code class="truncate font-code-inline font-body-sm text-text-primary">{{ ref.path }}</code>
              </div>
              <span class="shrink-0 text-right font-body-sm text-[11px] text-text-muted">{{ ref.description }}</span>
            </div>
          </div>
        </section>
      </div>

      <!-- 5. Flux d'authentification -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-3 flex items-center gap-2.5">
          <span class="text-[18px] text-amber-spark">⚡</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Authentication Flow', 'Flux d’authentification') }}</h2>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div v-for="f in authFlow" :key="f.step" class="rounded-lg border border-steel-accent/60 bg-code-surface p-3">
            <div class="font-code-inline text-[10px] uppercase text-amber-spark">{{ f.step }}</div>
            <div class="mt-1 font-medium font-body-sm text-body-sm text-text-primary">{{ f.title }}</div>
            <div class="mt-1 font-body-sm text-[11px] text-text-muted">{{ f.text }}</div>
          </div>
        </div>
      </section>

      <!-- 6. curl exemples -->
      <section class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="overflow-hidden rounded-lg border border-steel-accent bg-code-surface">
          <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-base px-3 py-2">
            <span class="font-code-inline text-[11px] text-text-muted">curl — POST /v1/auth/login</span>
            <button
              type="button"
              class="flex items-center gap-1.5 rounded border border-steel-accent bg-charcoal-surface px-2.5 py-1 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
              @click="copyText('login', loginCurl)"
            >
              <span class="font-code-inline text-[12px] text-amber-spark">{{ copiedKey === 'login' ? '✓' : '⧉' }}</span>
              {{ copiedKey === 'login' ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
            </button>
          </div>
          <pre class="overflow-x-auto p-3 font-code-inline font-body-sm text-body-sm text-text-primary">{{ loginCurl }}</pre>
        </div>
        <div class="overflow-hidden rounded-lg border border-steel-accent bg-code-surface">
          <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-base px-3 py-2">
            <span class="font-code-inline text-[11px] text-text-muted">curl — GET /v1/auth/sessions</span>
            <button
              type="button"
              class="flex items-center gap-1.5 rounded border border-steel-accent bg-charcoal-surface px-2.5 py-1 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
              @click="copyText('sessions', sessionCurl)"
            >
              <span class="font-code-inline text-[12px] text-amber-spark">{{ copiedKey === 'sessions' ? '✓' : '⧉' }}</span>
              {{ copiedKey === 'sessions' ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
            </button>
          </div>
          <pre class="overflow-x-auto p-3 font-code-inline font-body-sm text-body-sm text-text-primary">{{ sessionCurl }}</pre>
        </div>
      </section>

      <!-- 7. CLI -->
      <section class="flex flex-col gap-3 rounded-xl border border-steel-accent bg-code-surface p-5">
        <div class="flex items-center gap-2">
          <span class="h-2 w-2 rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps text-text-muted">CLI QUICK-CHECK</span>
        </div>
        <pre class="overflow-x-auto font-code-inline font-body-sm text-body-sm text-text-primary"><span class="text-rust-light">$</span> corten auth users --project {{ activeProject?.name || 'my-project' }} --limit 20</pre>
      </section>
    </template>
  </div>
</template>
