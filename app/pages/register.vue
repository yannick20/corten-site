<script setup lang="ts">
const { l } = useI18n()
const config = useRuntimeConfig()
const apiBase = computed(() => String(config.public.apiUrl || 'http://localhost:8080').replace(/\/$/, ''))

useHead({ title: computed(() => l('Create account — Corten', 'Créer un compte — Corten')) })

const fullName = ref('')
const country = ref('')
const city = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const acceptTerms = ref(false)
const submitting = ref(false)
const created = ref(false)
const errorMsg = ref<string | null>(null)

// Password strength gauge (Argon2id-backed console signup)
const hasMinLength = computed(() => password.value.length >= 12)
const hasSymbols = computed(() => /[^a-zA-Z0-9]/.test(password.value))
const hasNumbers = computed(() => /\d/.test(password.value))
const hasMixedCase = computed(() => /[a-z]/.test(password.value) && /[A-Z]/.test(password.value))
const passwordsMatch = computed(() => !confirmPassword.value || password.value === confirmPassword.value)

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
  toastTimer = setTimeout(() => (toastVisible.value = false), 3500)
}

function oauthSignup(provider: 'GitHub' | 'Google') {
  showToast(
    l(
      `Redirecting to ${provider} OAuth 2.0 consent…`,
      `Redirection vers l’autorisation OAuth 2.0 ${provider}…`,
    ),
  )
}

const turnstileToken = ref('')
// Captcha : bouton désactivé tant que le widget n'a pas produit de token
// (uniquement quand la protection est activée côté déploiement).
const turnstileSiteKey = useRuntimeConfig().public.turnstileSiteKey as string | undefined
const captchaOk = computed(() => !turnstileSiteKey || !!turnstileToken.value)

async function submitRegister() {
  errorMsg.value = null
  const trimmedEmail = email.value.trim()
  const trimmedName = fullName.value.trim()

  if (!trimmedEmail || !trimmedEmail.includes('@')) {
    errorMsg.value = l('Please enter a valid email address.', 'Veuillez saisir une adresse e-mail valide.')
    return
  }
  if (password.value.length < 8) {
    errorMsg.value = l(
      'Password must be at least 8 characters long (12+ recommended).',
      'Le mot de passe doit contenir au moins 8 caractères (12+ recommandés).',
    )
    return
  }
  if (password.value !== confirmPassword.value) {
    errorMsg.value = l(
      'Passwords do not match.',
      'Les mots de passe ne correspondent pas.',
    )
    return
  }
  if (!acceptTerms.value) {
    errorMsg.value = l(
      'Please accept the Terms of Service and Privacy Policy.',
      'Veuillez accepter les Conditions d’utilisation et la Politique de confidentialité.',
    )
    return
  }

  submitting.value = true
  try {
    const res = await fetch(`${apiBase.value}/console/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        turnstile_token: turnstileToken.value || undefined,
        email: trimmedEmail,
        password: password.value,
        name: trimmedName || null,
        country: country.value.trim() || null,
        city: city.value.trim() || null,
      }),
    })

    if (!res.ok) {
      let serverMsg = ''
      try {
        const body = await res.json()
        serverMsg = body?.message || body?.error || ''
      } catch {
        // non-JSON error body
      }
      if (res.status === 400) {
        errorMsg.value = serverMsg || l('Invalid email or password (min 8 chars).', 'E-mail ou mot de passe invalide (8 caractères min.).')
      } else if (res.status === 429) {
        errorMsg.value = l('Too many requests — please try again shortly.', 'Trop de requêtes — veuillez réessayer dans un instant.')
      } else {
        errorMsg.value = serverMsg || l(`Server error (HTTP ${res.status}).`, `Erreur serveur (HTTP ${res.status}).`)
      }
      return
    }

    created.value = true
    showToast(
      l(
        'Account created — check your inbox (or server logs in dev) to verify your email.',
        'Compte créé — vérifiez vos e-mails (ou les logs serveur en dev) pour confirmer votre adresse.',
      ),
    )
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
      <!-- Register card -->
      <div class="relative flex flex-col overflow-hidden rounded-xl bg-surface-container p-space-xl shadow-2xl">
        <div class="absolute left-0 right-0 top-0 h-[2px] bg-gradient-to-r from-rust-deep via-rust-light to-amber-spark" />

        <div class="mb-space-lg flex flex-col items-center text-center">
          <div class="mb-space-md flex h-14 w-14 items-center justify-center">
            <CortenLogo class="h-14 w-14" />
          </div>
          <h1 class="font-headline-md text-headline-md tracking-tight text-text-primary">
            {{ l('Create your Corten account', 'Créez votre compte Corten') }}
          </h1>
          <p class="mt-1 font-body-sm text-body-sm text-text-muted">
            {{ l('Free tier: 100k req/day resets at midnight UTC — no credit card required.', 'Palier gratuit : 100k req/jour réinitialisé à minuit UTC — sans carte bancaire.') }}
          </p>
        </div>

        <!-- Post-signup confirmation state -->
        <div v-if="created" class="flex flex-col items-center gap-space-md py-space-md text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-full bg-amber-spark/15 font-code-inline text-[24px] text-amber-spark">
            ✓
          </div>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">
            {{ l('Verify your email address', 'Vérifiez votre adresse e-mail') }}
          </h2>
          <p class="font-body-sm text-body-sm text-text-muted">
            {{ l('We sent a confirmation link to', 'Nous avons envoyé un lien de confirmation à') }}
            <span class="font-code-inline font-semibold text-amber-spark">{{ email }}</span>.
            {{ l('Click it to activate your Developer Console account.', 'Cliquez dessus pour activer votre compte Console développeur.') }}
          </p>
          <div class="mt-space-sm flex w-full flex-col gap-space-sm sm:flex-row">
            <NuxtLink
              to="/login"
              class="flex-1 rounded-lg bg-rust-core px-space-md py-2.5 text-center font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light"
            >
              {{ l('Go to Sign In', 'Aller à la connexion') }}
            </NuxtLink>
            <NuxtLink
              to="/docs"
              class="flex-1 rounded-lg bg-surface-container-high px-space-md py-2.5 text-center font-label-md text-label-md text-text-primary transition-colors hover:bg-surface-container-highest"
            >
              {{ l('Read Quickstart', 'Lire le guide') }}
            </NuxtLink>
          </div>
        </div>

        <template v-else>
          <!-- Divider: identity provider -->
          <div class="my-space-md flex items-center gap-space-sm">
            <div class="h-px flex-1 bg-steel-accent/40" />
            <span class="font-label-caps text-label-caps text-[10px] uppercase tracking-widest text-text-muted">
              {{ l('continue with provider', 'continuer avec un fournisseur') }}
            </span>
            <div class="h-px flex-1 bg-steel-accent/40" />
          </div>

          <!-- OAuth -->
          <div class="grid grid-cols-2 gap-space-sm">
            <button
              type="button"
              class="group flex cursor-pointer items-center justify-center gap-space-sm rounded-lg bg-surface-container-high px-space-md py-2 shadow-sm transition-colors hover:bg-surface-container-highest"
              @click="oauthSignup('GitHub')"
            >
              <svg class="h-4 w-4 fill-text-primary transition-colors group-hover:fill-rust-light" viewBox="0 0 24 24">
                <path clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" fill-rule="evenodd" />
              </svg>
              <span class="font-label-md text-label-md text-text-primary">GitHub</span>
            </button>
            <button
              type="button"
              class="flex cursor-pointer items-center justify-center gap-space-sm rounded-lg bg-surface-container-high px-space-md py-2 shadow-sm transition-colors hover:bg-surface-container-highest"
              @click="oauthSignup('Google')"
            >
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
            <span class="font-label-caps text-label-caps text-[10px] uppercase tracking-widest text-text-muted">
              {{ l('or register with email', 'ou inscrivez-vous par e-mail') }}
            </span>
            <div class="h-px flex-1 bg-steel-accent/40" />
          </div>

          <!-- Error Banner -->
          <div v-if="errorMsg" class="mb-space-md rounded-lg bg-error-container/50 px-space-md py-space-sm font-body-sm text-body-sm text-error">
            {{ errorMsg }}
          </div>

          <!-- Signup form -->
          <form class="flex flex-col gap-space-md" @submit.prevent="submitRegister">
            <div class="flex flex-col gap-1.5">
              <label for="reg-name" class="font-label-caps text-label-caps uppercase text-on-surface-variant">
                {{ l('Full Name', 'Nom complet') }}
              </label>
              <input
                id="reg-name"
                v-model="fullName"
                type="text"
                required
                autocomplete="name"
                :placeholder="l('Alex Moreau', 'Alex Moreau')"
                class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner transition-all placeholder:text-text-muted/50 focus:bg-surface-container-low focus:outline-none"
              >
            </div>

            <div class="grid grid-cols-1 gap-space-md sm:grid-cols-2">
              <div class="flex flex-col gap-1.5">
                <label for="reg-country" class="font-label-caps text-label-caps uppercase text-on-surface-variant">
                  {{ l('Country', 'Pays') }}
                </label>
                <input
                  id="reg-country"
                  v-model="country"
                  type="text"
                  required
                  autocomplete="country-name"
                  :placeholder="l('Congo', 'Congo')"
                  class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner transition-all placeholder:text-text-muted/50 focus:bg-surface-container-low focus:outline-none"
                >
              </div>
              <div class="flex flex-col gap-1.5">
                <label for="reg-city" class="font-label-caps text-label-caps uppercase text-on-surface-variant">
                  {{ l('City', 'Ville') }}
                </label>
                <input
                  id="reg-city"
                  v-model="city"
                  type="text"
                  required
                  autocomplete="address-level2"
                  :placeholder="l('Brazzaville', 'Brazzaville')"
                  class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner transition-all placeholder:text-text-muted/50 focus:bg-surface-container-low focus:outline-none"
                >
              </div>
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="reg-email" class="font-label-caps text-label-caps uppercase text-on-surface-variant">
                {{ l('Work Email', 'Adresse e-mail professionnelle') }}
              </label>
              <div class="relative">
                <input
                  id="reg-email"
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

            <div class="flex flex-col gap-1.5">
              <label for="reg-password" class="font-label-caps text-label-caps uppercase text-on-surface-variant">
                {{ l('Password', 'Mot de passe') }}
              </label>
              <div class="relative">
                <input
                  id="reg-password"
                  v-model="password"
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

            <!-- Password strength indicator (live) -->
            <div class="flex flex-col gap-1.5 pb-1 pt-0.5">
              <div class="font-label-caps flex items-center justify-between text-[10px] uppercase tracking-wider">
                <div class="flex items-center gap-1.5">
                  <span class="h-1.5 w-1.5 rounded-full" :class="[strength.dot, password ? 'animate-pulse' : '']" />
                  <span class="font-semibold" :class="password ? 'text-amber-spark' : 'text-text-muted'">{{ strength.label }}</span>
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

            <!-- Confirm password -->
            <div class="flex flex-col gap-1.5">
              <label for="reg-confirm" class="font-label-caps text-label-caps flex items-center justify-between uppercase text-on-surface-variant">
                <span>{{ l('Confirm Password', 'Confirmer le mot de passe') }}</span>
                <span v-if="confirmPassword && !passwordsMatch" class="font-code-inline text-[10px] text-error">
                  {{ l('Mismatch', 'Différent') }}
                </span>
              </label>
              <div class="relative">
                <input
                  id="reg-confirm"
                  v-model="confirmPassword"
                  :type="showConfirmPassword ? 'text' : 'password'"
                  required
                  autocomplete="new-password"
                  :placeholder="l('Repeat your password', 'Répétez votre mot de passe')"
                  class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner transition-all placeholder:text-text-muted/50 focus:bg-surface-container-low focus:outline-none"
                >
                <button
                  type="button"
                  :aria-label="l('Toggle confirm password visibility', 'Afficher ou masquer la confirmation')"
                  class="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-space-md text-text-muted transition-colors hover:text-text-primary"
                  @click="showConfirmPassword = !showConfirmPassword"
                >
                  <span class="font-code-inline text-[18px]">{{ showConfirmPassword ? '⦸' : '◉' }}</span>
                </button>
              </div>
            </div>

            <!-- Legal consent -->
            <div class="flex items-start gap-space-sm pt-1">
              <div class="relative flex items-center pt-0.5">
                <input
                  id="accept-terms"
                  v-model="acceptTerms"
                  type="checkbox"
                  required
                  class="h-4 w-4 cursor-pointer rounded bg-surface-container-lowest accent-rust-core focus:ring-0"
                >
              </div>
              <label for="accept-terms" class="font-body-sm text-body-sm cursor-pointer select-none leading-snug text-text-muted">
                {{ l('I agree to the', 'J’accepte les') }}
                <NuxtLink to="/terms" class="text-amber-spark hover:underline">{{ l('Terms of Service', 'Conditions d’utilisation') }}</NuxtLink>
                {{ l('and', 'et la') }}
                <NuxtLink to="/privacy" class="text-amber-spark hover:underline">{{ l('Privacy Policy', 'Politique de confidentialité') }}</NuxtLink>.
              </label>
            </div>

            <TurnstileWidget v-model="turnstileToken" class="mb-3" />

            <button
              type="submit"
              :disabled="submitting || !captchaOk"
              class="mt-2 flex w-full cursor-pointer items-center justify-center gap-space-sm rounded-lg bg-gradient-to-r from-rust-core via-rust-light to-rust-deep px-space-md py-2.5 font-headline-sm text-headline-sm text-white shadow-lg shadow-rust-core/20 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            >
              <svg v-if="submitting" class="-ml-1 mr-2 inline-block h-4 w-4 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>{{ submitting ? l('Creating Workspace...', 'Création de l’espace...') : l('Create Free Account', 'Créer un compte gratuit') }}</span>
              <span v-if="!submitting" class="font-code-inline text-[18px]">→</span>
            </button>
          </form>

          <div class="mt-space-lg flex items-center justify-between pt-space-md font-body-sm text-body-sm">
            <span class="text-text-muted">{{ l('Already have an account?', 'Vous avez déjà un compte ?') }}</span>
            <NuxtLink to="/login" class="font-label-md text-label-md flex items-center gap-1 text-amber-spark transition-colors hover:text-rust-light">
              <span>{{ l('Sign in', 'Se connecter') }}</span>
              <span class="font-code-inline text-[16px]">→</span>
            </NuxtLink>
          </div>
        </template>
      </div>
    </div>

    <!-- Toast -->
    <Teleport to="body">
      <div
        class="fixed bottom-6 right-6 z-50 flex items-center gap-space-sm rounded-lg bg-surface-container-high px-space-md py-space-sm shadow-2xl transition-all duration-300"
        :class="toastVisible ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-24 opacity-0'"
      >
        <span class="h-2 w-2 animate-ping rounded-full bg-amber-spark" />
        <span class="font-code-inline text-code-inline text-text-primary">{{ toastMessage }}</span>
      </div>
    </Teleport>
  </div>
</template>
