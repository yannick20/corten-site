<script setup lang="ts">
const { l } = useI18n()
const route = useRoute()
const config = useRuntimeConfig()
const apiBase = computed(() => String(config.public.apiUrl || 'http://localhost:8080').replace(/\/$/, ''))

useHead({ title: computed(() => l('Verify Email — Corten', 'Vérifier votre e-mail — Corten')) })

type VerifyState = 'idle' | 'loading' | 'success' | 'error'

const tokenInput = ref(typeof route.query.token === 'string' ? route.query.token : '')
const state = ref<VerifyState>('idle')
const errorMsg = ref<string | null>(null)
const serverDetail = ref<string | null>(null)

async function verifyToken(rawToken?: string) {
  const tok = (rawToken ?? tokenInput.value).trim()
  if (!tok) {
    errorMsg.value = l('Please enter a verification token.', 'Veuillez saisir un jeton de vérification.')
    state.value = 'error'
    return
  }

  state.value = 'loading'
  errorMsg.value = null
  serverDetail.value = null

  try {
    const res = await fetch(
      `${apiBase.value}/console/auth/verify-email?token=${encodeURIComponent(tok)}`,
      { method: 'GET' },
    )
    const text = await res.text()

    if (res.ok) {
      state.value = 'success'
      serverDetail.value = text || null
      return
    }

    state.value = 'error'
    if (res.status === 401) {
      errorMsg.value = l(
        'This verification link is invalid, expired, or has already been used.',
        'Ce lien de vérification est invalide, expiré ou a déjà été utilisé.',
      )
    } else if (res.status === 400) {
      errorMsg.value = l('Missing or malformed verification token.', 'Jeton de vérification manquant ou mal formé.')
    } else {
      errorMsg.value = l(`Verification failed (HTTP ${res.status}).`, `Échec de la vérification (HTTP ${res.status}).`)
    }
  } catch {
    state.value = 'error'
    errorMsg.value = l(
      `Cannot reach Corten server at ${apiBase.value}. Make sure corten-server is running.`,
      `Impossible de joindre le serveur Corten à ${apiBase.value}. Vérifiez que corten-server est démarré.`,
    )
  }
}

onMounted(() => {
  if (tokenInput.value.trim()) {
    verifyToken(tokenInput.value)
  }
})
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
            {{ l('Email Verification', 'Vérification de l’e-mail') }}
          </h1>
          <p class="mt-1 font-body-sm text-body-sm text-text-muted">
            {{ l('Activate your Corten Developer Console account.', 'Activez votre compte Console développeur Corten.') }}
          </p>
        </div>

        <!-- Loading -->
        <div v-if="state === 'loading'" class="flex flex-col items-center gap-space-md py-space-xl text-center">
          <svg class="h-10 w-10 animate-spin text-amber-spark" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p class="font-body-md text-body-md text-on-surface-variant">
            {{ l('Validating your verification token…', 'Validation de votre jeton de vérification…') }}
          </p>
        </div>

        <!-- Success -->
        <div v-else-if="state === 'success'" class="flex flex-col items-center gap-space-md py-space-md text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-full bg-amber-spark/15 font-code-inline text-[24px] text-amber-spark">
            ✓
          </div>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">
            {{ l('Email verified!', 'Adresse e-mail vérifiée !') }}
          </h2>
          <p class="font-body-sm text-body-sm text-text-muted">
            {{ l('Your Developer Console account is now active. You can sign in and create your first project.', 'Votre compte Console développeur est maintenant actif. Vous pouvez vous connecter et créer votre premier projet.') }}
          </p>
          <div class="mt-space-sm flex w-full flex-col gap-space-sm sm:flex-row">
            <NuxtLink
              to="/login"
              class="flex-1 rounded-lg bg-gradient-to-r from-rust-core via-rust-light to-rust-deep px-space-md py-2.5 text-center font-headline-sm text-headline-sm text-white shadow-lg shadow-rust-core/20 transition-all hover:brightness-110"
            >
              {{ l('Sign In Now →', 'Se connecter →') }}
            </NuxtLink>
          </div>
        </div>

        <!-- Idle or Error: manual token verification form -->
        <template v-else>
          <div v-if="errorMsg" class="mb-space-md rounded-lg bg-error-container/50 px-space-md py-space-sm font-body-sm text-body-sm text-error">
            {{ errorMsg }}
          </div>

          <form class="flex flex-col gap-space-md" @submit.prevent="verifyToken()">
            <div class="flex flex-col gap-1.5">
              <label for="verify-token" class="font-label-caps text-label-caps uppercase text-on-surface-variant">
                {{ l('Verification Token', 'Jeton de vérification') }}
              </label>
              <input
                id="verify-token"
                v-model="tokenInput"
                type="text"
                required
                :placeholder="l('Paste the token from your verification email', 'Collez le jeton reçu par e-mail')"
                class="font-code-inline w-full rounded-lg bg-surface-container-lowest px-space-md py-2 text-code-inline text-text-primary shadow-inner transition-all placeholder:text-text-muted/50 focus:bg-surface-container-low focus:outline-none"
              >
              <p class="font-body-sm text-[11px] text-text-muted">
                {{ l('Opening a link with ?token=... verifies automatically.', 'L’ouverture d’un lien avec ?token=... lance la vérification automatiquement.') }}
              </p>
            </div>

            <button
              type="submit"
              class="mt-1 flex w-full cursor-pointer items-center justify-center gap-space-sm rounded-lg bg-gradient-to-r from-rust-core via-rust-light to-rust-deep px-space-md py-2.5 font-headline-sm text-headline-sm text-white shadow-lg shadow-rust-core/20 transition-all hover:brightness-110 active:scale-[0.99]"
            >
              <span>{{ l('Verify Email', 'Vérifier l’e-mail') }}</span>
              <span class="font-code-inline text-[18px]">→</span>
            </button>
          </form>

          <div class="mt-space-lg flex items-center justify-between pt-space-md font-body-sm text-body-sm">
            <NuxtLink to="/register" class="text-text-muted transition-colors hover:text-text-primary">
              {{ l('← Back to Sign Up', '← Retour à l’inscription') }}
            </NuxtLink>
            <NuxtLink to="/login" class="font-label-md text-label-md text-amber-spark transition-colors hover:text-rust-light">
              {{ l('Sign in →', 'Connexion →') }}
            </NuxtLink>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
