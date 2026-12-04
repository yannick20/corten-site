<script setup lang="ts">
const route = useRoute()
const { t } = useI18n()
const { isAuthenticated, initials, avatarUrl, refreshAvatar } = useConsole()

watch(() => isAuthenticated.value, (v) => {
  if (v) refreshAvatar()
}, { immediate: true })

const navLinks = [
  { key: 'nav.product' as const, to: '/#features', match: () => route.path === '/' },
  { key: 'nav.docs' as const, to: '/docs', match: () => route.path.startsWith('/docs') },
  { key: 'nav.pricing' as const, to: '/pricing', match: () => route.path.startsWith('/pricing') },
  { key: 'nav.comparison' as const, to: '/comparison', match: () => route.path.startsWith('/comparison') },
  { key: 'nav.selfHosted' as const, to: '/self-hosted', match: () => route.path.startsWith('/self-hosted') },
  { key: 'nav.migration' as const, to: '/migration', match: () => route.path.startsWith('/migration') },
]

const isActive = (link: typeof navLinks[number]) => link.match()

const mobileOpen = ref(false)

function closeMobile() {
  mobileOpen.value = false
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') mobileOpen.value = false
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))

// Ferme le menu mobile à chaque changement de route.
watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  },
)
</script>

<template>
  <header class="fixed top-0 left-0 z-50 w-full border-b border-steel-accent bg-charcoal-base/90 shadow-[0_1px_8px_rgba(0,0,0,0.4)] backdrop-blur-xl">
    <div class="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-space-md px-margin">
      <div class="flex items-center gap-space-lg">
        <NuxtLink to="/" class="flex items-center gap-space-sm">
          <CortenLogo class="h-8 w-8" />
          <span class="font-headline-sm text-headline-sm font-bold lowercase tracking-tight text-text-primary">corten</span>
          <span class="hidden items-center rounded border border-steel-accent bg-charcoal-surface px-space-xs py-0.5 font-label-caps text-label-caps uppercase text-amber-spark sm:inline-flex">{{ t('nav.tagline') }}</span>
        </NuxtLink>

        <nav class="hidden items-center gap-space-xs lg:flex">
          <NuxtLink
            v-for="link in navLinks"
            :key="link.key"
            :to="link.to"
            class="rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
            :class="isActive(link)
              ? 'bg-charcoal-surface text-text-primary'
              : 'text-text-muted hover:bg-charcoal-surface/60 hover:text-text-primary'"
          >{{ t(link.key) }}</NuxtLink>
          <a
            href="https://github.com/yannick20/corten-backend" target="_blank" rel="noopener noreferrer"
            class="flex items-center gap-space-xs rounded px-space-sm py-1.5 font-label-md text-label-md text-text-muted transition-colors hover:bg-charcoal-surface/60 hover:text-text-primary"
          >
            <span>GitHub</span>
          </a>
        </nav>
      </div>

      <div class="flex items-center gap-space-sm sm:gap-space-md">
        <LangSwitcher class="hidden sm:inline-flex" />
        <NuxtLink
          v-if="isAuthenticated"
          to="/console"
          class="hidden items-center justify-center gap-space-xs rounded bg-rust-core px-space-md py-2 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_4px_16px_-2px_rgba(192,81,47,0.3)] transition-all hover:bg-rust-light hover:shadow-[0_0_0_1px_#F2A65A,0_6px_20px_-2px_rgba(242,166,90,0.4)] sm:inline-flex"
        >
          <span class="flex h-5 w-5 items-center justify-center overflow-hidden rounded bg-black/20 font-code-inline text-[11px] font-bold">
            <img v-if="avatarUrl" :src="avatarUrl" alt="" class="h-full w-full object-cover">
            <template v-else>{{ initials }}</template>
          </span>
          <span>{{ t('nav.myWorkspace') }}</span>
        </NuxtLink>
        <template v-else>
          <NuxtLink to="/login" class="hidden font-label-md text-label-md text-text-muted transition-colors hover:text-text-primary sm:inline-block">{{ t('nav.signIn') }}</NuxtLink>
          <NuxtLink
            to="/pricing"
            class="hidden items-center justify-center rounded bg-rust-core px-space-md py-2 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_4px_16px_-2px_rgba(192,81,47,0.3)] transition-all hover:bg-rust-light hover:shadow-[0_0_0_1px_#F2A65A,0_6px_20px_-2px_rgba(242,166,90,0.4)] sm:inline-flex"
          >{{ t('nav.startFree') }}</NuxtLink>
        </template>

        <!-- Menu hamburger (mobile & tablette) -->
        <button
          type="button"
          class="flex h-10 w-10 cursor-pointer items-center justify-center rounded border border-steel-accent bg-charcoal-surface text-text-primary transition-colors hover:bg-surface-bright lg:hidden"
          :aria-expanded="mobileOpen"
          :aria-label="t('nav.toggleMenu')"
          @click="mobileOpen = !mobileOpen"
        >
          <span class="relative block h-4 w-5">
            <span
              class="absolute left-0 block h-0.5 w-full rounded bg-current transition-all duration-200"
              :class="mobileOpen ? 'top-1.5 rotate-45' : 'top-0'"
            />
            <span
              class="absolute left-0 top-1.5 block h-0.5 w-full rounded bg-current transition-opacity duration-200"
              :class="mobileOpen ? 'opacity-0' : 'opacity-100'"
            />
            <span
              class="absolute left-0 block h-0.5 w-full rounded bg-current transition-all duration-200"
              :class="mobileOpen ? 'top-1.5 -rotate-45' : 'top-3'"
            />
          </span>
        </button>
      </div>
    </div>

    <!-- Menu déroulant mobile -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="-translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="-translate-y-2 opacity-0"
    >
      <nav
        v-if="mobileOpen"
        class="border-b border-steel-accent bg-charcoal-base/95 px-margin pb-space-md pt-space-sm shadow-[0_12px_24px_rgba(0,0,0,0.5)] backdrop-blur-xl lg:hidden"
      >
        <div class="flex flex-col gap-space-xs">
          <NuxtLink
            v-for="link in navLinks"
            :key="link.key"
            :to="link.to"
            class="block rounded px-space-md py-2.5 font-label-md text-label-md transition-colors"
            :class="isActive(link)
              ? 'bg-charcoal-surface text-text-primary'
              : 'text-text-muted hover:bg-charcoal-surface/60 hover:text-text-primary'"
            @click="closeMobile"
          >{{ t(link.key) }}</NuxtLink>

          <a
            href="https://github.com/yannick20/corten-backend" target="_blank" rel="noopener noreferrer"
            class="flex items-center justify-between rounded px-space-md py-2.5 font-label-md text-label-md text-text-muted transition-colors hover:bg-charcoal-surface/60 hover:text-text-primary"
            @click="closeMobile"
          >
            <span>GitHub</span>
            <span class="rounded border border-steel-accent bg-code-surface px-1.5 py-0.5 font-code-inline text-[11px] text-on-surface-variant">corten-backend</span>
          </a>
        </div>

        <div class="mt-space-sm flex items-center gap-space-md border-t border-steel-accent/40 pt-space-md">
          <LangSwitcher />
          <NuxtLink
            v-if="isAuthenticated"
            to="/console"
            class="flex flex-1 items-center justify-center gap-space-xs rounded bg-rust-core px-space-md py-2 text-center font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F] transition-all hover:bg-rust-light"
            @click="closeMobile"
          >
            <span class="flex h-5 w-5 items-center justify-center overflow-hidden rounded bg-black/20 font-code-inline text-[11px] font-bold">
            <img v-if="avatarUrl" :src="avatarUrl" alt="" class="h-full w-full object-cover">
            <template v-else>{{ initials }}</template>
          </span>
            <span>{{ t('nav.myWorkspace') }}</span>
          </NuxtLink>
          <template v-else>
            <NuxtLink
              to="/login"
              class="flex-1 rounded border border-steel-accent px-space-md py-2 text-center font-label-md text-label-md text-text-primary transition-colors hover:bg-charcoal-surface"
              @click="closeMobile"
            >{{ t('nav.signIn') }}</NuxtLink>
            <NuxtLink
              to="/pricing"
              class="flex-1 rounded bg-rust-core px-space-md py-2 text-center font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F] transition-all hover:bg-rust-light"
              @click="closeMobile"
            >{{ t('nav.startFree') }}</NuxtLink>
          </template>
        </div>
      </nav>
    </Transition>
  </header>
</template>
