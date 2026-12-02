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
              <span class="font-label-caps text-label-caps rounded bg-surface-container-high px-space-xs py-0.5 text-amber-spark">v0.9-RS</span>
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
        <div class="flex items-center gap-space-md">
          <a
            href="https://github.com/yannick20/corten-dev"
            target="_blank"
            rel="noopener noreferrer"
            class="font-label-caps text-label-caps hidden items-center gap-space-xs rounded bg-surface-container-low px-space-sm py-1.5 text-on-surface transition-colors hover:bg-surface-container-high sm:flex"
          >
            <span class="text-amber-spark">★</span>
            <span>12.4K</span>
          </a>
          <NuxtLink to="/pricing" class="font-label-md text-label-md hidden rounded bg-primary-container px-space-md py-1.5 text-on-primary-container transition-colors hover:bg-rust-light hover:text-on-primary sm:inline-flex">
            Console / Start free
          </NuxtLink>
        </div>
      </div>
    </header>

    <main class="pt-16">
      <slot />
    </main>
  </div>
</template>
