<script setup lang="ts">
const route = useRoute()
const { l } = useI18n()
const {
  isAuthenticated,
  developerEmail,
  initials,
  projects,
  activeProject,
  usageRequestsPercent,
  health,
  kyc,
  kycLoaded,
  kycStatus,
  isKycVerified,
  kycModalOpen,
  selectProject,
  fetchProjects,
  fetchKyc,
  submitKyc,
  logout,
} = useConsole()

// KYC submission modal state
const kycAccountType = ref<'individual' | 'company'>('individual')
const kycDocType = ref<'id_card' | 'passport' | 'driver_license'>('id_card')
const kycCompanyName = ref('')
const kycCompanyReg = ref('')
const kycAddress = ref('')
const kycCity = ref('')
const kycPostal = ref('')
const kycCountry = ref('CM')
const kycSubmitting = ref(false)
const kycError = ref<string | null>(null)

async function handleSubmitKyc() {
  kycError.value = null
  if (kycAccountType.value === 'company' && !kycCompanyName.value.trim()) {
    kycError.value = l('Company name is required.', 'La raison sociale est requise.')
    return
  }
  kycSubmitting.value = true
  try {
    await submitKyc({
      account_type: kycAccountType.value,
      document_type: kycDocType.value,
      company_name: kycAccountType.value === 'company' ? kycCompanyName.value.trim() : undefined,
      company_reg_number: kycAccountType.value === 'company' && kycCompanyReg.value.trim() ? kycCompanyReg.value.trim() : undefined,
      address_line1: kycAddress.value.trim(),
      city: kycCity.value.trim(),
      postal_code: kycPostal.value.trim() || undefined,
      country: kycCountry.value.trim(),
    })
    kycModalOpen.value = false
  } catch (e: any) {
    kycError.value = e?.message || l('Failed to submit KYC.', 'Échec de l’envoi du dossier KYC.')
  } finally {
    kycSubmitting.value = false
  }
}

const switcherOpen = ref(false)
const mobileSidebarOpen = ref(false)
const userMenuOpen = ref(false)
const searchQuery = ref('')

const navItems = computed(() => [
  { to: '/console', icon: '◫', label: l('Dashboard', 'Tableau de bord'), exact: true },
  { to: '/console/auth', icon: '🔒', label: l('Authentication', 'Authentification') },
  { to: '/console/database', icon: '▦', label: l('Database', 'Base de données') },
  { to: '/console/realtime', icon: '⚡', label: l('Realtime', 'Temps réel') },
  { to: '/console/functions', icon: 'ƒ', label: 'Edge Functions' },
  { to: '/console/cron', icon: '⏱', label: l('Cron Jobs', 'Tâches Cron') },
  { to: '/console/push', icon: '🔔', label: l('Push Notifications', 'Notifications Push') },
  { to: '/console/storage', icon: '▤', label: l('Storage', 'Stockage') },
  { to: '/console/rules', icon: '🛡', label: l('Security Rules', 'Règles de sécurité') },
  { to: '/console/usage', icon: '◔', label: l('Usage & Quotas', 'Usage & Quotas') },
  { to: '/console/settings', icon: '⚙', label: l('Settings', 'Paramètres') },
])

function isActive(item: { to: string; exact?: boolean }) {
  return item.exact ? route.path === item.to : route.path.startsWith(item.to)
}

const currentSectionLabel = computed(() => {
  const match = navItems.value.find((item) => isActive(item))
  return match ? match.label : l('Dashboard', 'Tableau de bord')
})

const displayProjectName = computed(() =>
  activeProject.value?.name ?? l('No project', 'Aucun projet'),
)

const breadcrumbRoot = computed(() =>
  activeProject.value?.name ?? 'Console',
)

function chooseProject(id: string) {
  selectProject(id)
  switcherOpen.value = false
}

async function handleLogout() {
  userMenuOpen.value = false
  await logout()
  await navigateTo('/login')
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    switcherOpen.value = false
    mobileSidebarOpen.value = false
    userMenuOpen.value = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  if (isAuthenticated.value) {
    fetchProjects()
    fetchKyc()
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})

watch(
  () => route.fullPath,
  () => {
    mobileSidebarOpen.value = false
    switcherOpen.value = false
    userMenuOpen.value = false
  },
)
</script>

<template>
  <div class="min-h-screen bg-background text-text-primary antialiased selection:bg-rust-core selection:text-on-primary-container">
    <!-- Mobile Sidebar Backdrop -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="mobileSidebarOpen"
        class="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
        @click="mobileSidebarOpen = false"
      />
    </Transition>

    <!-- Persistent Left Sidebar (240px on desktop, slide-over drawer on mobile) -->
    <aside
      class="fixed left-0 top-0 z-50 flex h-screen w-60 flex-col justify-between border-r border-steel-accent bg-charcoal-base px-3 py-4 transition-transform duration-200 lg:z-40 lg:translate-x-0"
      :class="mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex flex-col gap-4 overflow-y-auto pr-0.5">
        <!-- Brand Header -->
        <div class="flex items-center justify-between px-2 pt-0.5">
          <NuxtLink to="/console" class="flex items-center gap-2.5">
            <div class="flex h-7 w-7 items-center justify-center rounded-lg border border-rust-core bg-rust-core/15 text-rust-light">
              <CortenLogo class="h-5 w-5" />
            </div>
            <div class="flex items-baseline gap-1.5">
              <span class="font-headline-sm text-headline-sm font-bold tracking-tight text-text-primary">corten</span>
              <span class="font-label-caps text-label-caps text-text-muted">CONSOLE</span>
            </div>
          </NuxtLink>
          <button
            type="button"
            class="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-text-muted hover:bg-charcoal-surface hover:text-text-primary lg:hidden"
            aria-label="Close sidebar"
            @click="mobileSidebarOpen = false"
          >
            ✕
          </button>
        </div>

        <!-- Project Switcher Dropdown -->
        <div class="relative">
          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-between rounded-lg border border-steel-accent bg-code-surface px-2.5 py-2 text-left transition-colors duration-150 hover:border-rust-core"
            @click="switcherOpen = !switcherOpen"
          >
            <div class="flex min-w-0 items-center gap-2">
              <span
                class="h-2 w-2 shrink-0 rounded-full"
                :class="activeProject ? 'bg-amber-spark' : 'bg-steel-accent'"
              />
              <span
                class="truncate font-code-inline text-label-md"
                :class="activeProject ? 'text-text-primary' : 'text-text-muted'"
              >{{ displayProjectName }}</span>
            </div>
            <div class="flex shrink-0 items-center gap-1.5">
              <span
                v-if="activeProject"
                class="rounded border border-steel-accent bg-charcoal-surface px-1.5 py-0.5 font-label-caps text-[10px] text-text-muted"
              >Free</span>
              <span class="font-code-inline text-[12px] text-text-muted">⇅</span>
            </div>
          </button>

          <!-- Dropdown Menu -->
          <div
            v-if="switcherOpen"
            class="absolute left-0 right-0 z-50 mt-1.5 rounded-lg border border-steel-accent bg-charcoal-surface py-1 shadow-xl"
          >
            <template v-if="projects.length">
              <button
                v-for="proj in projects"
                :key="proj.id"
                type="button"
                class="flex w-full cursor-pointer items-center justify-between px-2.5 py-1.5 text-left transition-colors hover:bg-charcoal-base"
                @click="chooseProject(proj.id)"
              >
                <span
                  class="truncate font-code-inline text-body-sm"
                  :class="activeProject?.id === proj.id ? 'text-text-primary font-medium' : 'text-text-muted'"
                >{{ proj.name }}</span>
                <span
                  v-if="activeProject?.id === proj.id"
                  class="font-label-caps text-[10px] text-amber-spark"
                >{{ l('Active', 'Actif') }}</span>
              </button>
            </template>
            <div v-else class="px-2.5 py-2 font-body-sm text-body-sm text-text-muted">
              {{ isAuthenticated
                ? l('No projects yet — create one on the dashboard.', 'Aucun projet — créez-en un sur le tableau de bord.')
                : l('Sign in to load your projects.', 'Connectez-vous pour charger vos projets.') }}
            </div>
          </div>
        </div>

        <!-- Navigation Items -->
        <nav aria-label="Console Sidebar Navigation" class="flex flex-col gap-0.5">
          <NuxtLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-2.5 px-2.5 py-1.5 font-label-md text-label-md transition-colors duration-150"
            :class="isActive(item)
              ? 'rounded-r-lg border-l-2 border-rust-core bg-charcoal-surface/60 font-semibold text-rust-light'
              : 'rounded-lg text-text-muted hover:bg-charcoal-surface hover:text-text-primary'"
          >
            <span class="w-4 text-center font-code-inline text-[15px]">{{ item.icon }}</span>
            <span>{{ item.label }}</span>
          </NuxtLink>
        </nav>
      </div>

      <!-- Bottom Free Plan Quota Card (connected to real project usage) -->
      <div class="flex flex-col gap-2.5 rounded-xl border border-steel-accent bg-surface-container-low p-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1.5">
            <span class="font-code-inline text-[14px] text-amber-spark">▦</span>
            <span class="font-label-md text-label-md text-text-primary">{{ l('Free Plan', 'Plan Gratuit') }}</span>
          </div>
          <span class="font-code-inline text-body-sm font-semibold text-amber-spark">{{ usageRequestsPercent }}%</span>
        </div>
        <div class="h-1.5 w-full overflow-hidden rounded-full border border-steel-accent/50 bg-code-surface">
          <div class="h-full rounded-full bg-rust-core transition-all duration-300" :style="{ width: `${usageRequestsPercent}%` }" />
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">{{ l('Resets at midnight UTC', 'Réinitialisé à minuit UTC') }}</p>
        <NuxtLink
          to="/pricing"
          class="w-full rounded-lg bg-rust-core px-3 py-1.5 text-center font-label-md text-label-md font-semibold text-on-primary-container transition-colors duration-150 hover:bg-rust-light"
        >
          {{ l('Upgrade', 'Passer en Pro') }}
        </NuxtLink>
      </div>
    </aside>

    <!-- Main Shell Wrapper -->
    <div class="flex min-h-screen flex-col lg:pl-60">
      <!-- Top Navigation Bar -->
      <header class="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-steel-accent bg-charcoal-base px-4 lg:px-6">
        <!-- Left: Hamburger (mobile) + Breadcrumbs & Search -->
        <div class="flex items-center gap-4 lg:gap-6">
          <button
            type="button"
            class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-steel-accent bg-code-surface text-text-primary hover:border-rust-core lg:hidden"
            aria-label="Open console menu"
            @click="mobileSidebarOpen = true"
          >
            ☰
          </button>

          <div class="flex items-center gap-2 font-body-sm text-body-sm">
            <span class="max-w-[140px] truncate font-code-inline text-text-muted sm:max-w-none">{{ breadcrumbRoot }}</span>
            <span class="text-steel-accent">/</span>
            <span class="font-medium text-text-primary">{{ currentSectionLabel }}</span>
          </div>

          <div class="relative hidden items-center md:flex">
            <span class="pointer-events-none absolute left-2.5 font-code-inline text-[14px] text-text-muted">⌕</span>
            <input
              v-model="searchQuery"
              type="text"
              :placeholder="l('Search docs, tables, APIs...', 'Rechercher docs, tables, APIs...')"
              class="w-64 rounded-lg border border-steel-accent bg-code-surface py-1.5 pl-8 pr-12 font-body-sm text-body-sm text-text-primary placeholder-text-muted transition-colors focus:border-rust-core focus:ring-1 focus:ring-rust-core focus:outline-none xl:w-72"
            >
            <kbd class="absolute right-2 rounded border border-steel-accent bg-charcoal-surface px-1.5 py-0.5 font-code-inline text-[10px] text-text-muted">⌘K</kbd>
          </div>
        </div>

        <!-- Right: Links, Status, Lang, Notifications, User Profile -->
        <div class="flex items-center gap-3 lg:gap-5">
          <nav class="hidden items-center gap-5 xl:flex">
            <NuxtLink to="/docs" class="font-label-md text-label-md text-text-muted transition-colors duration-150 hover:text-text-primary">{{ l('Documentation', 'Documentation') }}</NuxtLink>
            <NuxtLink to="/changelog" class="font-label-md text-label-md text-text-muted transition-colors duration-150 hover:text-text-primary">Changelog</NuxtLink>
            <NuxtLink to="/contact" class="font-label-md text-label-md text-text-muted transition-colors duration-150 hover:text-text-primary">Support</NuxtLink>
          </nav>

          <NuxtLink
            to="/status"
            class="hidden items-center gap-2 rounded-full border border-steel-accent bg-code-surface px-2.5 py-1 transition-colors hover:border-rust-core sm:flex"
          >
            <span
              class="h-1.5 w-1.5 rounded-full"
              :class="health.ok ? 'console-pulse-amber bg-amber-spark' : 'bg-error'"
            />
            <span class="font-label-caps text-[10px] text-text-primary">
              {{ health.ok
                ? `SERVER OK${health.latencyMs ? ` • ${health.latencyMs}ms` : ''}`
                : l('SERVER OFFLINE', 'SERVEUR HORS LIGNE') }}
            </span>
          </NuxtLink>

          <LangSwitcher class="hidden sm:inline-flex" />

          <!-- User Profile / Login -->
          <div class="relative border-l border-steel-accent pl-3">
            <button
              v-if="isAuthenticated"
              type="button"
              class="flex cursor-pointer items-center gap-2.5 rounded-lg p-1 text-left transition-colors hover:bg-charcoal-surface"
              @click="userMenuOpen = !userMenuOpen"
            >
              <div class="flex h-7 w-7 items-center justify-center rounded-lg border border-rust-core/60 bg-rust-deep/40 font-code-inline text-body-sm font-semibold text-rust-light">
                {{ initials }}
              </div>
              <div class="hidden flex-col lg:flex">
                <span class="max-w-[140px] truncate font-body-sm text-body-sm font-medium leading-tight text-text-primary">{{ developerEmail }}</span>
                <span class="font-label-caps text-[10px] leading-tight text-text-muted">{{ l('Developer', 'Développeur') }}</span>
              </div>
            </button>
            <NuxtLink
              v-else
              to="/login"
              class="inline-flex items-center rounded-lg bg-rust-core px-3 py-1.5 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light"
            >
              {{ l('Sign in', 'Connexion') }}
            </NuxtLink>

            <!-- Profile Menu Dropdown -->
            <div
              v-if="userMenuOpen && isAuthenticated"
              class="absolute right-0 z-50 mt-2 w-48 rounded-lg border border-steel-accent bg-charcoal-surface py-1 shadow-xl"
            >
              <NuxtLink
                to="/console/settings"
                class="block px-3 py-2 font-body-sm text-body-sm text-text-primary transition-colors hover:bg-charcoal-base"
              >
                {{ l('Account Settings', 'Paramètres du compte') }}
              </NuxtLink>
              <NuxtLink
                to="/"
                class="block px-3 py-2 font-body-sm text-body-sm text-text-muted transition-colors hover:bg-charcoal-base hover:text-text-primary"
              >
                {{ l('Back to Website', 'Retour au site') }}
              </NuxtLink>
              <div class="my-1 border-t border-steel-accent/60" />
              <button
                type="button"
                class="block w-full cursor-pointer px-3 py-2 text-left font-body-sm text-body-sm text-error transition-colors hover:bg-charcoal-base"
                @click="handleLogout"
              >
                {{ l('Sign out', 'Se déconnecter') }}
              </button>
            </div>
          </div>
        </div>
      </header>

      <!-- Main Content Canvas -->
      <main class="console-grid-bg flex-1 p-4 sm:p-6 lg:p-8">
        <div class="mx-auto flex max-w-[1440px] flex-col gap-6">
          <!-- KYC Verification Notification Banner -->
          <div
            v-if="isAuthenticated && kycLoaded && !isKycVerified"
            class="flex flex-col items-start justify-between gap-4 rounded-xl border p-4 shadow-md sm:flex-row sm:items-center"
            :class="kycStatus === 'rejected'
              ? 'border-error/60 bg-error-container/30'
              : 'border-amber-spark/50 bg-amber-spark/10'"
            role="alert"
          >
            <div class="flex items-start gap-3">
              <span
                class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-code-inline text-[16px]"
                :class="kycStatus === 'rejected'
                  ? 'bg-error/15 text-error'
                  : 'bg-amber-spark/20 text-amber-spark'"
              >
                {{ kycStatus === 'rejected' ? '✕' : kycStatus === 'pending' || kycStatus === 'in_review' ? '⏳' : '⚠' }}
              </span>
              <div class="flex flex-col gap-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-label-md text-label-md font-semibold text-text-primary">
                    <template v-if="kycStatus === 'rejected'">
                      {{ l('Identity verification (KYC) rejected', 'Vérification d’identité (KYC) refusée') }}
                    </template>
                    <template v-else-if="kycStatus === 'pending' || kycStatus === 'in_review'">
                      {{ l('Identity verification (KYC) under review', 'Vérification d’identité (KYC) en cours d’examen') }}
                    </template>
                    <template v-else>
                      {{ l('Identity verification (KYC) required', 'Vérification d’identité (KYC) requise') }}
                    </template>
                  </span>
                  <span
                    class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                    :class="kycStatus === 'rejected'
                      ? 'bg-error/20 text-error'
                      : 'bg-charcoal-surface text-amber-spark'"
                  >
                    {{ kycStatus === 'not_submitted' ? l('Unverified', 'Non vérifié') : kycStatus }}
                  </span>
                </div>
                <p class="font-body-sm text-body-sm text-on-surface-variant">
                  <template v-if="kycStatus === 'rejected' && kyc?.rejection_reason">
                    {{ l('Reason:', 'Motif :') }} <strong class="text-text-primary">{{ kyc.rejection_reason }}</strong> —
                  </template>
                  <template v-if="kycStatus === 'pending' || kycStatus === 'in_review'">
                    {{ l('Your submission is being reviewed by our team. Functional actions (project creation, key rotation, deletions) remain locked until verified.', 'Votre dossier est en cours de validation par notre équipe. Les actions fonctionnelles (création de projet, rotation de clé, suppression) restent verrouillées jusqu’à validation.') }}
                  </template>
                  <template v-else>
                    {{ l('Complete your KYC verification to unlock project creation, API key rotation, deployments, and management actions.', 'Complétez votre vérification KYC pour débloquer la création de projet, la rotation de clés API, les déploiements et les actions de gestion.') }}
                  </template>
                </p>
              </div>
            </div>

            <button
              type="button"
              class="shrink-0 cursor-pointer rounded-lg px-4 py-2 font-label-md text-label-md font-semibold transition-colors"
              :class="kycStatus === 'rejected'
                ? 'bg-error text-on-error hover:brightness-110'
                : 'bg-rust-core text-on-primary-container hover:bg-rust-light'"
              @click="kycModalOpen = true"
            >
              {{ kycStatus === 'pending' || kycStatus === 'in_review'
                ? l('Update KYC Dossier', 'Modifier mon dossier')
                : l('Verify Identity (KYC) →', 'Vérifier mon identité (KYC) →') }}
            </button>
          </div>

          <slot />
        </div>
      </main>
    </div>

    <!-- KYC Submission Modal -->
    <Teleport to="body">
      <div
        v-if="kycModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        @click.self="kycModalOpen = false"
      >
        <div class="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-6 shadow-2xl">
          <div class="mb-4 flex items-center justify-between">
            <div>
              <span class="font-label-caps text-[10px] uppercase text-amber-spark">KYC · POST /console/kyc</span>
              <h3 class="font-headline-sm text-headline-sm text-text-primary">
                {{ l('Identity Verification', 'Vérification d’identité') }}
              </h3>
            </div>
            <button type="button" class="cursor-pointer text-text-muted hover:text-text-primary" @click="kycModalOpen = false">✕</button>
          </div>

          <div v-if="kycError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
            {{ kycError }}
          </div>

          <form class="flex flex-col gap-4" @submit.prevent="handleSubmitKyc">
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="cursor-pointer rounded-lg border px-3 py-2 font-label-md text-label-md transition-colors"
                :class="kycAccountType === 'individual'
                  ? 'border-rust-core bg-rust-core/20 font-semibold text-text-primary'
                  : 'border-steel-accent bg-code-surface text-text-muted hover:text-text-primary'"
                @click="kycAccountType = 'individual'"
              >{{ l('Individual', 'Particulier') }}</button>
              <button
                type="button"
                class="cursor-pointer rounded-lg border px-3 py-2 font-label-md text-label-md transition-colors"
                :class="kycAccountType === 'company'
                  ? 'border-rust-core bg-rust-core/20 font-semibold text-text-primary'
                  : 'border-steel-accent bg-code-surface text-text-muted hover:text-text-primary'"
                @click="kycAccountType = 'company'"
              >{{ l('Company', 'Entreprise') }}</button>
            </div>

            <div v-if="kycAccountType === 'company'" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Company Name *', 'Raison sociale *') }}</label>
                <input
                  v-model="kycCompanyName"
                  type="text"
                  required
                  placeholder="Acme SARL"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Registration Number', 'N° RCCM / SIRET') }}</label>
                <input
                  v-model="kycCompanyReg"
                  type="text"
                  placeholder="RC/DLA/2026/..."
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
            </div>

            <div class="flex flex-col gap-1">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('ID Document Type', 'Type de pièce d’identité') }}</label>
              <select
                v-model="kycDocType"
                class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
              >
                <option value="id_card">{{ l('National ID Card', 'Carte nationale d’identité (CNI)') }}</option>
                <option value="passport">{{ l('Passport', 'Passeport') }}</option>
                <option value="driver_license">{{ l('Driver License', 'Permis de conduire') }}</option>
              </select>
            </div>

            <div class="flex flex-col gap-1">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Street Address *', 'Adresse *') }}</label>
              <input
                v-model="kycAddress"
                type="text"
                required
                :placeholder="l('14 Main Street', '14 Rue Principale')"
                class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
              >
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('City *', 'Ville *') }}</label>
                <input
                  v-model="kycCity"
                  type="text"
                  required
                  placeholder="Douala"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Postal Code', 'Code postal') }}</label>
                <input
                  v-model="kycPostal"
                  type="text"
                  placeholder="00237"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Country (ISO) *', 'Pays (ISO) *') }}</label>
                <input
                  v-model="kycCountry"
                  type="text"
                  required
                  maxlength="2"
                  placeholder="CM"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm uppercase text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <button
                type="button"
                class="cursor-pointer rounded-lg border border-steel-accent px-4 py-2 font-label-md text-label-md text-text-muted hover:text-text-primary"
                @click="kycModalOpen = false"
              >
                {{ l('Cancel', 'Annuler') }}
              </button>
              <button
                type="submit"
                :disabled="kycSubmitting"
                class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light disabled:opacity-50"
              >
                {{ kycSubmitting ? l('Submitting…', 'Envoi en cours…') : l('Submit KYC Dossier', 'Soumettre le dossier KYC') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.console-grid-bg {
  background-image: radial-gradient(rgba(74, 74, 82, 0.22) 1px, transparent 1px);
  background-size: 24px 24px;
}

@keyframes console-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.console-pulse-amber {
  animation: console-pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
</style>
