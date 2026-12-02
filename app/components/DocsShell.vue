<script setup lang="ts">
// Shell partagé de la section Docs : sidebar modules + hero old-style + contenu.
const props = defineProps<{
  title: string
  crumb: string
  eyebrow?: string
  desc?: string
  badge?: string
}>()

const sections = [
  { label: 'Getting Started', to: '/docs' },
  { label: 'Auth', to: '/docs/auth' },
  { label: 'Data (JSONB + Rules)', to: '/docs/data' },
  { label: 'Realtime (WebSocket)', to: '/docs/realtime' },
  { label: 'Messaging & Présence', to: '/docs/messaging' },
  { label: 'Push (Cloud)', to: '/docs/push' },
  { label: 'Storage (S3 chiffré)', to: '/docs/storage' },
  { label: 'Console Développeur', to: '/docs/console' },
  { label: 'Éditions & Self-Hosting', to: '/docs/editions' },
]

const route = useRoute()
function isActive(to: string) {
  return to === '/docs' ? route.path === '/docs' : route.path.startsWith(to)
}
</script>

<template>
  <div class="flex w-full">
    <!-- Sidebar modules -->
    <aside class="fixed bottom-0 left-0 top-16 z-30 w-72 overflow-y-auto bg-surface-container-lowest p-space-md shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div class="mb-space-sm flex items-center justify-between px-space-sm py-space-xs">
        <span class="font-label-caps text-label-caps uppercase text-text-muted">Documentation Corten</span>
        <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
      </div>
      <nav class="flex flex-col gap-space-xs">
        <NuxtLink
          v-for="s in sections"
          :key="s.to"
          :to="s.to"
          class="flex items-center justify-between rounded px-space-sm py-2 font-label-md text-label-md transition-colors"
          :class="isActive(s.to)
            ? 'bg-primary-container text-on-primary-container'
            : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'"
        >
          <span>{{ s.label }}</span>
          <span v-if="isActive(s.to)" class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
        </NuxtLink>
      </nav>
      <div class="mt-space-lg rounded bg-surface-container-low p-space-sm">
        <div class="mb-space-xs flex items-center gap-space-xs">
          <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps uppercase text-on-surface-variant">Backend Rust</span>
        </div>
        <a
          href="https://github.com/yannick20/corten-backend"
          target="_blank"
          rel="noopener noreferrer"
          class="font-code-inline text-code-inline text-text-muted transition-colors hover:text-amber-spark"
        >yannick20/corten-backend</a>
      </div>
    </aside>

    <!-- Content -->
    <main class="min-w-0 flex-1 pl-72">
      <div class="flex w-full">
        <div class="flex w-full flex-col px-space-lg pb-space-3xl pt-space-lg lg:px-space-xl">
          <!-- Breadcrumb (style d'origine) -->
          <div class="mb-space-lg flex flex-wrap items-center justify-between gap-space-sm border-b border-surface-container-high/60 pb-space-md">
            <nav class="font-body-sm text-body-sm flex items-center gap-space-xs text-text-muted">
              <NuxtLink to="/docs" class="flex items-center gap-1 transition-colors hover:text-on-surface">
                <span class="font-code-inline text-[15px]">▤</span> Docs
              </NuxtLink>
              <span class="text-steel-accent">/</span>
              <span class="font-medium text-amber-spark">{{ props.crumb }}</span>
            </nav>
            <div class="flex items-center gap-space-xs">
              <span class="font-label-caps text-label-caps inline-flex items-center gap-1.5 rounded bg-surface-container-high px-2.5 py-1 text-on-surface-variant">
                <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
                {{ props.badge || 'API v1 · endpoints réels' }}
              </span>
            </div>
          </div>

          <!-- Hero (style d'origine : halo + chip + titre + description) -->
          <div class="relative mb-space-2xl scroll-mt-24 overflow-hidden rounded bg-surface-container-low p-space-lg lg:p-space-xl">
            <div class="pointer-events-none absolute -right-16 -top-16 h-80 w-80 rounded-full bg-rust-core/10 blur-3xl" />
            <div class="relative z-10 max-w-3xl">
              <div class="font-label-caps text-label-caps mb-space-sm inline-flex items-center gap-2 rounded bg-primary-container/20 px-2.5 py-1 text-rust-light">
                <span class="font-code-inline text-[14px]">⚡</span>
                {{ props.eyebrow || 'MODULE CORTEN' }}
              </div>
              <h1 class="font-headline-lg text-headline-lg mb-space-sm tracking-tight text-text-primary">
                {{ props.title }}
              </h1>
              <p v-if="props.desc" class="font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                {{ props.desc }}
              </p>
            </div>
          </div>

          <slot />
        </div>
      </div>
    </main>
  </div>
</template>
