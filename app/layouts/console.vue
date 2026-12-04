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

// KYC submission modal state (Particulier / Entreprise)
const kycAccountType = ref<'individual' | 'company'>('individual')
const kycDocType = ref<'id_card' | 'passport' | 'driver_license'>('id_card')
// Particulier
const kycFullName = ref('')
const kycPhone = ref('')
const kycEmail = ref('')
const kycIdNumber = ref('')
const kycDocFrontFile = ref<File | null>(null)
const kycDocBackFile = ref<File | null>(null)
const kycSelfieFile = ref<File | null>(null)
// Entreprise
const kycCompanyName = ref('')
const kycRccmNumber = ref('')
const kycNuiNumber = ref('')
const kycScienScietNumber = ref('')
const kycResponsibleName = ref('')
const kycResponsiblePhone = ref('')
const kycCompanyEmail = ref('')
const kycRccmDocFile = ref<File | null>(null)
const kycNuiDocFile = ref<File | null>(null)
const kycScienDocFile = ref<File | null>(null)
// Adresse commune
const kycAddress = ref('')
const kycCity = ref('')
const kycPostal = ref('')
const kycCountry = ref('CG')
const kycSubmitting = ref(false)
const kycError = ref<string | null>(null)
const kycUploadProgress = ref('')

const { apiBase: consoleApiBase, activeApiKey: consoleActiveApiKey } = useConsole()

function onKycFilePick(e: Event, target: { value: File | null }) {
  const input = e.target as HTMLInputElement
  target.value = input.files?.[0] ?? null
}

// Closures par champ — dans le template les refs sont dépliés, il faut
// donc passer la Ref via une closure et non directement en argument.
const pickDocFront = (e: Event) => onKycFilePick(e, kycDocFrontFile)
const pickDocBack = (e: Event) => onKycFilePick(e, kycDocBackFile)
const pickSelfie = (e: Event) => onKycFilePick(e, kycSelfieFile)
const pickRccmDoc = (e: Event) => onKycFilePick(e, kycRccmDocFile)
const pickNuiDoc = (e: Event) => onKycFilePick(e, kycNuiDocFile)
const pickScienDoc = (e: Event) => onKycFilePick(e, kycScienDocFile)

/** Upload un document via le STORAGE du projet actif → retourne le file_id. */
async function uploadKycDocument(file: File, label: string): Promise<string> {
  const apiKey = consoleActiveApiKey.value
  if (!apiKey) {
    throw new Error(
      l(
        'A project api_key is required to upload KYC documents — create and select a project first.',
        'Une api_key de projet est requise pour envoyer les documents KYC — créez et sélectionnez d’abord un projet.',
      ),
    )
  }
  const form = new FormData()
  form.append('file', file, file.name || label)
  const res = await fetch(`${consoleApiBase.value}/v1/storage/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  })
  if (!res.ok) {
    throw new Error(`Upload failed for ${label} (HTTP ${res.status})`)
  }
  const body = await res.json()
  const data = body?.data ?? body
  if (!data?.file_id) {
    throw new Error(`Upload response missing file_id for ${label}`)
  }
  return data.file_id as string
}

async function handleSubmitKyc() {
  kycError.value = null
  const isCompany = kycAccountType.value === 'company'

  // Validations communes
  if (!kycFullName.value.trim() && (!isCompany || !kycResponsibleName.value.trim())) {
    kycError.value = isCompany
      ? l('Responsible full name is required.', 'Le nom et prénom du responsable sont requis.')
      : l('Full name is required.', 'Le nom et prénom complets sont requis.')
    return
  }
  if (!kycEmail.value.trim() && (!isCompany || !kycCompanyEmail.value.trim())) {
    kycError.value = isCompany
      ? l('Company email is required.', 'L’e-mail de l’entreprise est requis.')
      : l('Email address is required.', 'L’adresse e-mail est requise.')
    return
  }
  if (!kycDocFrontFile.value || !kycDocBackFile.value) {
    kycError.value = l(
      'Please upload both sides of your ID document.',
      'Veuillez envoyer le recto et le verso de votre pièce d’identité.',
    )
    return
  }
  if (!isCompany && !kycSelfieFile.value) {
    kycError.value = l(
      'A selfie holding your ID document is required.',
      'Une photo selfie tenant votre pièce d’identité est requise.',
    )
    return
  }
  if (isCompany) {
    if (!kycCompanyName.value.trim()) {
      kycError.value = l('Company name is required.', 'La raison sociale est requise.')
      return
    }
    if (!kycRccmDocFile.value || !kycNuiDocFile.value || !kycScienDocFile.value) {
      kycError.value = l(
        'Please upload RCCM, NUI and SCIEN/SCIET documents.',
        'Veuillez envoyer les documents RCCM, NUI et SCIEN/SCIET.',
      )
      return
    }
  }

  kycSubmitting.value = true
  try {
    // Upload des documents via le STORAGE (api_key du projet sélectionné)
    const upload = async (file: File | null, label: string) =>
      file ? await uploadKycDocument(file, label) : undefined

    kycUploadProgress.value = l('Uploading ID documents…', 'Envoi des pièces d’identité…')
    const documentFrontId = await upload(kycDocFrontFile.value, 'ID front')
    const documentBackId = await upload(kycDocBackFile.value, 'ID back')
    kycUploadProgress.value = l('Uploading selfie…', 'Envoi du selfie…')
    const selfieFileId = await upload(kycSelfieFile.value, 'Selfie')

    let companyRccmDocId: string | undefined
    let companyNuiDocId: string | undefined
    let companyScienScietDocId: string | undefined
    if (isCompany) {
      kycUploadProgress.value = l('Uploading company documents…', 'Envoi des documents entreprise…')
      companyRccmDocId = await upload(kycRccmDocFile.value, 'RCCM')
      companyNuiDocId = await upload(kycNuiDocFile.value, 'NUI')
      companyScienScietDocId = await upload(kycScienDocFile.value, 'SCIEN/SCIET')
    }

    kycUploadProgress.value = l('Submitting dossier…', 'Soumission du dossier…')
    await submitKyc({
      account_type: kycAccountType.value,
      document_type: kycDocType.value,
      document_front_id: documentFrontId,
      document_back_id: documentBackId,
      // Particulier
      full_name: kycFullName.value.trim() || kycResponsibleName.value.trim() || undefined,
      phone: (kycPhone.value.trim() || kycResponsiblePhone.value.trim()) || undefined,
      id_number: kycIdNumber.value.trim() || undefined,
      selfie_file_id: selfieFileId,
      // Entreprise
      company_name: isCompany ? kycCompanyName.value.trim() : undefined,
      company_reg_number: isCompany && kycRccmNumber.value.trim() ? kycRccmNumber.value.trim() : undefined,
      company_nui_number: isCompany && kycNuiNumber.value.trim() ? kycNuiNumber.value.trim() : undefined,
      company_scien_sciet_number: isCompany && kycScienScietNumber.value.trim() ? kycScienScietNumber.value.trim() : undefined,
      company_email: isCompany && kycCompanyEmail.value.trim() ? kycCompanyEmail.value.trim() : undefined,
      responsible_name: isCompany && kycResponsibleName.value.trim() ? kycResponsibleName.value.trim() : undefined,
      responsible_phone: isCompany && kycResponsiblePhone.value.trim() ? kycResponsiblePhone.value.trim() : undefined,
      company_rccm_doc_id: companyRccmDocId,
      company_nui_doc_id: companyNuiDocId,
      company_scien_sciet_doc_id: companyScienScietDocId,
      // Adresse
      address_line1: kycAddress.value.trim(),
      city: kycCity.value.trim(),
      postal_code: kycPostal.value.trim() || undefined,
      country: kycCountry.value.trim(),
    })

    // Reset
    kycFullName.value = ''
    kycPhone.value = ''
    kycEmail.value = ''
    kycIdNumber.value = ''
    kycDocFrontFile.value = null
    kycDocBackFile.value = null
    kycSelfieFile.value = null
    kycCompanyName.value = ''
    kycRccmNumber.value = ''
    kycNuiNumber.value = ''
    kycScienScietNumber.value = ''
    kycResponsibleName.value = ''
    kycResponsiblePhone.value = ''
    kycCompanyEmail.value = ''
    kycRccmDocFile.value = null
    kycNuiDocFile.value = null
    kycScienDocFile.value = null
    kycUploadProgress.value = ''
    kycModalOpen.value = false
  } catch (e: any) {
    kycError.value = e?.message || l('Failed to submit KYC.', 'Échec de l’envoi du dossier KYC.')
  } finally {
    kycSubmitting.value = false
    kycUploadProgress.value = ''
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

            <!-- ============ PARTIE PARTICULIER ============ -->
            <template v-if="kycAccountType === 'individual'">
              <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
                {{ l('Individual — Identity Details', 'Particulier — Détails d’identité') }}
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Full Name *', 'Nom et Prénom complets *') }}</label>
                  <input v-model="kycFullName" type="text" required :placeholder="l('Alex Moreau', 'Alex Moreau')" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Phone *', 'Téléphone *') }}</label>
                  <input v-model="kycPhone" type="tel" required placeholder="+237 6XX XX XX XX" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                </div>
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Email Address *', 'Adresse email *') }}</label>
                <input v-model="kycEmail" type="email" required placeholder="alex@acme.dev" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('ID Document Type *', 'Type de pièce d’identité *') }}</label>
                  <select v-model="kycDocType" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                    <option value="id_card">{{ l('National ID Card', 'Carte nationale d’identité (CNI)') }}</option>
                    <option value="passport">{{ l('Passport', 'Passeport') }}</option>
                    <option value="driver_license">{{ l('Driver License', 'Permis de conduire') }}</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('ID Number *', 'Numéro de la pièce *') }}</label>
                  <input v-model="kycIdNumber" type="text" required :placeholder="l('ID document number', 'Numéro de la pièce')" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                </div>
              </div>
              <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
                {{ l('ID Documents & Selfie (encrypted upload)', 'Documents de la pièce & selfie (envoi chiffré)') }}
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('ID Front *', 'Document de la pièce (Recto) *') }}</label>
                  <input type="file" accept="image/*,.pdf" required class="w-full cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-2 py-1.5 font-body-sm text-[12px] text-text-muted file:mr-2 file:cursor-pointer file:rounded file:border-0 file:bg-rust-core file:px-2 file:py-1 file:font-label-caps file:text-[10px] file:text-on-primary-container" @change="pickDocFront($event)">
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('ID Back *', 'Document de la pièce (Verso) *') }}</label>
                  <input type="file" accept="image/*,.pdf" required class="w-full cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-2 py-1.5 font-body-sm text-[12px] text-text-muted file:mr-2 file:cursor-pointer file:rounded file:border-0 file:bg-rust-core file:px-2 file:py-1 file:font-label-caps file:text-[10px] file:text-on-primary-container" @change="pickDocBack($event)">
                </div>
                <div class="flex flex-col gap-1 sm:col-span-2">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Selfie holding your ID *', 'Photo selfie tenant votre pièce d’identité *') }}</label>
                  <input type="file" accept="image/*" required class="w-full cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-2 py-1.5 font-body-sm text-[12px] text-text-muted file:mr-2 file:cursor-pointer file:rounded file:border-0 file:bg-amber-spark file:px-2 file:py-1 file:font-label-caps file:text-[10px] file:text-charcoal-base" @change="pickSelfie($event)">
                </div>
              </div>
            </template>

            <!-- ============ PARTIE ENTREPRISE ============ -->
            <template v-else>
              <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
                {{ l('Company — Registration Details', 'Entreprise — Détails d’enregistrement') }}
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Company Name *', 'Raison sociale *') }}</label>
                  <input v-model="kycCompanyName" type="text" required placeholder="Acme SARL" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('RCCM Number *', 'Numéro RCCM *') }}</label>
                  <input v-model="kycRccmNumber" type="text" required placeholder="RC/DLA/2026/..." class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('NUI Number *', 'Numéro NUI *') }}</label>
                  <input v-model="kycNuiNumber" type="text" required :placeholder="l('NUI number', 'Numéro NUI')" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('SCIEN/SCIET Number *', 'Numéro SCIEN/SCIET *') }}</label>
                  <input v-model="kycScienScietNumber" type="text" required :placeholder="l('SCIEN/SCIET number', 'Numéro SCIEN/SCIET')" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                </div>
              </div>

              <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
                {{ l('Legal Representative', 'Représentant légal') }}
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Responsible Full Name *', 'Nom et Prénom du responsable *') }}</label>
                  <input v-model="kycFullName" type="text" required :placeholder="l('Alex Moreau', 'Alex Moreau')" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Responsible Phone *', 'Téléphone du responsable *') }}</label>
                  <input v-model="kycResponsiblePhone" type="tel" required placeholder="+237 6XX XX XX XX" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                </div>
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Company Email *', 'Adresse email de l’entreprise *') }}</label>
                <input v-model="kycCompanyEmail" type="email" required placeholder="contact@acme.com" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
              </div>

              <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
                {{ l('Company Documents (encrypted upload)', 'Documents entreprise (envoi chiffré)') }}
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('RCCM Document *', 'Document RCCM *') }}</label>
                  <input type="file" accept="image/*,.pdf" required class="w-full cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-2 py-1.5 font-body-sm text-[12px] text-text-muted file:mr-2 file:cursor-pointer file:rounded file:border-0 file:bg-rust-core file:px-2 file:py-1 file:font-label-caps file:text-[10px] file:text-on-primary-container" @change="pickRccmDoc($event)">
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('NUI Document *', 'Document NUI *') }}</label>
                  <input type="file" accept="image/*,.pdf" required class="w-full cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-2 py-1.5 font-body-sm text-[12px] text-text-muted file:mr-2 file:cursor-pointer file:rounded file:border-0 file:bg-rust-core file:px-2 file:py-1 file:font-label-caps file:text-[10px] file:text-on-primary-container" @change="pickNuiDoc($event)">
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('SCIEN/SCIET Document *', 'Document SCIEN/SCIET *') }}</label>
                  <input type="file" accept="image/*,.pdf" required class="w-full cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-2 py-1.5 font-body-sm text-[12px] text-text-muted file:mr-2 file:cursor-pointer file:rounded file:border-0 file:bg-rust-core file:px-2 file:py-1 file:font-label-caps file:text-[10px] file:text-on-primary-container" @change="pickScienDoc($event)">
                </div>
              </div>
            </template>

            <!-- ============ ADRESSE COMMUNE ============ -->
            <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
              {{ l('Address', 'Adresse') }}
            </div>
            <div class="flex flex-col gap-1">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Street Address *', 'Adresse *') }}</label>
              <input v-model="kycAddress" type="text" required :placeholder="l('14 Main Street', '14 Rue Principale')" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            </div>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('City *', 'Ville *') }}</label>
                <input v-model="kycCity" type="text" required placeholder="Douala" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Postal Code', 'Code postal') }}</label>
                <input v-model="kycPostal" type="text" placeholder="00237" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Country (ISO) *', 'Pays (ISO) *') }}</label>
                <input v-model="kycCountry" type="text" required maxlength="2" placeholder="CG" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm uppercase text-text-primary focus:border-rust-core focus:outline-none">
              </div>
            </div>

            <div v-if="kycUploadProgress" class="flex items-center gap-2 rounded bg-surface-container-low px-3 py-2 font-body-sm text-body-sm text-amber-spark">
              <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
              {{ kycUploadProgress }}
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
