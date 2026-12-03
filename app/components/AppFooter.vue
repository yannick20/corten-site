<template>
  <footer class="w-full border-t border-steel-accent bg-surface-container-lowest pb-space-2xl pt-space-3xl">
    <div class="mx-auto max-w-[1200px] px-margin">
      <div class="grid grid-cols-2 gap-gutter border-b border-steel-accent/60 pb-space-2xl md:grid-cols-6">
        <div class="col-span-2 space-y-space-md">
          <div class="flex items-center gap-space-sm">
            <CortenLogo class="h-7 w-7" />
            <span class="font-headline-sm text-headline-sm font-bold lowercase text-text-primary">corten</span>
          </div>
          <p class="max-w-sm font-body-sm text-body-sm italic text-text-muted">
            L'acier qui rouille pour vous — The steel that rusts for you.
          </p>
          <div class="flex items-center gap-space-sm pt-space-xs">
            <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
            <span class="font-label-caps text-label-caps uppercase text-text-muted">All systems operational</span>
          </div>
        </div>

        <div class="space-y-space-sm">
          <div class="font-label-caps text-label-caps uppercase tracking-wider text-text-primary">Product</div>
          <ul class="space-y-space-xs font-body-sm text-body-sm">
            <li class="text-text-muted transition-colors hover:text-text-primary"><a href="/#features">Database</a></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><a href="/#features">Auth</a></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><a href="/#features">Storage</a></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><a href="/#features">Realtime</a></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><a href="/#features">Messaging</a></li>
          </ul>
        </div>

        <div class="space-y-space-sm">
          <div class="font-label-caps text-label-caps uppercase tracking-wider text-text-primary">Developers</div>
          <ul class="space-y-space-xs font-body-sm text-body-sm">
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/docs">Docs</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><a href="#">SDK</a></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/docs">Quickstart</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><a href="https://github.com/yannick20/corten-dev" target="_blank" rel="noopener noreferrer">GitHub</a></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/status">Status</NuxtLink></li>
          </ul>
        </div>

        <div class="space-y-space-sm">
          <div class="font-label-caps text-label-caps uppercase tracking-wider text-text-primary">Company</div>
          <ul class="space-y-space-xs font-body-sm text-body-sm">
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/about">About</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/changelog">Changelog</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/contact">Contact</NuxtLink></li>
          </ul>
        </div>

        <div class="space-y-space-sm">
          <div class="font-label-caps text-label-caps uppercase tracking-wider text-text-primary">Legal</div>
          <ul class="space-y-space-xs font-body-sm text-body-sm">
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/privacy">Privacy</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/terms">Terms</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/security">Security</NuxtLink></li>
          </ul>
        </div>
      </div>

      <div class="flex flex-col items-center justify-between gap-space-md pt-space-lg sm:flex-row">
        <div class="font-body-sm text-body-sm text-text-muted">© {{ new Date().getFullYear() }} Corten Technologies, Inc. All rights reserved.</div>
        <div class="flex items-center gap-space-md text-text-muted">
          <a class="transition-colors hover:text-text-primary" href="https://github.com/yannick20/corten-dev" target="_blank" rel="noopener noreferrer"><span class="font-code-inline text-[20px]">&lt;/&gt;</span></a>
          <a class="transition-colors hover:text-text-primary" href="#"><span class="font-code-inline text-[20px]">◦</span></a>
          <a class="transition-colors hover:text-text-primary" href="#"><span class="font-code-inline text-[20px]">≡</span></a>
        </div>
      </div>
    </div>
  </footer>
</template>
