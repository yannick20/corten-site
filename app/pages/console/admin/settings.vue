<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l, locale } = useI18n()
const { apiBase, authedFetch, developerEmail, refreshAvatar } = useConsole()

useHead({ title: computed(() => l('Admin Settings — Corten Admin', 'Paramètres Admin — Admin Corten')) })

const tab = ref<'profil' | 'password' | 'providers' | 'security'>('profil')
const TABS = computed(() => [
  { key: 'profil' as const, label: l('Profil', 'Profil'), icon: '👤' },
  { key: 'password' as const, label: l('Password', 'Mot de passe'), icon: '🔑' },
  { key: 'providers' as const, label: l('Corten Providers', 'Providers Corten'), icon: '🔗' },
  { key: 'security' as const, label: l('Security', 'Sécurité'), icon: '🛡' },
])

// ---------------------------------------------------------------------------
// Profil
// ---------------------------------------------------------------------------
interface Profile {
  full_name: string | null
  company: string | null
  country: string | null
  city: string | null
  phone: string | null
  bio: string | null
  website: string | null
  timezone: string | null
}
const profile = ref<Profile>({
  full_name: null, company: null, country: null, city: null,
  phone: null, bio: null, website: null, timezone: null,
})
const profileLoading = ref(false)
const profileSaved = ref(false)
const profileError = ref<string | null>(null)

async function loadProfile() {
  profileLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/profile`)
    if (res.ok) {
      const d = (await res.json())?.data ?? {}
      profile.value = {
        full_name: d.full_name ?? '', company: d.company ?? '', country: d.country ?? '',
        city: d.city ?? '', phone: d.phone ?? '', bio: d.bio ?? '',
        website: d.website ?? '', timezone: d.timezone ?? '',
      }
    }
  } catch { /* silencieux */ } finally {
    profileLoading.value = false
  }
}

async function saveProfile() {
  profileError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile.value),
    })
    if (res.ok) {
      profileSaved.value = true
      refreshAvatar()
      setTimeout(() => (profileSaved.value = false), 2500)
    } else {
      profileError.value = `HTTP ${res.status}`
    }
  } catch {
    profileError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  }
}

// ---------------------------------------------------------------------------
// Mot de passe
// ---------------------------------------------------------------------------
const pwd = ref({ current: '', next: '', confirm: '' })
const pwdSaving = ref(false)
const pwdOk = ref(false)
const pwdError = ref<string | null>(null)

async function savePassword() {
  if (pwd.value.next !== pwd.value.confirm) {
    pwdError.value = l('Passwords do not match.', 'Les mots de passe ne correspondent pas.')
    return
  }
  if (pwd.value.next.length < 8) {
    pwdError.value = l('New password must be at least 8 characters.', 'Le nouveau mot de passe doit contenir au moins 8 caractères.')
    return
  }
  pwdSaving.value = true
  pwdError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/auth/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ current_password: pwd.value.current, new_password: pwd.value.next }),
    })
    if (res.ok || res.status === 204) {
      pwdOk.value = true
      pwd.value = { current: '', next: '', confirm: '' }
      setTimeout(() => (pwdOk.value = false), 2500)
    } else if (res.status === 401) {
      pwdError.value = l('Current password is incorrect.', 'Mot de passe actuel incorrect.')
    } else {
      pwdError.value = `HTTP ${res.status}`
    }
  } catch {
    pwdError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    pwdSaving.value = false
  }
}

// ---------------------------------------------------------------------------
// Sécurité — 2FA (email + TOTP)
// ---------------------------------------------------------------------------
interface MfaStatus {
  email_2fa_enabled: boolean
  totp_enabled: boolean
  recovery_codes_remaining?: number
}
const mfa = ref<MfaStatus>({ email_2fa_enabled: false, totp_enabled: false })
const mfaLoading = ref(false)
const mfaError = ref<string | null>(null)
const totpSetup = ref<{ secret_base32: string; otpauth_url: string; qr_svg: string } | null>(null)
const totpCode = ref('')
const totpVerifyOk = ref(false)
// Codes de secours : affichés UNE fois (à l'activation TOTP ou régénération).
const recoveryCodes = ref<string[]>([])
const recoveryRegenCode = ref('')
const totpDisableCode = ref('')
const mfaAction = ref<string | null>(null)

async function loadMfa() {
  mfaLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/auth/mfa`)
    if (res.ok) mfa.value = (await res.json())?.data ?? { email_2fa_enabled: false, totp_enabled: false }
  } catch { /* silencieux */ } finally {
    mfaLoading.value = false
  }
}

async function toggleEmailMfa(enabled: boolean) {
  mfaAction.value = 'email'
  mfaError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/auth/mfa/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    })
    if (res.ok || res.status === 204) await loadMfa()
    else mfaError.value = `HTTP ${res.status}`
  } catch {
    mfaError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    mfaAction.value = null
  }
}

async function totpSetupStart() {
  mfaAction.value = 'setup'
  mfaError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/auth/mfa/totp/setup`, { method: 'POST' })
    if (res.ok) totpSetup.value = (await res.json())?.data ?? null
    else mfaError.value = `HTTP ${res.status}`
  } catch {
    mfaError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    mfaAction.value = null
  }
}

async function totpVerify() {
  mfaAction.value = 'verify'
  mfaError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/auth/mfa/totp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: totpCode.value.trim() }),
    })
    if (res.ok || res.status === 204) {
      totpSetup.value = null
      totpCode.value = ''
      totpVerifyOk.value = true
      // Codes de secours : générés à l'activation — à télécharger MAINTENANT.
      try {
        const d = (await res.json())?.data
        if (d?.recovery_codes?.length) recoveryCodes.value = d.recovery_codes
      } catch {}
      await loadMfa()
      setTimeout(() => (totpVerifyOk.value = false), 2500)
    } else {
      mfaError.value = res.status === 400
        ? l('Invalid TOTP code.', 'Code TOTP invalide.')
        : `HTTP ${res.status}`
    }
  } catch {
    mfaError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    mfaAction.value = null
  }
}

async function recoveryRegenerate() {
  mfaAction.value = 'regen'
  mfaError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/auth/mfa/recovery/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: recoveryRegenCode.value.trim() }),
    })
    if (res.ok) {
      recoveryCodes.value = (await res.json())?.data?.recovery_codes ?? []
      recoveryRegenCode.value = ''
      await loadMfa()
    } else {
      mfaError.value = res.status === 400
        ? l('Invalid TOTP code.', 'Code TOTP invalide.')
        : `HTTP ${res.status}`
    }
  } catch {
    mfaError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    mfaAction.value = null
  }
}

function copyRecoveryCodes() {
  navigator.clipboard.writeText(recoveryCodes.value.join('\n'))
}

async function totpDisable() {
  mfaAction.value = 'disable'
  mfaError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/auth/mfa/totp/disable`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: totpDisableCode.value.trim() }),
    })
    if (res.ok || res.status === 204) {
      totpDisableCode.value = ''
      await loadMfa()
    } else if (res.status === 400) {
      mfaError.value = l('Invalid TOTP code.', 'Code TOTP invalide.')
    } else {
      mfaError.value = `HTTP ${res.status}`
    }
  } catch {
    mfaError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    mfaAction.value = null
  }
}

onMounted(() => {
  loadProfile()
  loadMfa()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">⚙</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Admin Settings', 'Paramètres Admin') }}</h1>
        <span
          v-if="developerEmail"
          class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
        >{{ developerEmail }}</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Manage your admin account — profile, password, Corten sign-in providers and two-factor authentication.',
            'Gérez votre compte admin — profil, mot de passe, providers de connexion Corten et double authentification.')
        }}
      </p>
    </section>

    <!-- 2. Tabs -->
    <section class="flex flex-wrap items-center gap-1.5">
      <button
        v-for="t in TABS"
        :key="t.key"
        type="button"
        class="cursor-pointer rounded-lg border px-3.5 py-1.5 font-label-md text-label-md transition-colors"
        :class="tab === t.key
          ? 'border-amber-spark bg-amber-spark/15 text-amber-spark'
          : 'border-steel-accent bg-charcoal-surface text-text-muted hover:text-text-primary'"
        @click="tab = t.key"
      >
        {{ t.icon }} {{ t.label }}
      </button>
    </section>

    <!-- 3. Profil -->
    <section v-if="tab === 'profil'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
      <h2 class="mb-4 font-headline-sm text-headline-sm text-text-primary">{{ l('Profile', 'Profil') }}</h2>
      <div v-if="profileLoading" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
        {{ l('Loading…', 'Chargement…') }}
      </div>
      <div v-else class="flex flex-col gap-3">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="flex flex-col gap-1">
            <span class="font-label-sm text-label-sm text-text-muted">{{ l('Full name', 'Nom complet') }}</span>
            <input v-model="profile.full_name" type="text" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </label>
          <label class="flex flex-col gap-1">
            <span class="font-label-sm text-label-sm text-text-muted">{{ l('Company', 'Société') }}</span>
            <input v-model="profile.company" type="text" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </label>
          <label class="flex flex-col gap-1">
            <span class="font-label-sm text-label-sm text-text-muted">{{ l('Phone', 'Téléphone') }}</span>
            <input v-model="profile.phone" type="text" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </label>
          <label class="flex flex-col gap-1">
            <span class="font-label-sm text-label-sm text-text-muted">{{ l('Website', 'Site web') }}</span>
            <input v-model="profile.website" type="text" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </label>
          <label class="flex flex-col gap-1">
            <span class="font-label-sm text-label-sm text-text-muted">{{ l('City', 'Ville') }}</span>
            <input v-model="profile.city" type="text" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </label>
          <label class="flex flex-col gap-1">
            <span class="font-label-sm text-label-sm text-text-muted">{{ l('Country', 'Pays') }}</span>
            <input v-model="profile.country" type="text" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </label>
          <label class="flex flex-col gap-1">
            <span class="font-label-sm text-label-sm text-text-muted">{{ l('Timezone', 'Fuseau horaire') }}</span>
            <input v-model="profile.timezone" type="text" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </label>
        </div>
        <label class="flex flex-col gap-1">
          <span class="font-label-sm text-label-sm text-text-muted">Bio</span>
          <textarea v-model="profile.bio" rows="3" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none" />
        </label>

        <div v-if="profileError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ profileError }}</div>
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light"
            @click="saveProfile"
          >
            {{ l('Save profile', 'Enregistrer le profil') }}
          </button>
          <span v-if="profileSaved" class="font-body-sm text-body-sm text-emerald-400">✓ {{ l('Saved', 'Enregistré') }}</span>
        </div>
      </div>
    </section>

    <!-- 4. Mot de passe -->
    <section v-else-if="tab === 'password'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
      <h2 class="mb-4 font-headline-sm text-headline-sm text-text-primary">{{ l('Change password', 'Changer le mot de passe') }}</h2>
      <div class="flex max-w-md flex-col gap-3">
        <label class="flex flex-col gap-1">
          <span class="font-label-sm text-label-sm text-text-muted">{{ l('Current password', 'Mot de passe actuel') }}</span>
          <input v-model="pwd.current" type="password" autocomplete="current-password" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
        </label>
        <label class="flex flex-col gap-1">
          <span class="font-label-sm text-label-sm text-text-muted">{{ l('New password', 'Nouveau mot de passe') }}</span>
          <input v-model="pwd.next" type="password" autocomplete="new-password" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
        </label>
        <label class="flex flex-col gap-1">
          <span class="font-label-sm text-label-sm text-text-muted">{{ l('Confirm new password', 'Confirmer le nouveau mot de passe') }}</span>
          <input v-model="pwd.confirm" type="password" autocomplete="new-password" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
        </label>

        <div v-if="pwdError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ pwdError }}</div>
        <div class="flex items-center gap-3">
          <button
            type="button"
            :disabled="pwdSaving || !pwd.current || !pwd.next"
            class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:cursor-not-allowed disabled:opacity-50"
            @click="savePassword"
          >
            {{ pwdSaving ? '…' : l('Change password', 'Changer le mot de passe') }}
          </button>
          <span v-if="pwdOk" class="font-body-sm text-body-sm text-emerald-400">✓ {{ l('Password changed — other sessions revoked.', 'Mot de passe changé — les autres sessions sont révoquées.') }}</span>
        </div>
      </div>
    </section>

    <!-- 5. Providers Corten -->
    <section v-else-if="tab === 'providers'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
      <h2 class="mb-1 font-headline-sm text-headline-sm text-text-primary">{{ l('Corten Providers', 'Providers Corten') }}</h2>
      <p class="mb-2 max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Link a GitHub or Google identity to sign in to the Admin console without a password.',
            'Liez une identité GitHub ou Google pour vous connecter à la console Admin sans mot de passe.')
        }}
      </p>
      <p class="mb-4 rounded-lg border border-amber-spark/40 bg-amber-spark/10 px-3 py-2 font-body-sm text-[12px] text-text-muted">
        ℹ {{
          l('These are YOUR admin sign-in providers — different from the project OAuth providers (Google, Apple, GitHub) your end-users sign in with, which are configured in the Authentication page.',
            'Ce sont VOS providers de connexion admin — différents des providers OAuth des projets (Google, Apple, GitHub) avec lesquels vos utilisateurs finaux se connectent, configurés dans la page Authentication.')
        }}
        <NuxtLink to="/console/auth" class="text-rust-light hover:underline">{{ l('Go to Authentication →', 'Aller à Authentication →') }}</NuxtLink>
      </p>
      <div class="flex max-w-2xl flex-col gap-2.5">
        <div class="flex items-center justify-between rounded-lg border border-steel-accent bg-code-surface p-3">
          <div class="flex items-center gap-3">
            <span class="text-[18px] text-text-primary">🐙</span>
            <div>
              <div class="font-medium font-body-sm text-body-sm text-text-primary">GitHub</div>
              <div class="font-body-sm text-[11px] text-text-muted">{{ l('OAuth developer account linking', 'Liaison de compte OAuth développeur') }}</div>
            </div>
          </div>
          <span class="rounded bg-charcoal-base px-2 py-0.5 font-label-caps text-[10px] uppercase text-text-muted">
            {{ l('Not linked — V2', 'Non lié — V2') }}
          </span>
        </div>
        <div class="flex items-center justify-between rounded-lg border border-steel-accent bg-code-surface p-3">
          <div class="flex items-center gap-3">
            <span class="text-[18px] text-text-primary">🌐</span>
            <div>
              <div class="font-medium font-body-sm text-body-sm text-text-primary">Google</div>
              <div class="font-body-sm text-[11px] text-text-muted">{{ l('OAuth developer account linking', 'Liaison de compte OAuth développeur') }}</div>
            </div>
          </div>
          <span class="rounded bg-charcoal-base px-2 py-0.5 font-label-caps text-[10px] uppercase text-text-muted">
            {{ l('Not linked — V2', 'Non lié — V2') }}
          </span>
        </div>
      </div>
      <p class="mt-3 font-body-sm text-[11px] text-text-muted">
        {{
          l('Developer OAuth account linking is planned for V2 (ROADMAP §10). The console currently signs in with email + password (+ 2FA).',
            'La liaison OAuth développeur est planifiée en V2 (ROADMAP §10). La console se connecte actuellement avec email + mot de passe (+ 2FA).')
        }}
      </p>
    </section>

    <!-- 6. Sécurité — 2FA -->
    <section v-else-if="tab === 'security'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
      <h2 class="mb-1 font-headline-sm text-headline-sm text-text-primary">{{ l('Security — Two-Factor Authentication', 'Sécurité — Double authentification') }}</h2>
      <p class="mb-4 max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Add a second factor at every admin login — by email code or via an Authenticator app (TOTP).',
            'Ajoutez un second facteur à chaque login admin — par code email ou via une application Authenticator (TOTP).')
        }}
      </p>

      <div v-if="mfaError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ mfaError }}</div>

      <div class="flex max-w-2xl flex-col gap-3">
        <!-- Email 2FA -->
        <div class="flex items-center justify-between rounded-lg border border-steel-accent bg-code-surface p-3.5">
          <div class="flex items-center gap-3">
            <span class="text-[18px] text-amber-spark">📧</span>
            <div>
              <div class="font-medium font-body-sm text-body-sm text-text-primary">{{ l('Two-Factor Authentication by email', 'Double authentification par email') }}</div>
              <div class="font-body-sm text-[11px] text-text-muted">
                {{ l('A 6-digit code is emailed at every login (valid 10 min).', 'Un code à 6 chiffres est envoyé par email à chaque login (valable 10 min).') }}
              </div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span
              class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
              :class="mfa.email_2fa_enabled ? 'bg-emerald-400/15 text-emerald-400' : 'bg-charcoal-base text-text-muted'"
            >
              {{ mfa.email_2fa_enabled ? l('Enabled', 'Activée') : l('Disabled', 'Désactivée') }}
            </span>
            <button
              type="button"
              :disabled="mfaAction === 'email'"
              class="cursor-pointer rounded-lg border px-3 py-1.5 font-label-md text-label-md transition-colors disabled:opacity-50"
              :class="mfa.email_2fa_enabled
                ? 'border-error/60 bg-error-container/40 text-error hover:bg-error-container/70'
                : 'border-emerald-400/50 bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/20'"
              @click="toggleEmailMfa(!mfa.email_2fa_enabled)"
            >
              {{ mfaAction === 'email' ? '…' : (mfa.email_2fa_enabled ? l('Disable', 'Désactiver') : l('Enable', 'Activer')) }}
            </button>
          </div>
        </div>

        <!-- TOTP -->
        <div class="rounded-lg border border-steel-accent bg-code-surface p-3.5">
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span class="text-[18px] text-rust-light">📱</span>
              <div>
                <div class="font-medium font-body-sm text-body-sm text-text-primary">{{ l('Two-Factor Authentication by Authenticator app (TOTP)', 'Double authentification par application Authenticator (TOTP)') }}</div>
                <div class="font-body-sm text-[11px] text-text-muted">
                  {{ l('6-digit code renewed every 30 s (Google Authenticator, Authy, 1Password…).', 'Code à 6 chiffres renouvelé toutes les 30 s (Google Authenticator, Authy, 1Password…).') }}
                </div>
              </div>
            </div>
            <span
              class="shrink-0 rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
              :class="mfa.totp_enabled ? 'bg-emerald-400/15 text-emerald-400' : 'bg-charcoal-base text-text-muted'"
            >
              {{ mfa.totp_enabled ? l('Enabled', 'Activée') : l('Disabled', 'Désactivée') }}
            </span>
          </div>

          <!-- Enrollment -->
          <div v-if="!mfa.totp_enabled && !totpSetup" class="mt-3">
            <button
              type="button"
              :disabled="mfaAction === 'setup'"
              class="cursor-pointer rounded-lg border border-emerald-400/50 bg-emerald-400/10 px-3 py-1.5 font-label-md text-label-md text-emerald-400 transition-colors hover:bg-emerald-400/20 disabled:opacity-50"
              @click="totpSetupStart"
            >
              {{ mfaAction === 'setup' ? '…' : l('Set up Authenticator app', 'Configurer l’application Authenticator') }}
            </button>
          </div>

          <div v-if="totpSetup" class="mt-3 rounded-lg border border-rust-core/60 bg-charcoal-base p-3.5">
            <div class="mb-2 font-label-caps text-label-caps uppercase text-amber-spark">
              {{ l('Step 1 — add the secret to your app', 'Étape 1 — ajoutez le secret dans votre application') }}
            </div>
            <div class="flex flex-col items-center gap-2">
              <!-- QR généré côté backend (SVG) -->
              <div
                class="w-44 rounded border border-steel-accent bg-code-surface [&>svg]:h-full [&>svg]:w-full"
                v-html="totpSetup.qr_svg"
              />
              <span class="font-body-sm text-[11px] text-text-muted">
                {{ l('Scan with your Authenticator app', 'Scannez avec votre application Authenticator') }}
              </span>
            </div>
            <div class="rounded border border-steel-accent bg-code-surface p-2.5">
              <code class="block break-all font-code-inline text-[11px] text-text-primary">{{ totpSetup.otpauth_url }}</code>
            </div>
            <div class="mt-2 flex items-center justify-between gap-2">
              <span class="font-body-sm text-[11px] text-text-muted">{{ l('Secret (manual entry):', 'Secret (saisie manuelle) :') }}</span>
              <code class="font-code-inline text-[12px] text-amber-spark">{{ totpSetup.secret_base32 }}</code>
            </div>
            <div class="mt-3 mb-1.5 font-label-caps text-label-caps uppercase text-text-muted">
              {{ l('Step 2 — enter the 6-digit code', 'Étape 2 — saisissez le code à 6 chiffres') }}
            </div>
            <div class="flex items-center gap-2">
              <input
                v-model="totpCode"
                type="text"
                inputmode="numeric"
                maxlength="6"
                placeholder="000000"
                class="w-32 rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                @keydown.enter="totpVerify"
              >
              <button
                type="button"
                :disabled="mfaAction === 'verify' || totpCode.trim().length !== 6"
                class="cursor-pointer rounded-lg bg-rust-core px-3.5 py-1.5 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
                @click="totpVerify"
              >
                {{ mfaAction === 'verify' ? '…' : l('Verify & enable', 'Vérifier et activer') }}
              </button>
            </div>
          </div>

          <!-- Disable -->
          <div v-if="mfa.totp_enabled" class="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span class="font-body-sm text-[11px] text-text-muted">
              {{ l('Disabling requires a valid TOTP code.', 'La désactivation exige un code TOTP valide.') }}
            </span>
            <div class="flex items-center gap-2">
              <input
                v-model="totpDisableCode"
                type="text"
                inputmode="numeric"
                maxlength="6"
                :placeholder="l('TOTP code', 'Code TOTP')"
                class="w-28 rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
              >
              <button
                type="button"
                :disabled="mfaAction === 'disable' || totpDisableCode.trim().length !== 6"
                class="cursor-pointer rounded-lg border border-error/60 bg-error-container/40 px-3 py-1.5 font-label-md text-label-md text-error transition-colors hover:bg-error-container/70 disabled:opacity-50"
                @click="totpDisable"
              >
                {{ mfaAction === 'disable' ? '…' : l('Disable TOTP', 'Désactiver le TOTP') }}
              </button>
            </div>
          </div>
        </div>

        <span v-if="totpVerifyOk && !recoveryCodes.length" class="font-body-sm text-body-sm text-emerald-400">
          ✓ {{ l('TOTP 2FA enabled — a code will be required at every login.', '2FA TOTP activée — un code sera requis à chaque login.') }}
        </span>

        <!-- Codes de secours : affichés une seule fois -->
        <div v-if="recoveryCodes.length" class="rounded-lg border border-amber-spark/40 bg-surface-container-lowest p-space-md">
          <div class="mb-2 flex items-center justify-between gap-2">
            <p class="font-label-md text-label-md text-amber-spark">
              ⚠ {{ l('Save your recovery codes now — shown only once', 'Sauvegardez vos codes de secours maintenant — affichés une seule fois') }}
            </p>
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-steel-accent px-2 py-1 font-label-sm text-label-sm text-on-surface-variant hover:text-on-surface"
              @click="copyRecoveryCodes"
            >
              {{ l('Copy all', 'Tout copier') }}
            </button>
          </div>
          <div class="grid grid-cols-2 gap-x-4 gap-y-1 font-code-inline text-code-inline text-on-surface sm:grid-cols-5">
            <span v-for="c in recoveryCodes" :key="c">{{ c }}</span>
          </div>
          <p class="mt-2 font-body-sm text-[11px] text-text-muted">
            {{ l('Each code works once, as a login replacement for your Authenticator app.', 'Chaque code fonctionne une fois, en remplacement de votre app Authenticator au login.') }}
          </p>
        </div>

        <!-- Régénération des codes -->
        <div v-if="mfa.totp_enabled" class="flex flex-wrap items-center gap-space-sm">
          <input
            v-model="recoveryRegenCode"
            inputmode="numeric"
            maxlength="6"
            :placeholder="l('Current TOTP code', 'Code TOTP actuel')"
            class="w-28 rounded-lg border border-steel-accent bg-surface-container-lowest px-2 py-1.5 font-code-inline text-code-inline text-on-surface outline-none focus:border-amber-spark"
          />
          <button
            type="button"
            :disabled="mfaAction === 'regen' || recoveryRegenCode.trim().length !== 6"
            class="cursor-pointer rounded-lg border border-steel-accent bg-surface-container-low px-3 py-1.5 font-label-md text-label-md text-on-surface-variant transition-colors hover:text-on-surface disabled:opacity-50"
            @click="recoveryRegenerate"
          >
            {{ mfaAction === 'regen' ? '…' : l('Regenerate recovery codes', 'Régénérer les codes de secours') }}
          </button>
          <span v-if="mfa.recovery_codes_remaining !== undefined" class="font-body-sm text-body-sm text-text-muted">
            {{ mfa.recovery_codes_remaining }} {{ l('remaining', 'restant(s)') }}
          </span>
        </div>

        <p class="font-body-sm text-[11px] text-text-muted">
          {{
            l('Self-review note: the challenge applies to all admin console logins of this account.',
              'Note : le challenge s’applique à toutes les connexions console admin de ce compte.')
          }}
        </p>
      </div>
    </section>
  </div>
</template>
