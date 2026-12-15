<script setup lang="ts">
// Layout ADMIN console — équipe Corten uniquement (developers.is_admin).
// Distinct de la console développeur : accent ambre, pas de sélecteur de
// projet, pas de quota. Garde : 403 du backend → panneau « accès refusé ».
const route = useRoute()
const { l } = useI18n()
const {
  apiBase,
  authedFetch,
  isAuthenticated,
  developerEmail,
  initials,
  avatarUrl,
  refreshAvatar,
  health,
  checkHealth,
  logout,
} = useConsole()

watch(() => isAuthenticated.value, (v) => {
  if (v) refreshAvatar()
}, { immediate: true })

const adminCheckDone = ref(false)
const isAdmin = ref(false)
const mobileSidebarOpen = ref(false)
const userMenuOpen = ref(false)

// Nav catégorisée (style control-plane) — mêmes 9 menus réels.
const navGroups = computed(() => [
  {
    title: l('OVERVIEW', 'OVERVIEW'),
    items: [
      { to: '/console/admin', icon: '◧', label: l('Dashboard', 'Tableau de bord'), exact: true },
      { to: '/console/admin/statistics', icon: '📈', label: l('Statistics', 'Statistiques'), exact: true },
      { to: '/console/admin/metrics', icon: '📊', label: l('Usage Metrics', 'Métriques d’usage'), exact: true },
    ],
  },
  {
    title: l('TENANTS & BILLING', 'TENANTS & BILLING'),
    items: [
      { to: '/console/admin/developers', icon: '👥', label: l('Developers', 'Développeurs'), exact: true },
      { to: '/console/admin/projects', icon: '▦', label: l('Projects', 'Projets'), exact: true },
      { to: '/console/admin/subscriptions', icon: '💳', label: l('Subscriptions', 'Abonnements'), exact: true },
      { to: '/console/admin/plans', icon: '📐', label: l('Plans', 'Plans'), exact: true },
    ],
  },
  {
    title: l('SECURITY & OPS', 'SECURITY & OPS'),
    items: [
      { to: '/console/admin/kyc', icon: '🪪', label: l('KYC Review', 'Revue KYC'), exact: true },
      { to: '/console/admin/inquiries', icon: '📬', label: l('Contact Inquiries', 'Demandes de contact'), exact: true },
      { to: '/console/admin/audit', icon: '🛡', label: l('Audit Log', 'Journal d’audit'), exact: true },
      { to: '/console/admin/settings', icon: '⚙', label: l('Settings', 'Paramètres'), exact: true },
      { to: '/console/admin/backups', icon: '💾', label: l('Backups', 'Sauvegardes'), exact: true },
    ],
  },
])

const navItems = computed(() => navGroups.value.flatMap((g) => g.items))

function isActive(item: { to: string; exact?: boolean }) {
  return item.exact ? route.path === item.to : route.path.startsWith(item.to)
}

const currentSectionLabel = computed(() =>
  navItems.value.find((item) => isActive(item))?.label ?? l('Admin', 'Admin'),
)

async function handleLogout() {
  userMenuOpen.value = false
  await logout()
  await navigateTo('/login')
}

// Sondage admin : le seul endpoint admin existe-t-il pour ce compte ?
// 200 → admin ; 403 → compte développeur standard (promotion manuelle en DB).
async function probeAdmin() {
  if (!isAuthenticated.value) {
    adminCheckDone.value = true
    return
  }
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/kyc?status=pending`)
    isAdmin.value = res.ok
  } catch {
    isAdmin.value = false
  } finally {
    adminCheckDone.value = true
  }
}

onMounted(() => {
  probeAdmin()
  checkHealth()
})
watch(() => isAuthenticated.value, () => probeAdmin())

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    mobileSidebarOpen.value = false
    userMenuOpen.value = false
  }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))

watch(
  () => route.fullPath,
  () => {
    mobileSidebarOpen.value = false
    userMenuOpen.value = false
  },
)
</script>

<template>
  <div class="min-h-screen bg-background text-text-primary antialiased selection:bg-amber-spark/30 selection:text-text-primary">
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

    <!-- Persistent Left Sidebar — accent ADMIN ambre -->
    <aside
      class="fixed left-0 top-0 z-50 flex h-screen w-60 flex-col justify-between border-r border-steel-accent bg-charcoal-base px-3 py-4 transition-transform duration-200 lg:z-40 lg:translate-x-0"
      :class="mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex flex-col gap-4 overflow-y-auto pr-0.5">
        <!-- Brand Header (mockup : hexagone + SUPER-ADMIN • PROD) -->
        <div class="mb-1 flex items-center gap-3 border-b border-steel-accent px-2 pb-4 pt-0.5">
          <NuxtLink to="/console/admin" class="flex min-w-0 flex-1 items-center gap-3">
            <div class="flex h-9 w-9 shrink-0 items-center justify-center">
              <svg class="h-9 w-9" fill="none" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
                <polygon fill="#16161A" points="18,2 32,10 32,26 18,34 4,26 4,10" stroke="#C0512F" stroke-width="2" />
                <text fill="#E8734A" font-family="Inter, sans-serif" font-size="15" font-weight="800" text-anchor="middle" x="18" y="23">C</text>
              </svg>
            </div>
            <div class="min-w-0">
              <div class="truncate font-bold font-headline-sm text-headline-sm leading-tight text-text-primary">Corten Admin</div>
              <div class="mt-0.5 inline-flex items-center gap-1.5 rounded border border-steel-accent bg-code-surface px-1.5 py-0.5">
                <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">
                  {{ l('ADMIN • PROD', 'ADMIN • PROD') }}
                </span>
              </div>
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

        <!-- Navigation catégorisée (accent rust, style control-plane) -->
        <nav aria-label="Admin Sidebar Navigation" class="flex flex-col gap-5">
          <div v-for="group in navGroups" :key="group.title">
            <div class="mb-1.5 px-2.5 font-label-caps text-label-caps text-text-muted">{{ group.title }}</div>
            <ul class="flex flex-col gap-0.5">
              <li v-for="item in group.items" :key="item.to">
                <NuxtLink
                  :to="item.to"
                  class="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 font-label-md text-label-md transition-colors duration-150"
                  :class="isActive(item)
                    ? 'border-l-2 border-rust-core bg-charcoal-surface font-semibold text-rust-light'
                    : 'text-text-muted hover:bg-charcoal-surface hover:text-text-primary'"
                >
                  <span class="w-4 text-center font-code-inline text-[15px]">{{ item.icon }}</span>
                  <span>{{ item.label }}</span>
                </NuxtLink>
              </li>
            </ul>
          </div>
        </nav>
      </div>

      <!-- Footer : état plateforme + rappel zone restreinte -->
      <div class="mt-4 flex flex-col gap-2.5 border-t border-steel-accent pt-4">
        <NuxtLink
          to="/status"
          class="flex items-center gap-2 rounded-lg border border-steel-accent bg-code-surface px-2.5 py-2"
        >
          <span
            class="h-2 w-2 shrink-0 rounded-full"
            :class="health.ok ? 'animate-pulse bg-emerald-400' : 'bg-error'"
          />
          <span class="font-body-sm text-body-sm leading-tight text-text-primary">
            {{ health.ok ? l('Server operational', 'Serveur opérationnel') : l('Server offline', 'Serveur hors ligne') }}
          </span>
        </NuxtLink>
        <div class="rounded-lg border border-amber-spark/40 bg-amber-spark/10 px-2.5 py-2">
          <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Restricted area', 'Zone restreinte') }}</div>
          <p class="mt-0.5 font-body-sm text-[11px] text-text-muted">
            {{ l('Team members only (developers.is_admin).', 'Équipe Corten uniquement (developers.is_admin).') }}
          </p>
        </div>
      </div>
    </aside>

    <!-- Main Shell Wrapper -->
    <div class="flex min-h-screen flex-col lg:pl-60">
      <!-- Top Navigation Bar -->
      <header class="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-steel-accent bg-charcoal-base px-4 lg:px-6">
        <div class="flex items-center gap-4 lg:gap-6">
          <button
            type="button"
            class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-steel-accent bg-code-surface text-text-primary hover:border-rust-core lg:hidden"
            aria-label="Open admin menu"
            @click="mobileSidebarOpen = true"
          >
            ☰
          </button>
          <div class="flex items-center gap-2 whitespace-nowrap font-label-md text-label-md">
            <span class="text-text-muted">Corten Admin</span>
            <span class="text-steel-accent">/</span>
            <span class="font-semibold text-text-primary">{{ currentSectionLabel }}</span>
          </div>
          <div class="relative hidden items-center md:flex">
            <span class="pointer-events-none absolute left-2.5 font-code-inline text-[14px] text-text-muted">⌕</span>
            <input
              type="text"
              :placeholder="l('Search developer, project, ticket…', 'Rechercher développeur, projet, ticket…')"
              class="w-64 rounded-lg border border-steel-accent bg-code-surface py-1.5 pl-8 pr-12 font-body-sm text-body-sm text-text-primary placeholder-text-muted transition-colors focus:border-rust-core focus:ring-1 focus:ring-rust-core focus:outline-none xl:w-72"
            >
            <kbd class="absolute right-2 rounded border border-steel-accent bg-charcoal-surface px-1.5 py-0.5 font-code-inline text-[10px] text-text-muted">⌘K</kbd>
          </div>
        </div>

        <div class="flex items-center gap-3 lg:gap-5">
          <NuxtLink
            to="/status"
            class="hidden font-label-md text-label-md text-text-muted transition-colors hover:text-text-primary lg:inline"
          >Status</NuxtLink>
          <div class="hidden items-center gap-2 rounded-lg border border-steel-accent bg-charcoal-surface px-2.5 py-1 sm:flex">
            <span class="h-2 w-2 rounded-full bg-rust-core" />
            <span class="font-label-caps text-label-caps text-text-primary">ADMIN</span>
          </div>
          <LangSwitcher class="hidden sm:inline-flex" />
          <div class="relative border-l border-steel-accent pl-3">
            <button
              v-if="isAuthenticated"
              type="button"
              class="flex cursor-pointer items-center gap-2.5 rounded-lg p-1 text-left transition-colors hover:bg-charcoal-surface"
              @click="userMenuOpen = !userMenuOpen"
            >
              <div class="flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg border border-amber-spark/60 bg-amber-spark/15 font-code-inline text-body-sm font-semibold text-amber-spark">
                <img
                  v-if="avatarUrl"
                  :src="avatarUrl"
                  :alt="l('Profile photo', 'Photo de profil')"
                  class="h-full w-full object-cover"
                >
                <template v-else>{{ initials }}</template>
              </div>
              <div class="hidden flex-col lg:flex">
                <span class="max-w-[140px] truncate font-body-sm text-body-sm font-medium leading-tight text-text-primary">{{ developerEmail }}</span>
                <span class="font-label-caps text-[10px] leading-tight text-amber-spark">Admin</span>
              </div>
            </button>
            <NuxtLink
              v-else
              to="/login"
              class="inline-flex items-center rounded-lg bg-rust-core px-3 py-1.5 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light"
            >
              {{ l('Sign in', 'Connexion') }}
            </NuxtLink>

            <div
              v-if="userMenuOpen && isAuthenticated"
              class="absolute right-0 z-50 mt-2 w-48 rounded-lg border border-steel-accent bg-charcoal-surface py-1 shadow-xl"
            >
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
      <main class="admin-grid-bg flex-1 p-4 sm:p-6 lg:p-8">
        <div class="mx-auto flex max-w-[1440px] flex-col gap-6">
          <!-- Non connecté -->
          <section
            v-if="!isAuthenticated && adminCheckDone"
            class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
          >
            <p class="font-body-md text-body-md text-text-primary">
              {{ l('Sign in with an admin account to access this area.', 'Connectez-vous avec un compte admin pour accéder à cette zone.') }}
            </p>
            <NuxtLink
              to="/login"
              class="shrink-0 rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light"
            >
              {{ l('Sign in', 'Connexion') }}
            </NuxtLink>
          </section>

          <!-- Connecté mais non admin -->
          <section
            v-else-if="adminCheckDone && !isAdmin"
            class="flex flex-col items-center gap-3 rounded-xl border border-error/60 bg-error-container/30 p-space-xl text-center"
          >
            <span class="font-code-inline text-[28px] text-error">⚿</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Access denied', 'Accès refusé') }}</h2>
            <p class="max-w-md font-body-md text-body-md text-text-muted">
              {{
                l('Your account does not have the admin flag. Promotion is manual (SQL) by design — there is no self-service endpoint.',
                  'Votre compte n’a pas le drapeau admin. La promotion est manuelle (SQL), par conception — il n’existe aucun endpoint d’auto-promotion.')
              }}
            </p>
            <code class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-[12px] text-text-muted">UPDATE developers SET is_admin = true WHERE email = '…';</code>
          </section>

          <template v-else-if="adminCheckDone && isAdmin">
            <slot />
          </template>

          <!-- Sondage en cours -->
          <div v-else class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg text-center font-body-sm text-body-sm text-text-muted">
            {{ l('Checking admin access…', 'Vérification de l’accès admin…') }}
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.admin-grid-bg {
  background-image: radial-gradient(rgba(242, 166, 90, 0.16) 1px, transparent 1px);
  background-size: 24px 24px;
}
</style>
