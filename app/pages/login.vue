<script setup lang="ts">
const { l } = useI18n()
const route = useRoute()
const config = useRuntimeConfig()
const apiBase = computed(() => String(config.public.apiUrl || 'http://localhost:8080').replace(/\/$/, ''))

useHead({ title: computed(() => l('Sign in — Corten', 'Connexion — Corten')) })

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const keepSignedIn = ref(true)
const submitting = ref(false)
// Étape 2FA : si le login renvoie mfa_required, on stocke le mfa_token
// et on demande le code (email ou TOTP) avant d'établir la session.
const mfaPending = ref<{ mfa_token: string; email_2fa: boolean } | null>(null)
const mfaCode = ref('')
const mfaError = ref<string | null>(null)
const mfaSubmitting = ref(false)

async function submitMfaChallenge() {
  if (!mfaPending.value || mfaCode.value.trim().length < 6) return
  mfaSubmitting.value = true
  mfaError.value = null
  try {
    const res = await fetch(`${apiBase.value}/console/auth/mfa/challenge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mfa_token: mfaPending.value.mfa_token,
        code: mfaCode.value.trim(),
      }),
    })
    if (!res.ok) {
      mfaError.value = res.status === 401
        ? l('Invalid verification code.', 'Code de vérification invalide.')
        : l(`Server error (HTTP ${res.status}).`, `Erreur serveur (HTTP ${res.status}).`)
      return
    }
    const body = await res.json()
    const data = body?.data ?? body
    consoleTokenCookie.value = data.access_token
    consoleRefreshCookie.value = keepSignedIn.value ? data.refresh_token : null
    consoleDevIdCookie.value = data.developer_id
    mfaPending.value = null
    mfaCode.value = ''
    showToast(l('Authenticated to Corten Console.', 'Authentifié sur la Console Corten.'))
    await navigateTo('/console')
  } catch {
    mfaError.value = l(
      `Cannot reach Corten server at ${apiBase.value}.`,
      `Impossible de joindre le serveur Corten à ${apiBase.value}.`,
    )
  } finally {
    mfaSubmitting.value = false
  }
}
const errorMsg = ref<string | null>(
  route.query.expired === '1'
    ? l('Your session expired. Please sign in again.', 'Votre session a expiré. Veuillez vous reconnecter.')
    : null,
)
const copiedJwt = ref(false)

const consoleTokenCookie = useCookie<string | null>('corten-console-token', { sameSite: 'lax', path: '/' })
const consoleRefreshCookie = useCookie<string | null>('corten-console-refresh', { sameSite: 'lax', path: '/' })
const consoleDevIdCookie = useCookie<string | null>('corten-console-dev-id', { sameSite: 'lax', path: '/' })
const consoleEmailCookie = useCookie<string | null>('corten-console-email', { sameSite: 'lax', path: '/' })

const isAuthenticated = computed(() => Boolean(consoleTokenCookie.value))

// Password strength gauge
const hasMinLength = computed(() => password.value.length >= 12)
const hasSymbols = computed(() => /[^a-zA-Z0-9]/.test(password.value))
const hasNumbers = computed(() => /\d/.test(password.value))
const hasMixedCase = computed(() => /[a-z]/.test(password.value) && /[A-Z]/.test(password.value))

const passedRules = computed(() =>
  [hasMinLength.value, hasSymbols.value, hasNumbers.value, hasMixedCase.value].filter(Boolean).length,
)

const poolSize = computed(() => {
  let pool = 0
  if (/[a-z]/.test(password.value)) pool += 26
  if (/[A-Z]/.test(password.value)) pool += 26
  if (/\d/.test(password.value)) pool += 10
  if (/[^a-zA-Z0-9]/.test(password.value)) pool += 33
  return pool
})

const entropyBits = computed(() => {
  if (!password.value) return 0
  return Math.round(password.value.length * Math.log2(Math.max(poolSize.value, 1)))
})

const strengthLevels = computed(() => [
  { label: l('Empty', 'Vide'), min: 0, dot: 'bg-steel-accent', bars: 0 },
  { label: l('Weak', 'Faible'), min: 1, dot: 'bg-error', bars: 1 },
  { label: l('Fair', 'Correct'), min: 28, dot: 'bg-rust-deep', bars: 2 },
  { label: l('Strong', 'Fort'), min: 60, dot: 'bg-amber-spark', bars: 3 },
  { label: l('Fortress', 'Forteresse'), min: 90, dot: 'bg-emerald-400', bars: 4 },
])

const strength = computed(() => {
  let current = strengthLevels.value[0]!
  for (const level of strengthLevels.value) {
    if (entropyBits.value >= level.min) current = level
  }
  return current
})

const barClasses = [
  'bg-gradient-to-r from-rust-deep to-rust-core',
  'bg-gradient-to-r from-rust-core to-rust-light',
  'bg-gradient-to-r from-rust-light to-amber-spark',
  'bg-gradient-to-r from-amber-spark to-emerald-400',
]

const toastVisible = ref(false)
const toastMessage = ref('')

let toastTimer: ReturnType<typeof setTimeout> | null = null
function showToast(message: string) {
  toastMessage.value = message
  toastVisible.value = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toastVisible.value = false), 3000)
}

async function copyJwt() {
  if (!consoleTokenCookie.value) return
  try {
    await navigator.clipboard.writeText(consoleTokenCookie.value)
    copiedJwt.value = true
    showToast(l('Console JWT copied to clipboard', 'JWT Console copié dans le presse-papiers'))
    setTimeout(() => (copiedJwt.value = false), 2000)
  } catch {
    showToast(l('Failed to copy to clipboard', 'Échec de la copie dans le presse-papiers'))
  }
}

async function logoutConsole() {
  const refresh = consoleRefreshCookie.value
  if (refresh) {
    try {
      await fetch(`${apiBase.value}/console/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refresh }),
      })
    } catch {
      // clear local session regardless
    }
  }
  consoleTokenCookie.value = null
  consoleRefreshCookie.value = null
  consoleDevIdCookie.value = null
  consoleEmailCookie.value = null
  showToast(l('Signed out of Console', 'Déconnecté de la Console'))
}

const turnstileToken = ref('')
// Captcha : bouton désactivé tant que le widget n'a pas produit de token
// (uniquement quand la protection est activée côté déploiement).
const turnstileSiteKey = useRuntimeConfig().public.turnstileSiteKey as string | undefined
const captchaOk = computed(() => !turnstileSiteKey || !!turnstileToken.value)

async function submitLogin() {
  errorMsg.value = null
  const trimmedEmail = email.value.trim()
  if (!trimmedEmail || !password.value) return

  submitting.value = true
  try {
    const res = await fetch(`${apiBase.value}/console/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        turnstile_token: turnstileToken.value || undefined,
        email: trimmedEmail,
        password: password.value,
        device_name: 'Corten Web Console',
        platform: 'web',
      }),
    })

    if (!res.ok) {
      let serverCode = ''
      let serverMsg = ''
      try {
        const errBody = await res.json()
        serverCode = errBody?.error || ''
        serverMsg = errBody?.message || ''
      } catch {
        // non-JSON
      }
      if (serverCode === 'email_not_found') {
        errorMsg.value = l(
          'No account found with this email address.',
          'Aucun compte trouvé avec cette adresse e-mail.',
        )
      } else if (serverCode === 'invalid_password') {
        errorMsg.value = l(
          'Incorrect password. Please try again or reset it.',
          'Mot de passe incorrect. Veuillez réessayer ou le réinitialiser.',
        )
      } else if (serverCode === 'account_inactive') {
        errorMsg.value = l(
          'This account is not active yet. Please verify your email or contact support.',
          'Ce compte n’est pas encore actif. Vérifiez votre adresse e-mail ou contactez le support.',
        )
      } else if (serverCode === 'email_not_verified') {
        errorMsg.value = l(
          'Your email address has not been verified yet. Please click the verification link sent by email.',
          'Votre adresse e-mail n’est pas encore vérifiée. Veuillez cliquer sur le lien reçu par e-mail.',
        )
      } else if (res.status === 401) {
        errorMsg.value = l(
          'Invalid email or password.',
          'E-mail ou mot de passe invalide.',
        )
      } else {
        errorMsg.value = serverMsg || l(`Server error (HTTP ${res.status}).`, `Erreur serveur (HTTP ${res.status}).`)
      }
      return
    }

    const body = await res.json()
    const data = body?.data ?? body
    // 2FA active : le login renvoie mfa_required — passer à l'étape code.
    if (data.mfa_required) {
      mfaPending.value = { mfa_token: data.mfa_token, email_2fa: data.email_2fa === true }
      mfaCode.value = ''
      password.value = ''
      submitting.value = false
      return
    }
    consoleTokenCookie.value = data.access_token
    consoleRefreshCookie.value = keepSignedIn.value ? data.refresh_token : null
    consoleDevIdCookie.value = data.developer_id
    consoleEmailCookie.value = trimmedEmail
    password.value = ''
    showToast(l('Authenticated to Corten Console.', 'Authentifié sur la Console Corten.'))
    await navigateTo('/console')
  } catch {
    errorMsg.value = l(
      `Cannot reach Corten server at ${apiBase.value}. Make sure corten-server is running.`,
      `Impossible de joindre le serveur Corten à ${apiBase.value}. Vérifiez que corten-server est démarré.`,
    )
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="corten-hex-grid relative flex w-full flex-col items-center justify-center px-margin-mobile py-space-xl md:px-margin">
    <!-- Ambient glows -->
    <div class="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <div class="h-[640px] w-[640px] rounded-full bg-rust-core/5 blur-[120px]" />
      <div class="h-[380px] w-[380px] -translate-y-24 rounded-full bg-amber-spark/5 blur-[90px]" />
    </div>

    <div class="relative z-10 flex w-full max-w-[460px] flex-col gap-space-lg">
      <!-- Login card -->
      <div class="relative flex flex-col overflow-hidden rounded-xl bg-surface-container p-space-xl shadow-2xl">
        <div class="absolute left-0 right-0 top-0 h-[2px] bg-gradient-to-r from-rust-deep via-rust-light to-amber-spark" />

        <div class="mb-space-lg flex flex-col items-center text-center">
          <div class="mb-space-md flex h-14 w-14 items-center justify-center">
            <CortenLogo class="h-14 w-14" />
          </div>
          <h1 class="font-headline-md text-headline-md tracking-tight text-text-primary">{{ l('Sign in to Corten', 'Connectez-vous à Corten') }}</h1>
          <p class="font-body-sm text-body-sm text-text-muted">{{ l('Distributed Mesh Keystore & Node Orchestrator', 'Keystore maillé distribué & orchestrateur de nœuds') }}</p>
        </div>

        <!-- Authenticated session view -->
        <div v-if="isAuthenticated" class="flex flex-col items-center gap-space-md py-space-md text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-full bg-amber-spark/15 font-code-inline text-[24px] text-amber-spark">
            ✓
          </div>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">
            {{ l('Signed in to Console', 'Connecté à la Console') }}
          </h2>
          <div class="w-full space-y-1 rounded-lg bg-surface-container-lowest p-space-md text-left font-code-inline text-[12px]">
            <div class="flex justify-between gap-2">
              <span class="text-text-muted">{{ l('Email', 'E-mail') }}</span>
              <span class="truncate text-amber-spark">{{ consoleEmailCookie }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-text-muted">Developer ID</span>
              <span class="truncate text-text-primary">{{ consoleDevIdCookie }}</span>
            </div>
          </div>
          <div class="flex w-full flex-col gap-space-sm sm:flex-row">
            <button
              type="button"
              class="flex-1 cursor-pointer rounded-lg bg-surface-container-high px-space-md py-2 font-label-md text-label-md text-text-primary transition-colors hover:bg-surface-container-highest"
              @click="copyJwt"
            >
              {{ copiedJwt ? l('✓ JWT Copied', '✓ JWT copié') : l('Copy Console JWT', 'Copier le JWT Console') }}
            </button>
            <NuxtLink
              to="/console"
              class="flex-1 rounded-lg bg-rust-core px-space-md py-2 text-center font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light"
            >
              {{ l('Open Console →', 'Ouvrir la Console →') }}
            </NuxtLink>
          </div>
          <button
            type="button"
            class="cursor-pointer font-label-caps text-label-caps uppercase text-text-muted transition-colors hover:text-error"
            @click="logoutConsole"
          >
            {{ l('Sign out', 'Se déconnecter') }}
          </button>
        </div>

        <template v-else>
          <!-- Divider: identity provider -->
          <div class="my-space-md flex items-center gap-space-sm">
          <div class="h-px flex-1 bg-steel-accent/40" />
          <span class="font-label-caps text-label-caps text-[10px] uppercase tracking-widest text-text-muted">{{ l('or identity provider', 'ou fournisseur d’identité') }}</span>
          <div class="h-px flex-1 bg-steel-accent/40" />
        </div>

        <!-- OAuth -->
        <div class="grid grid-cols-2 gap-space-sm">
          <button type="button" class="group flex items-center justify-center gap-space-sm rounded-lg bg-surface-container-high px-space-md py-2 shadow-sm transition-colors hover:bg-surface-container-highest">
            <svg class="h-4 w-4 fill-text-primary transition-colors group-hover:fill-rust-light" viewBox="0 0 24 24">
              <path clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" fill-rule="evenodd" />
            </svg>
            <span class="font-label-md text-label-md text-text-primary">GitHub</span>
          </button>
          <button type="button" class="flex items-center justify-center gap-space-sm rounded-lg bg-surface-container-high px-space-md py-2 shadow-sm transition-colors hover:bg-surface-container-highest">
            <svg class="h-4 w-4" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
            </svg>
            <span class="font-label-md text-label-md text-text-primary">Google</span>
          </button>
        </div>

        <!-- Divider: credentials -->
        <div class="my-space-md flex items-center gap-space-sm">
          <div class="h-px flex-1 bg-steel-accent/40" />
          <span class="font-label-caps text-label-caps text-[10px] uppercase tracking-widest text-text-muted">{{ l('or engineer credentials', 'ou identifiants ingénieur') }}</span>
          <div class="h-px flex-1 bg-steel-accent/40" />
        </div>

        <!-- Error Banner -->
        <div v-if="errorMsg" class="mb-space-md rounded-lg bg-error-container/50 px-space-md py-space-sm font-body-sm text-body-sm text-error">
          {{ errorMsg }}
        </div>

        <!-- MFA code step -->
        <div
          v-if="mfaPending"
          class="flex w-full max-w-md flex-col gap-space-md rounded-xl border border-amber-spark/50 bg-charcoal-surface p-space-lg"
        >
          <div class="flex items-center gap-2.5">
            <span class="text-[20px] text-amber-spark">🛡</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">
              {{ mfaPending.email_2fa
                ? l('Two-Factor Authentication — code sent by email', 'Double authentification — code envoyé par email')
                : l('Two-Factor Authentication — Authenticator code', 'Double authentification — code Authenticator') }}
            </h2>
          </div>
          <p class="font-body-sm text-body-sm text-text-muted">
            {{ mfaPending.email_2fa
              ? l('Enter the 6-digit code emailed to you (valid 10 minutes).', 'Saisissez le code à 6 chiffres reçu par email (valable 10 minutes).')
              : l('Enter the 6-digit code from your Authenticator app.', 'Saisissez le code à 6 chiffres de votre application Authenticator.') }}
          </p>
          <input
            v-model="mfaCode"
            type="text"
            inputmode="numeric"
            maxlength="6"
            placeholder="000000"
            class="rounded border border-steel-accent bg-code-surface px-3 py-2 text-center font-mono-code text-[22px] tracking-[0.4em] text-text-primary focus:border-rust-core focus:outline-none"
            @keydown.enter="submitMfaChallenge"
          >
          <div v-if="mfaError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ mfaError }}</div>
          <button
            type="button"
            :disabled="mfaSubmitting || mfaCode.trim().length < 6"
            class="w-full cursor-pointer rounded-lg rust-glow-btn px-4 py-2.5 font-label-md text-label-md font-semibold text-text-primary transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            @click="submitMfaChallenge"
          >
            {{ mfaSubmitting ? '…' : l('Verify & sign in', 'Vérifier et se connecter') }}
          </button>
          <button
            type="button"
            class="cursor-pointer font-body-sm text-body-sm text-text-muted underline-offset-2 hover:text-text-primary hover:underline"
            @click="mfaPending = null; mfaCode = ''; mfaError = null"
          >
            ← {{ l('Back to login', 'Retour à la connexion') }}
          </button>
        </div>

        <!-- Credentials form -->
        <form v-show="!mfaPending" class="flex flex-col gap-space-md" @submit.prevent="submitLogin">
          <div class="flex flex-col gap-1.5">
            <label for="work-email" class="font-label-caps text-label-caps flex justify-between uppercase text-on-surface-variant">
              <span>{{ l('Email Address', 'Adresse e-mail') }}</span>
              <!-- <span class="font-code-inline text-[11px] lowercase text-text-muted">user@domain.com</span> -->
            </label>
            <div class="relative">
              <input
                id="work-email"
                v-model="email"
                type="email"
                required
                autocomplete="email"
                placeholder="alex@acme.dev"
                class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner placeholder:text-text-muted/50 transition-all focus:bg-surface-container-low focus:outline-none"
              >
              <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-space-md text-text-muted">
                <span class="font-code-inline text-[18px]">@</span>
              </div>
            </div>
          </div>

          <div class="flex flex-col gap-1.5">
            <div class="flex items-center justify-between">
              <label for="work-password" class="font-label-caps text-label-caps uppercase text-on-surface-variant">{{ l('Password', 'Mot de passe') }}</label>
              <NuxtLink to="/reset-password" class="font-label-caps text-label-caps uppercase text-rust-light transition-colors hover:text-amber-spark">{{ l('Forgot Password?', 'Mot de passe oublié ?') }}</NuxtLink>
            </div>
            <div class="relative">
              <input
                id="work-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                required
                autocomplete="current-password"
                :placeholder="l('Enter your password', 'Saisissez votre mot de passe')"
                class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner placeholder:text-text-muted/50 transition-all focus:bg-surface-container-low focus:outline-none"
              >
              <button
                type="button"
                :aria-label="l('Toggle password visibility', 'Afficher ou masquer le mot de passe')"
                class="absolute inset-y-0 right-0 flex items-center pr-space-md text-text-muted transition-colors hover:text-text-primary"
                @click="showPassword = !showPassword"
              >
                <span class="font-code-inline text-[18px]">{{ showPassword ? '⦸' : '◉' }}</span>
              </button>
            </div>
          </div>

          <!-- Password strength indicator (live) — masqué quand le champ est vide -->
          <div v-if="password" class="flex flex-col gap-1.5 pb-1 pt-0.5">
            <div class="font-label-caps flex items-center justify-between text-[10px] uppercase tracking-wider">
              <div class="flex items-center gap-1.5">
                <span class="h-1.5 w-1.5 rounded-full" :class="[strength.dot, 'animate-pulse']" />
                <span class="font-semibold text-amber-spark">{{ strength.label }}</span>
                <span class="text-text-muted">•</span>
                <span class="font-code-inline lowercase text-text-muted">{{ entropyBits }}-{{ l('bit entropy', 'bits d’entropie') }}</span>
              </div>
              <span class="font-code-inline text-[10px] text-rust-light">{{ l('FIPS 140-3 Compliant', 'Conforme FIPS 140-3') }}</span>
            </div>
            <div class="grid h-1.5 grid-cols-4 gap-1.5">
              <div
                v-for="(barClass, i) in barClasses"
                :key="i"
                class="h-full rounded-full transition-all duration-300"
                :class="i < strength.bars ? `${barClass} shadow-sm` : 'bg-steel-accent/40'"
              />
            </div>
            <div v-if="password" class="font-code-inline flex items-center justify-between pt-0.5 text-[11px] text-text-muted">
              <span class="flex items-center gap-1 transition-colors" :class="hasMinLength ? 'text-amber-spark' : 'text-text-muted/70'">
                <span>{{ hasMinLength ? '✓' : '—' }}</span>{{ l('≥12 chars', '≥12 caractères') }}
              </span>
              <span class="flex items-center gap-1 transition-colors" :class="hasSymbols ? 'text-amber-spark' : 'text-text-muted/70'">
                <span>{{ hasSymbols ? '✓' : '—' }}</span>{{ l('Symbols', 'Symboles') }}
              </span>
              <span class="flex items-center gap-1 transition-colors" :class="hasNumbers ? 'text-amber-spark' : 'text-text-muted/70'">
                <span>{{ hasNumbers ? '✓' : '—' }}</span>{{ l('Numbers', 'Chiffres') }}
              </span>
              <span class="flex items-center gap-1 transition-colors" :class="hasMixedCase ? 'text-amber-spark' : 'text-text-muted/70'">
                <span>{{ hasMixedCase ? '✓' : '—' }}</span>{{ l('Mixed case', 'Casse mixte') }}
              </span>
            </div>
          </div>

          <div class="flex items-start gap-space-sm pt-1">
            <div class="relative flex items-center pt-0.5">
              <input id="keep-auth" v-model="keepSignedIn" type="checkbox" class="h-4 w-4 cursor-pointer rounded bg-surface-container-lowest accent-rust-core focus:ring-0">
            </div>
            <label for="keep-auth" class="font-body-sm text-body-sm cursor-pointer select-none leading-snug text-text-muted">
              {{ l('Keep signed in for 30 days', 'Rester connecté 30 jours') }}
            </label>
          </div>

          <TurnstileWidget v-model="turnstileToken" class="mb-3" />

          <button
            type="submit"
            :disabled="submitting || !captchaOk"
            class="mt-2 flex w-full items-center justify-center gap-space-sm rounded-lg bg-gradient-to-r from-rust-core via-rust-light to-rust-deep px-space-md py-2.5 font-headline-sm text-headline-sm text-white shadow-lg shadow-rust-core/20 transition-all hover:brightness-110 active:scale-[0.99]"
          >
            <svg v-if="submitting" class="animate-spin -ml-1 mr-2 inline-block h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span>{{ submitting ? l('Authenticating Session...', 'Authentification de la session...') : l('Sign In to Console', 'Se connecter à la console') }}</span>
            <span v-if="!submitting" class="font-code-inline text-[18px]">→</span>
          </button>
        </form>

        <div class="mt-space-lg flex items-center justify-between pt-space-md font-body-sm text-body-sm">
          <span class="text-text-muted">{{ l('No workspace yet?', 'Pas encore d’espace de travail ?') }}</span>
          <NuxtLink to="/register" class="font-label-md text-label-md flex items-center gap-1 text-amber-spark transition-colors hover:text-rust-light">
            <span>{{ l('Create account', 'Créer un compte') }}</span>
            <span class="font-code-inline text-[16px]">↗</span>
          </NuxtLink>
        </div>
        </template>
      </div>

    </div>

    <!-- Toast -->
    <Teleport to="body">
      <div
        class="fixed bottom-6 right-6 z-50 flex items-center gap-space-sm rounded-lg bg-surface-container-high px-space-md py-space-sm shadow-2xl transition-all duration-300"
        :class="toastVisible ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-24 opacity-0 pointer-events-none'"
      >
        <span class="h-2 w-2 animate-ping rounded-full bg-amber-spark" />
        <span class="font-code-inline text-code-inline text-text-primary">{{ toastMessage }}</span>
      </div>
    </Teleport>
  </div>
</template>
