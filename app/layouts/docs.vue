<script setup lang="ts">
const route = useRoute()
const mobileOpen = ref(false)

const siteLinks = [
  { label: 'Product', to: '/#features' },
  { label: 'Docs', to: '/docs' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Self-hosted', to: '/self-hosted' },
  { label: 'Comparison', to: '/comparison' },
  { label: 'Migration Tool', to: '/migration' },
]

const docSections = [
  { label: 'Getting Started', to: '/docs' },
  { label: 'Authentication', to: '/docs/auth' },
  { label: 'Real-Time Database', to: '/docs/data' },
  { label: 'Presence & Messaging', to: '/docs/messaging' },
  { label: 'Push (Cloud)', to: '/docs/push' },
  { label: 'Storage & S3', to: '/docs/storage' },
  { label: 'Edge Functions (Cloud)', to: '/docs/functions' },
  { label: 'Cron Jobs', to: '/docs/cron' },
  { label: 'Self-Hosting & Editions', to: '/docs/editions' },
  { label: 'Migration Guide', to: '/docs/migration' },
]

function isDocActive(to: string) {
  return to === '/docs' ? route.path === '/docs' : route.path.startsWith(to)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') mobileOpen.value = false
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  },
)
</script>

<template>
  <div class="min-h-screen bg-surface font-body-md text-body-md text-on-surface">
    <!-- Docs header (fixed, own variant) -->
    <header class="fixed left-0 right-0 top-0 z-50 h-16 bg-surface/85 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div class="flex h-16 w-full items-center justify-between gap-space-md px-space-lg">
        <div class="flex items-center gap-space-lg">
          <NuxtLink to="/" class="flex items-center gap-space-sm">
            <div class="flex h-8 w-8 items-center justify-center rounded bg-primary-container">
              <CortenLogo class="h-6 w-6" />
            </div>
            <div class="flex items-center gap-space-xs">
              <span class="font-headline-sm text-headline-sm uppercase tracking-wider text-text-primary">CORTEN</span>
              <span class="font-label-caps text-label-caps rounded bg-surface-container-high px-space-xs py-0.5 text-amber-spark">v1-RS</span>
            </div>
          </NuxtLink>
          <nav class="hidden items-center gap-space-xs lg:flex">
            <a href="/#features" class="font-label-md text-label-md rounded px-space-sm py-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface">Product</a>
            <NuxtLink to="/docs" class="font-label-md text-label-md rounded bg-surface-container-high px-space-sm py-1.5 text-on-surface">Docs</NuxtLink>
            <NuxtLink to="/pricing" class="font-label-md text-label-md rounded px-space-sm py-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface">Pricing</NuxtLink>
            <NuxtLink to="/self-hosted" class="font-label-md text-label-md rounded px-space-sm py-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface">Self-hosted</NuxtLink>
            <NuxtLink to="/comparison" class="font-label-md text-label-md rounded px-space-sm py-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface">Comparison</NuxtLink>
            <NuxtLink to="/migration" class="font-label-md text-label-md rounded px-space-sm py-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface">Migration Tool</NuxtLink>
          </nav>
        </div>
        <div class="hidden max-w-md flex-1 md:block">
          <button class="font-body-sm text-body-sm flex w-full items-center justify-between rounded bg-surface-container-low px-space-sm py-1.5 text-on-surface-variant shadow-[0_1px_8px_rgba(0,0,0,0.04)] hover:bg-surface-container hover:text-on-surface">
            <div class="flex items-center gap-space-xs">
              <span class="font-code-inline text-[18px]">⌕</span>
              <span>Search documentation...</span>
            </div>
            <kbd class="font-code-inline text-code-inline rounded bg-surface-container-high px-space-xs py-0.5 text-text-muted">⌘K</kbd>
          </button>
        </div>
        <div class="flex items-center gap-space-sm sm:gap-space-md">
          <a
            href="https://github.com/yannick20/corten-backend"
            target="_blank"
            rel="noopener noreferrer"
            class="font-label-caps text-label-caps hidden items-center gap-space-xs rounded bg-surface-container-low px-space-sm py-1.5 text-on-surface transition-colors hover:bg-surface-container-high sm:flex"
          >
            <span class="text-amber-spark">★</span>
            <span>GitHub</span>
          </a>
          <NuxtLink to="/pricing" class="font-label-md text-label-md hidden rounded bg-primary-container px-space-md py-1.5 text-on-primary-container transition-colors hover:bg-rust-light hover:text-on-primary sm:inline-flex">
            Console / Start free
          </NuxtLink>

          <!-- Menu hamburger Docs (mobile & tablette) -->
          <button
            type="button"
            class="flex h-10 w-10 cursor-pointer items-center justify-center rounded border border-steel-accent bg-surface-container-low text-text-primary transition-colors hover:bg-surface-container-high lg:hidden"
            :aria-expanded="mobileOpen"
            aria-label="Toggle documentation menu"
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

      <!-- Menu déroulant Docs mobile -->
      <Transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="-translate-y-2 opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-100 ease-in"
        leave-from-class="translate-y-0 opacity-100"
        leave-to-class="-translate-y-2 opacity-0"
      >
        <div
          v-if="mobileOpen"
          class="max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-steel-accent bg-surface-container-lowest/95 px-space-lg pb-space-lg pt-space-md shadow-[0_12px_24px_rgba(0,0,0,0.5)] backdrop-blur-xl lg:hidden"
        >
          <div class="mb-space-xs font-label-caps text-label-caps uppercase text-text-muted">Documentation</div>
          <nav class="mb-space-md flex flex-col gap-space-xs">
            <NuxtLink
              v-for="s in docSections"
              :key="s.to"
              :to="s.to"
              class="flex items-center justify-between rounded px-space-sm py-2 font-label-md text-label-md transition-colors"
              :class="isDocActive(s.to)
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'"
              @click="mobileOpen = false"
            >
              <span>{{ s.label }}</span>
              <span v-if="isDocActive(s.to)" class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
            </NuxtLink>
          </nav>

          <div class="mb-space-xs border-t border-surface-container-high pt-space-md font-label-caps text-label-caps uppercase text-text-muted">Site</div>
          <nav class="flex flex-wrap gap-space-xs">
            <NuxtLink
              v-for="l in siteLinks"
              :key="l.to"
              :to="l.to"
              class="rounded bg-surface-container-low px-space-sm py-1.5 font-label-md text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
              @click="mobileOpen = false"
            >{{ l.label }}</NuxtLink>
          </nav>
        </div>
      </Transition>
    </header>

    <main class="pt-16">
      <slot />
    </main>
  </div>
</template>
