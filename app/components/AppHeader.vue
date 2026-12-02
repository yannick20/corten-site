<script setup lang="ts">
const route = useRoute()

const navLinks = [
  { label: 'Product', to: '/#features', match: () => route.path === '/' },
  { label: 'Docs', to: '/docs', match: () => route.path.startsWith('/docs') },
  { label: 'Pricing', to: '/pricing', match: () => route.path.startsWith('/pricing') },
  { label: 'Comparison', to: '/comparison', match: () => route.path.startsWith('/comparison') },
  { label: 'Self-hosted', to: '/self-hosted', match: () => route.path.startsWith('/self-hosted') },
  { label: 'Migration Tool', to: '/migration', match: () => route.path.startsWith('/migration') },
]

const isActive = (link: typeof navLinks[number]) => link.match()
</script>

<template>
  <header class="fixed top-0 left-0 z-50 w-full border-b border-steel-accent bg-charcoal-base/90 shadow-[0_1px_8px_rgba(0,0,0,0.4)] backdrop-blur-xl">
    <div class="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-space-md px-margin">
      <div class="flex items-center gap-space-lg">
        <NuxtLink to="/" class="flex items-center gap-space-sm">
          <CortenLogo class="h-8 w-8" />
          <span class="font-headline-sm text-headline-sm font-bold lowercase tracking-tight text-text-primary">corten</span>
          <span class="hidden items-center rounded border border-steel-accent bg-charcoal-surface px-space-xs py-0.5 font-label-caps text-label-caps uppercase text-amber-spark sm:inline-flex">Real-time BaaS</span>
        </NuxtLink>

        <nav class="hidden items-center gap-space-xs lg:flex">
          <NuxtLink
            v-for="link in navLinks"
            :key="link.label"
            :to="link.to"
            class="rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
            :class="isActive(link)
              ? 'bg-charcoal-surface text-text-primary'
              : 'text-text-muted hover:bg-charcoal-surface/60 hover:text-text-primary'"
          >{{ link.label }}</NuxtLink>
          <a
            href="https://github.com/yannick20/corten-dev" target="_blank" rel="noopener noreferrer"
            class="flex items-center gap-space-xs rounded px-space-sm py-1.5 font-label-md text-label-md text-text-muted transition-colors hover:bg-charcoal-surface/60 hover:text-text-primary"
          >
            <span>GitHub</span>
            <span class="rounded border border-steel-accent bg-code-surface px-1.5 py-0.5 font-code-inline text-[11px] text-on-surface-variant">12.4k</span>
          </a>
        </nav>
      </div>

      <div class="flex items-center gap-space-md">
        <NuxtLink to="/login" class="hidden font-label-md text-label-md text-text-muted transition-colors hover:text-text-primary sm:inline-block">Sign in</NuxtLink>
        <NuxtLink
          to="/pricing"
          class="inline-flex items-center justify-center rounded bg-rust-core px-space-md py-2 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_4px_16px_-2px_rgba(192,81,47,0.3)] transition-all hover:bg-rust-light hover:shadow-[0_0_0_1px_#F2A65A,0_6px_20px_-2px_rgba(242,166,90,0.4)]"
        >Start free</NuxtLink>
      </div>
    </div>
  </header>
</template>
