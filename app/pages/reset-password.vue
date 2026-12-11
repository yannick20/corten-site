<script setup lang="ts">
const { l } = useI18n()
const route = useRoute()
const config = useRuntimeConfig()
const apiBase = computed(() => String(config.public.apiUrl || 'http://localhost:8080').replace(/\/$/, ''))

useHead({ title: computed(() => l('Reset Password — Corten', 'Réinitialiser le mot de passe — Corten')) })

const initialToken = typeof route.query.token === 'string' ? route.query.token : ''
const initialApiKey = typeof route.query.api_key === 'string' ? route.query.api_key : ''

type Step = 'request' | 'reset' | 'requested' | 'done'
const step = ref<Step>(initialToken ? 'reset' : 'request')

const email = ref('')
const apiKey = ref(initialApiKey)
const token = ref(initialToken)
const newPassword = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const showConfirm = ref(false)
const showAdvanced = ref(Boolean(initialApiKey))
const submitting = ref(false)
const errorMsg = ref<string | null>(null)

// Live password strength gauge (Argon2id)
const hasMinLength = computed(() => newPassword.value.length >= 12)
const hasSymbols = computed(() => /[^a-zA-Z0-9]/.test(newPassword.value))
const hasNumbers = computed(() => /\d/.test(newPassword.value))
const hasMixedCase = computed(() => /[a-z]/.test(newPassword.value) && /[A-Z]/.test(newPassword.value))
const passwordsMatch = computed(() => !confirmPassword.value || newPassword.value === confirmPassword.value)

const poolSize = computed(() => {
  let pool = 0
  if (/[a-z]/.test(newPassword.value)) pool += 26
  if (/[A-Z]/.test(newPassword.value)) pool += 26
  if (/\d/.test(newPassword.value)) pool += 10
  if (/[^a-zA-Z0-9]/.test(newPassword.value)) pool += 33
  return pool
})

const entropyBits = computed(() => {
  if (!newPassword.value) return 0
  return Math.round(newPassword.value.length * Math.log2(Math.max(poolSize.value, 1)))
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

async function requestReset() {
  errorMsg.value = null
  const trimmedEmail = email.value.trim()
  if (!trimmedEmail || !trimmedEmail.includes('@')) {
    errorMsg.value = l('Please enter a valid email address.', 'Veuillez saisir une adresse e-mail valide.')
    return
  }

  submitting.value = true
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (apiKey.value.trim()) {
      headers.Authorization = `Bearer ${apiKey.value.trim()}`
    }

const forgotTurnstileToken = ref('')
const turnstileSiteKey = useRuntimeConfig().public.turnstileSiteKey as string | undefined
const forgotCaptchaOk = computed(() => !turnstileSiteKey || !!forgotTurnstileToken.value)
const resetCaptchaOk = computed(() => !turnstileSiteKey || !!resetTurnstileToken.value)
const resetTurnstileToken = ref('')

    const res = await fetch(`${apiBase.value}/v1/auth/forgot`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        turnstile_token: forgotTurnstileToken.value || undefined,
        email: trimmedEmail,
      }),
    })

    if (res.ok || res.status === 204) {
      step.value = 'requested'
      return
    }

    if (res.status === 401 && !apiKey.value.trim()) {
      // End-user reset endpoint expects a project api_key; show guidance
      showAdvanced.value = true
      errorMsg.value = l(
        'Project api_key required for /v1/auth/forgot — enter your corten_* api_key below or contact support@corten.dev for Console accounts.',
        'Une api_key projet est requise pour /v1/auth/forgot — renseignez votre clé corten_* ci-dessous ou contactez support@corten.dev pour un compte Console.',
      )
      return
    }

    let serverMsg = ''
    try {
      const body = await res.json()
      serverMsg = body?.message || body?.error || ''
    } catch {
      // ignore
    }
    errorMsg.value = serverMsg || l(`Request failed (HTTP ${res.status}).`, `Échec de la demande (HTTP ${res.status}).`)
  } catch {
    errorMsg.value = l(
      `Cannot reach Corten server at ${apiBase.value}. Make sure corten-server is running.`,
      `Impossible de joindre le serveur Corten à ${apiBase.value}. Vérifiez que corten-server est démarré.`,
    )
  } finally {
    submitting.value = false
  }
}

async function submitNewPassword() {
  errorMsg.value = null
  const tok = token.value.trim()
  if (!tok) {
    errorMsg.value = l('Please enter your reset token.', 'Veuillez saisir votre jeton de réinitialisation.')
    return
  }
  if (newPassword.value.length < 8) {
    errorMsg.value = l(
      'Password must be at least 8 characters long (12+ recommended).',
      'Le mot de passe doit contenir au moins 8 caractères (12+ recommandés).',
    )
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    errorMsg.value = l('Passwords do not match.', 'Les mots de passe ne correspondent pas.')
    return
  }

  submitting.value = true
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (apiKey.value.trim()) {
      headers.Authorization = `Bearer ${apiKey.value.trim()}`
    }

    const res = await fetch(`${apiBase.value}/v1/auth/reset`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        turnstile_token: resetTurnstileToken.value || undefined,
        token: tok,
        new_password: newPassword.value,
      }),
    })

    if (res.ok || res.status === 204) {
      step.value = 'done'
      newPassword.value = ''
      confirmPassword.value = ''
      return
    }

    if (res.status === 401) {
      errorMsg.value = l(
        'Invalid or expired reset token (valid for 30 minutes, single use).',
        'Jeton de réinitialisation invalide ou expiré (valable 30 minutes, usage unique).',
      )
      return
    }

    let serverMsg = ''
    try {
      const body = await res.json()
      serverMsg = body?.message || body?.error || ''
    } catch {
      // ignore
    }
    errorMsg.value = serverMsg || l(`Reset failed (HTTP ${res.status}).`, `Échec de la réinitialisation (HTTP ${res.status}).`)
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
      <div class="relative flex flex-col overflow-hidden rounded-xl bg-surface-container p-space-xl shadow-2xl">
        <div class="absolute left-0 right-0 top-0 h-[2px] bg-gradient-to-r from-rust-deep via-rust-light to-amber-spark" />

        <div class="mb-space-lg flex flex-col items-center text-center">
          <div class="mb-space-md flex h-14 w-14 items-center justify-center">
            <CortenLogo class="h-14 w-14" />
          </div>
          <h1 class="font-headline-md text-headline-md tracking-tight text-text-primary">
            {{ step === 'reset' ? l('Choose a new password', 'Choisissez un nouveau mot de passe') : l('Reset your password', 'Réinitialiser votre mot de passe') }}
          </h1>
          <p class="mt-1 font-body-sm text-body-sm text-text-muted">
            {{ step === 'reset'
              ? l('Single-use token (30 min TTL). All previous sessions will be revoked.', 'Jeton à usage unique (30 min). Toutes les sessions précédentes seront révoquées.')
              : l('Enter your email and we will send you a single-use reset link.', 'Saisissez votre e-mail pour recevoir un lien de réinitialisation à usage unique.') }}
          </p>
        </div>

        <!-- Step: Email Sent -->
        <div v-if="step === 'requested'" class="flex flex-col items-center gap-space-md py-space-md text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-full bg-amber-spark/15 font-code-inline text-[24px] text-amber-spark">
            ✉
          </div>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">
            {{ l('Check your inbox', 'Vérifiez votre boîte de réception') }}
          </h2>
          <p class="font-body-sm text-body-sm text-text-muted">
            {{ l('If an account exists for', 'Si un compte existe pour') }}
            <span class="font-code-inline font-semibold text-amber-spark">{{ email }}</span>,
            {{ l('a reset token valid for 30 minutes has been dispatched.', 'un jeton de réinitialisation valable 30 minutes vient d’être envoyé.') }}
          </p>
          <button
            type="button"
            class="mt-space-xs w-full cursor-pointer rounded-lg bg-rust-core px-space-md py-2.5 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light"
            @click="step = 'reset'; errorMsg = null"
          >
            {{ l('I have my reset token →', 'J’ai reçu mon jeton →') }}
          </button>
          <NuxtLink to="/login" class="font-body-sm text-body-sm text-text-muted transition-colors hover:text-text-primary">
            {{ l('← Back to Sign In', '← Retour à la connexion') }}
          </NuxtLink>
        </div>

        <!-- Step: Done -->
        <div v-else-if="step === 'done'" class="flex flex-col items-center gap-space-md py-space-md text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-full bg-amber-spark/15 font-code-inline text-[24px] text-amber-spark">
            ✓
          </div>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">
            {{ l('Password updated', 'Mot de passe mis à jour') }}
          </h2>
          <p class="font-body-sm text-body-sm text-text-muted">
            {{ l('Your new Argon2id password is active and all previous sessions have been revoked.', 'Votre nouveau mot de passe Argon2id est actif et toutes les anciennes sessions ont été révoquées.') }}
          </p>
          <NuxtLink
            to="/login"
            class="mt-space-sm w-full rounded-lg bg-gradient-to-r from-rust-core via-rust-light to-rust-deep px-space-md py-2.5 text-center font-headline-sm text-headline-sm text-white shadow-lg shadow-rust-core/20 transition-all hover:brightness-110"
          >
            {{ l('Sign In Now →', 'Se connecter →') }}
          </NuxtLink>
        </div>

        <!-- Step 1: Request Reset -->
        <template v-else-if="step === 'request'">
          <div v-if="errorMsg" class="mb-space-md rounded-lg bg-error-container/50 px-space-md py-space-sm font-body-sm text-body-sm text-error">
            {{ errorMsg }}
          </div>

          <form class="flex flex-col gap-space-md" @submit.prevent="requestReset">
            <div class="flex flex-col gap-1.5">
              <label for="forgot-email" class="font-label-caps text-label-caps uppercase text-on-surface-variant">
                {{ l('Email Address', 'Adresse e-mail') }}
              </label>
              <div class="relative">
                <input
                  id="forgot-email"
                  v-model="email"
                  type="email"
                  required
                  autocomplete="email"
                  placeholder="alex@acme.dev"
                  class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner transition-all placeholder:text-text-muted/50 focus:bg-surface-container-low focus:outline-none"
                >
                <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-space-md text-text-muted">
                  <span class="font-code-inline text-[18px]">@</span>
                </div>
              </div>
            </div>

            <!-- Optional project api_key for /v1/auth/forgot -->
            <div class="flex flex-col gap-1.5">
              <button
                type="button"
                class="flex cursor-pointer items-center justify-between text-left font-label-caps text-[10px] uppercase tracking-wider text-text-muted transition-colors hover:text-amber-spark"
                @click="showAdvanced = !showAdvanced"
              >
                <span>{{ l('Project API Key (end-user /v1/auth/forgot)', 'Clé API Projet (/v1/auth/forgot)') }}</span>
                <span>{{ showAdvanced ? '−' : '+' }}</span>
              </button>
              <input
                v-if="showAdvanced"
                v-model="apiKey"
                type="text"
                placeholder="corten_..."
                class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner transition-all placeholder:text-text-muted/50 focus:bg-surface-container-low focus:outline-none"
              >
            </div>

                        <TurnstileWidget v-model="forgotTurnstileToken" class="mb-3" />

<button
              type="submit"
              :disabled="submitting || !forgotCaptchaOk"
              class="mt-1 flex w-full cursor-pointer items-center justify-center gap-space-sm rounded-lg bg-gradient-to-r from-rust-core via-rust-light to-rust-deep px-space-md py-2.5 font-headline-sm text-headline-sm text-white shadow-lg shadow-rust-core/20 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            >
              <span>{{ submitting ? l('Sending Reset Link…', 'Envoi en cours…') : l('Send Reset Link', 'Envoyer le lien') }}</span>
              <span v-if="!submitting" class="font-code-inline text-[18px]">→</span>
            </button>
          </form>

          <div class="mt-space-lg flex items-center justify-between pt-space-md font-body-sm text-body-sm">
            <NuxtLink to="/login" class="text-text-muted transition-colors hover:text-text-primary">
              {{ l('← Back to Sign In', '← Connexion') }}
            </NuxtLink>
            <button
              type="button"
              class="cursor-pointer font-label-md text-label-md text-amber-spark transition-colors hover:text-rust-light"
              @click="step = 'reset'; errorMsg = null"
            >
              {{ l('Already have a token?', 'J’ai déjà un jeton') }}
            </button>
          </div>
        </template>

        <!-- Step 2: Apply Reset Token + New Password -->
        <template v-else>
          <div v-if="errorMsg" class="mb-space-md rounded-lg bg-error-container/50 px-space-md py-space-sm font-body-sm text-body-sm text-error">
            {{ errorMsg }}
          </div>

          <form class="flex flex-col gap-space-md" @submit.prevent="submitNewPassword">
            <div class="flex flex-col gap-1.5">
              <label for="reset-token" class="font-label-caps text-label-caps uppercase text-on-surface-variant">
                {{ l('Reset Token', 'Jeton de réinitialisation') }}
              </label>
              <input
                id="reset-token"
                v-model="token"
                type="text"
                required
                :placeholder="l('Paste your single-use token', 'Collez votre jeton à usage unique')"
                class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner transition-all placeholder:text-text-muted/50 focus:bg-surface-container-low focus:outline-none"
              >
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="reset-pass" class="font-label-caps text-label-caps uppercase text-on-surface-variant">
                {{ l('New Password', 'Nouveau mot de passe') }}
              </label>
              <div class="relative">
                <input
                  id="reset-pass"
                  v-model="newPassword"
                  :type="showPassword ? 'text' : 'password'"
                  required
                  autocomplete="new-password"
                  :placeholder="l('At least 12 characters', 'Au moins 12 caractères')"
                  class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner transition-all placeholder:text-text-muted/50 focus:bg-surface-container-low focus:outline-none"
                >
                <button
                  type="button"
                  :aria-label="l('Toggle password visibility', 'Afficher ou masquer le mot de passe')"
                  class="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-space-md text-text-muted transition-colors hover:text-text-primary"
                  @click="showPassword = !showPassword"
                >
                  <span class="font-code-inline text-[18px]">{{ showPassword ? '⦸' : '◉' }}</span>
                </button>
              </div>
            </div>

            <!-- Live strength gauge -->
            <div class="flex flex-col gap-1.5 pb-1 pt-0.5">
              <div class="font-label-caps flex items-center justify-between text-[10px] uppercase tracking-wider">
                <div class="flex items-center gap-1.5">
                  <span class="h-1.5 w-1.5 rounded-full" :class="[strength.dot, newPassword ? 'animate-pulse' : '']" />
                  <span class="font-semibold" :class="newPassword ? 'text-amber-spark' : 'text-text-muted'">{{ strength.label }}</span>
                  <span class="text-text-muted">•</span>
                  <span class="font-code-inline lowercase text-text-muted">{{ entropyBits }}-{{ l('bit entropy', 'bits d’entropie') }}</span>
                </div>
                <span class="font-code-inline text-[10px] text-rust-light">Argon2id</span>
              </div>
              <div class="grid h-1.5 grid-cols-4 gap-1.5">
                <div
                  v-for="(barClass, i) in barClasses"
                  :key="i"
                  class="h-full rounded-full transition-all duration-300"
                  :class="i < strength.bars ? `${barClass} shadow-sm` : 'bg-steel-accent/40'"
                />
              </div>
              <div class="font-code-inline flex flex-wrap items-center justify-between gap-1 pt-0.5 text-[11px] text-text-muted">
                <span class="flex items-center gap-1 transition-colors" :class="hasMinLength ? 'text-amber-spark' : 'text-text-muted/70'">
                  <span>{{ hasMinLength ? '✓' : '—' }}</span>{{ l('≥12 chars', '≥12 car.') }}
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

            <div class="flex flex-col gap-1.5">
              <label for="reset-confirm" class="font-label-caps text-label-caps flex items-center justify-between uppercase text-on-surface-variant">
                <span>{{ l('Confirm New Password', 'Confirmer le mot de passe') }}</span>
                <span v-if="confirmPassword && !passwordsMatch" class="font-code-inline text-[10px] text-error">
                  {{ l('Mismatch', 'Différent') }}
                </span>
              </label>
              <div class="relative">
                <input
                  id="reset-confirm"
                  v-model="confirmPassword"
                  :type="showConfirm ? 'text' : 'password'"
                  required
                  autocomplete="new-password"
                  :placeholder="l('Repeat your new password', 'Répétez votre nouveau mot de passe')"
                  class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner transition-all placeholder:text-text-muted/50 focus:bg-surface-container-low focus:outline-none"
                >
                <button
                  type="button"
                  :aria-label="l('Toggle confirm visibility', 'Afficher ou masquer la confirmation')"
                  class="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-space-md text-text-muted transition-colors hover:text-text-primary"
                  @click="showConfirm = !showConfirm"
                >
                  <span class="font-code-inline text-[18px]">{{ showConfirm ? '⦸' : '◉' }}</span>
                </button>
              </div>
            </div>

                        <TurnstileWidget v-model="resetTurnstileToken" class="mb-3" />

<button
              type="submit"
              :disabled="submitting || !resetCaptchaOk"
              class="mt-1 flex w-full cursor-pointer items-center justify-center gap-space-sm rounded-lg bg-gradient-to-r from-rust-core via-rust-light to-rust-deep px-space-md py-2.5 font-headline-sm text-headline-sm text-white shadow-lg shadow-rust-core/20 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            >
              <span>{{ submitting ? l('Updating Password…', 'Mise à jour…') : l('Update Password', 'Mettre à jour le mot de passe') }}</span>
              <span v-if="!submitting" class="font-code-inline text-[18px]">→</span>
            </button>
          </form>

          <div class="mt-space-lg flex items-center justify-between pt-space-md font-body-sm text-body-sm">
            <button
              type="button"
              class="cursor-pointer text-text-muted transition-colors hover:text-text-primary"
              @click="step = 'request'; errorMsg = null"
            >
              {{ l('← Request a new link', '← Demander un lien') }}
            </button>
            <NuxtLink to="/login" class="font-label-md text-label-md text-amber-spark transition-colors hover:text-rust-light">
              {{ l('Sign in →', 'Connexion →') }}
            </NuxtLink>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
