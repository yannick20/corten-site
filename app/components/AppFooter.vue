<script setup lang="ts">
const { t } = useI18n()
</script>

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
            {{ t('footer.motto') }}
          </p>
          <div class="flex items-center gap-space-sm pt-space-xs">
            <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
            <NuxtLink to="/status" class="font-label-caps text-label-caps uppercase text-text-muted transition-colors hover:text-text-primary">
              {{ t('footer.operational') }}
            </NuxtLink>
          </div>
        </div>

        <div class="space-y-space-sm">
          <div class="font-label-caps text-label-caps uppercase tracking-wider text-text-primary">{{ t('footer.col.product') }}</div>
          <ul class="space-y-space-xs font-body-sm text-body-sm">
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/docs/data">{{ t('footer.database') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/docs/auth">{{ t('footer.auth') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/docs/storage">{{ t('footer.storage') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/docs/data">{{ t('footer.realtime') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/docs/messaging">{{ t('footer.messaging') }}</NuxtLink></li>
          </ul>
        </div>

        <div class="space-y-space-sm">
          <div class="font-label-caps text-label-caps uppercase tracking-wider text-text-primary">{{ t('footer.col.developers') }}</div>
          <ul class="space-y-space-xs font-body-sm text-body-sm">
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/docs">{{ t('footer.docs') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/docs">{{ t('footer.sdk') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/docs">{{ t('footer.quickstart') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><a href="https://github.com/yannick20/corten-backend" target="_blank" rel="noopener noreferrer">GitHub</a></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/status">{{ t('footer.status') }}</NuxtLink></li>
          </ul>
        </div>

        <div class="space-y-space-sm">
          <div class="font-label-caps text-label-caps uppercase tracking-wider text-text-primary">{{ t('footer.col.company') }}</div>
          <ul class="space-y-space-xs font-body-sm text-body-sm">
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/about">{{ t('footer.about') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/changelog">{{ t('footer.changelog') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/contact">{{ t('footer.contact') }}</NuxtLink></li>
          </ul>
        </div>

        <div class="space-y-space-sm">
          <div class="font-label-caps text-label-caps uppercase tracking-wider text-text-primary">{{ t('footer.col.legal') }}</div>
          <ul class="space-y-space-xs font-body-sm text-body-sm">
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/privacy">{{ t('footer.privacy') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/terms">{{ t('footer.terms') }}</NuxtLink></li>
            <li class="text-text-muted transition-colors hover:text-text-primary"><NuxtLink to="/security">{{ t('footer.security') }}</NuxtLink></li>
          </ul>
        </div>
      </div>

      <div class="flex flex-col items-center justify-between gap-space-md pt-space-lg sm:flex-row">
        <div class="font-body-sm text-body-sm text-text-muted">© {{ new Date().getFullYear() }} Corten Technologies, Inc. {{ t('footer.rights') }}</div>
        <div class="flex items-center gap-space-md text-text-muted">
          <LangSwitcher />
          <a class="transition-colors hover:text-text-primary" href="https://github.com/yannick20/corten-backend" target="_blank" rel="noopener noreferrer"><span class="font-code-inline text-[20px]">&lt;/&gt;</span></a>
        </div>
      </div>
    </div>
  </footer>
</template>
