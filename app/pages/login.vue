<script setup lang="ts">
const { l } = useI18n()

useHead({ title: computed(() => l('Sign in — Corten', 'Connexion — Corten')) })

const password = ref('')
const showPassword = ref(false)
const keepSignedIn = ref(true)
const submitting = ref(false)
const copied = ref(false)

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

async function copyCli() {
  try {
    await navigator.clipboard.writeText('corten auth login --device')
    copied.value = true
    showToast(l('CLI command copied: corten auth login', 'Commande CLI copiée : corten auth login'))
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    showToast(l('Failed to copy to clipboard', 'Échec de la copie dans le presse-papiers'))
  }
}

function passkeyLogin() {
  showToast(l('Waiting for hardware security key touch...', 'En attente du toucher de la clé de sécurité matérielle...'))
}

function submitLogin() {
  submitting.value = true
  setTimeout(() => {
    submitting.value = false
    showToast(l('Authenticated. Routing to cluster console...', 'Authentifié. Redirection vers la console du cluster...'))
  }, 1200)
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

        <!-- Passkey -->
        <button
          type="button"
          class="group relative flex w-full items-center justify-between rounded-lg bg-surface-container-high px-space-md py-space-sm shadow-sm transition-all hover:bg-surface-container-highest"
          @click="passkeyLogin"
        >
          <div class="flex items-center gap-space-md">
            <div class="flex h-8 w-8 items-center justify-center rounded bg-code-surface font-code-inline text-[20px] text-amber-spark transition-transform group-hover:scale-105">
              ⚿
            </div>
            <div class="flex flex-col text-left">
              <span class="font-label-md text-label-md text-text-primary transition-colors group-hover:text-amber-spark">{{ l('Sign in with Passkey', 'Connexion avec Passkey') }}</span>
              <span class="font-label-caps text-label-caps uppercase text-text-muted">Yubikey / TouchID / TPM</span>
            </div>
          </div>
          <span class="font-label-caps rounded bg-surface-container-lowest px-space-xs py-0.5 text-label-caps uppercase text-amber-spark">FIDO2 L3</span>
        </button>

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

        <!-- Credentials form -->
        <form class="flex flex-col gap-space-md" @submit.prevent="submitLogin">
          <div class="flex flex-col gap-1.5">
            <label for="work-email" class="font-label-caps text-label-caps flex justify-between uppercase text-on-surface-variant">
              <span>{{ l('Email Address', 'Adresse e-mail') }}</span>
              <span class="font-code-inline text-[11px] lowercase text-text-muted">user@domain.com</span>
            </label>
            <div class="relative">
              <input
                id="work-email"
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
              <a href="#" class="font-label-caps text-label-caps uppercase text-rust-light transition-colors hover:text-amber-spark">{{ l('Forgot Password?', 'Mot de passe oublié ?') }}</a>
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

          <!-- Password strength indicator (live) -->
          <div class="flex flex-col gap-1.5 pb-1 pt-0.5">
            <div class="font-label-caps flex items-center justify-between text-[10px] uppercase tracking-wider">
              <div class="flex items-center gap-1.5">
                <span class="h-1.5 w-1.5 rounded-full" :class="[strength.dot, password ? 'animate-pulse' : '']" />
                <span class="font-semibold" :class="password ? 'text-amber-spark' : 'text-text-muted'">{{ strength.label }}</span>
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
            <div class="font-code-inline flex items-center justify-between pt-0.5 text-[11px] text-text-muted">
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
              {{ l('Keep signed in for 30 days', 'Rester connecté 30 jours') }} <span class="font-code-inline text-code-inline text-rust-light/90">({{ l('Hardware Enclave Bound', 'Lié à l’enclave matérielle') }})</span>
            </label>
          </div>

          <button
            type="submit"
            :disabled="submitting"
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
          <a href="#" class="font-label-md text-label-md flex items-center gap-1 text-amber-spark transition-colors hover:text-rust-light">
            <span>{{ l('Create account', 'Créer un compte') }}</span>
            <span class="font-code-inline text-[16px]">↗</span>
          </a>
        </div>
      </div>

      <!-- CLI hint -->
      <div class="flex items-center justify-between rounded-lg bg-surface-container-lowest p-space-sm px-space-md shadow-md">
        <div class="flex min-w-0 items-center gap-space-sm">
          <span class="font-code-inline text-code-inline select-none text-rust-light">$</span>
          <span class="font-code-inline text-code-inline truncate text-text-muted">corten auth login --device</span>
        </div>
        <button
          type="button"
          :title="l('Copy CLI login command', 'Copier la commande de connexion CLI')"
          class="flex shrink-0 items-center justify-center p-1 text-text-muted transition-colors hover:text-amber-spark"
          @click="copyCli"
        >
          <span class="font-code-inline text-[18px]">{{ copied ? '✓' : '⧉' }}</span>
        </button>
      </div>

      <!-- Security badges -->
      <div class="flex flex-col items-center justify-center gap-space-xs text-center">
        <div class="font-label-caps text-label-caps flex items-center gap-space-md uppercase text-text-muted">
          <div class="flex items-center gap-1">
            <span class="h-1.5 w-1.5 rounded-full bg-rust-light" />
            <span>{{ l('AMD SEV-SNP Enclave', 'Enclave AMD SEV-SNP') }}</span>
          </div>
          <span>•</span>
          <div class="flex items-center gap-1">
            <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
            <span>{{ l('Zero-Knowledge Proofs', 'Preuves à divulgation nulle') }}</span>
          </div>
        </div>
        <p class="font-body-sm text-body-sm text-[11px] text-text-muted/70">
          {{ l('Protected by hardware root-of-trust with ephemeral HSM ephemeral key-pairs.', 'Protégé par une racine de confiance matérielle avec des paires de clés HSM éphémères.') }}
        </p>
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
