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
  logout,
} = useConsole()

watch(() => isAuthenticated.value, (v) => {
  if (v) refreshAvatar()
}, { immediate: true })

const adminCheckDone = ref(false)
const isAdmin = ref(false)
const mobileSidebarOpen = ref(false)
const userMenuOpen = ref(false)

const navItems = computed(() => [
  { to: '/console/admin', icon: '◧', label: l('Dashboard', 'Tableau de bord'), exact: true },
  { to: '/console/admin/kyc', icon: '🪪', label: l('KYC Review', 'Revue KYC'), exact: true },
  { to: '/console/admin/developers', icon: '👥', label: l('Developers', 'Développeurs'), exact: true },
  { to: '/console/admin/projects', icon: '▦', label: l('Projects', 'Projets'), exact: true },
  { to: '/console/admin/subscriptions', icon: '💳', label: l('Subscriptions', 'Abonnements'), exact: true },
])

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
        <!-- Brand Header -->
        <div class="flex items-center justify-between px-2 pt-0.5">
          <NuxtLink to="/console/admin/kyc" class="flex items-center gap-2.5">
            <div class="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-spark/60 bg-amber-spark/15 text-amber-spark">
              ⚿
            </div>
            <div class="flex items-baseline gap-1.5">
              <span class="font-headline-sm text-headline-sm font-bold tracking-tight text-text-primary">corten</span>
              <span class="font-label-caps text-label-caps text-amber-spark">ADMIN</span>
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

        <!-- Admin badge -->
        <div class="rounded-lg border border-amber-spark/40 bg-amber-spark/10 px-2.5 py-2">
          <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Restricted area', 'Zone restreinte') }}</div>
          <p class="mt-0.5 font-body-sm text-[11px] text-text-muted">
            {{ l('Team members only (developers.is_admin).', 'Équipe Corten uniquement (developers.is_admin).') }}
          </p>
        </div>

        <!-- Navigation Items -->
        <nav aria-label="Admin Sidebar Navigation" class="flex flex-col gap-0.5">
          <NuxtLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-2.5 px-2.5 py-1.5 font-label-md text-label-md transition-colors duration-150"
            :class="isActive(item)
              ? 'rounded-r-lg border-l-2 border-amber-spark bg-charcoal-surface/60 font-semibold text-amber-spark'
              : 'rounded-lg text-text-muted hover:bg-charcoal-surface hover:text-text-primary'"
          >
            <span class="w-4 text-center font-code-inline text-[15px]">{{ item.icon }}</span>
            <span>{{ item.label }}</span>
          </NuxtLink>
        </nav>

        <!-- Lien retour console -->
        <NuxtLink
          to="/console"
          class="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 font-label-md text-label-md text-text-muted transition-colors duration-150 hover:bg-charcoal-surface hover:text-text-primary"
        >
          <span class="w-4 text-center font-code-inline text-[15px]">←</span>
          <span>{{ l('Developer Console', 'Console développeur') }}</span>
        </NuxtLink>
      </div>

      <!-- Footer : environnement -->
      <div class="flex flex-col gap-2">
        <NuxtLink
          to="/status"
          class="flex items-center justify-between rounded-lg border border-steel-accent bg-code-surface px-2.5 py-2"
        >
          <span class="font-label-caps text-label-caps text-text-muted">ENVIRONMENT</span>
          <span class="flex items-center gap-1.5">
            <span
              class="h-1.5 w-1.5 rounded-full"
              :class="health.ok ? 'bg-emerald-400' : 'bg-error'"
            />
            <span class="font-code-inline text-[11px] text-text-primary">{{ health.ok ? 'UP' : 'DOWN' }}</span>
          </span>
        </NuxtLink>
      </div>
    </aside>

    <!-- Main Shell Wrapper -->
    <div class="flex min-h-screen flex-col lg:pl-60">
      <!-- Top Navigation Bar -->
      <header class="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-steel-accent bg-charcoal-base px-4 lg:px-6">
        <div class="flex items-center gap-4 lg:gap-6">
          <button
            type="button"
            class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-steel-accent bg-code-surface text-text-primary hover:border-amber-spark lg:hidden"
            aria-label="Open admin menu"
            @click="mobileSidebarOpen = true"
          >
            ☰
          </button>
          <div class="flex items-center gap-2 font-body-sm text-body-sm">
            <span class="font-code-inline text-text-muted">Admin</span>
            <span class="text-steel-accent">/</span>
            <span class="font-medium text-text-primary">{{ currentSectionLabel }}</span>
          </div>
        </div>

        <div class="flex items-center gap-3 lg:gap-5">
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
              <NuxtLink
                to="/console"
                class="block px-3 py-2 font-body-sm text-body-sm text-text-primary transition-colors hover:bg-charcoal-base"
              >
                {{ l('Developer Console', 'Console développeur') }}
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
