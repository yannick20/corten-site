<script setup lang="ts">
// Shell partagé de la section Docs : sidebar modules + contenu + TOC droite + footer.
export interface TocItem {
  label: string
  anchor: string
}

const props = defineProps<{
  title?: string
  crumb?: string
  eyebrow?: string
  desc?: string
  badge?: string
  /** Si true, la page rend elle-même le breadcrumb et le hero (design Stitch 1:1). */
  rawBody?: boolean
  toc?: TocItem[]
  editPath?: string
}>()

const { t } = useI18n()

const sections = [
  { key: 'docs.nav.gettingStarted' as const, to: '/docs' },
  { key: 'docs.nav.authentication' as const, to: '/docs/auth' },
  { key: 'docs.nav.database' as const, to: '/docs/data' },
  { key: 'docs.nav.messaging' as const, to: '/docs/messaging' },
  { key: 'docs.nav.push' as const, to: '/docs/push' },
  { key: 'docs.nav.webhooks' as const, to: '/docs/webhooks' },
  { key: 'docs.nav.inapp' as const, to: '/docs/inapp' },
  { key: 'docs.nav.storage' as const, to: '/docs/storage' },
  { key: 'docs.nav.functions' as const, to: '/docs/functions' },
  { key: 'docs.nav.cron' as const, to: '/docs/cron' },
  { key: 'docs.nav.editions' as const, to: '/docs/editions' },
  { key: 'docs.nav.migration' as const, to: '/docs/migration' },
]

const route = useRoute()
function isActive(to: string) {
  return to === '/docs' ? route.path === '/docs' : route.path.startsWith(to)
}

const editUrl = computed(
  () => `https://github.com/yannick20/corten-site/blob/main/${props.editPath || 'app/pages/docs/index.vue'}`,
)
</script>

<template>
  <div class="flex w-full">
    <!-- Sidebar gauche (desktop ; en mobile/tablette accessible via le menu burger) -->
    <aside class="fixed bottom-0 left-0 top-16 z-30 hidden w-72 overflow-y-auto bg-surface-container-lowest p-space-md shadow-[0_1px_8px_rgba(0,0,0,0.04)] lg:block">
      <div class="mb-space-sm flex items-center justify-between px-space-sm py-space-xs">
        <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ t('docs.engineTitle') }}</span>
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
          <span>{{ t(s.key) }}</span>
          <span v-if="isActive(s.to)" class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
        </NuxtLink>
      </nav>
      <div class="mt-space-lg rounded bg-surface-container-low p-space-sm">
        <div class="mb-space-xs flex items-center gap-space-xs">
          <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps uppercase text-on-surface-variant">{{ t('docs.wsDaemon') }}</span>
        </div>
        <a
          href="https://github.com/yannick20/corten-backend"
          target="_blank"
          rel="noopener noreferrer"
          class="font-code-inline text-code-inline text-text-muted transition-colors hover:text-amber-spark"
        >corten-server · v1.1</a>
      </div>
    </aside>

    <!-- Colonne centrale + TOC droite + Footer -->
    <div class="min-w-0 flex-1 lg:pl-72">
      <div class="flex w-full">
        <main class="min-w-0 flex-1 bg-surface px-space-lg pt-space-lg lg:px-space-xl">
          <div class="flex w-full flex-col pb-space-3xl">
            <template v-if="!props.rawBody">
              <!-- Breadcrumb par défaut -->
              <div class="mb-space-lg flex flex-wrap items-center justify-between gap-space-sm border-b border-surface-container-high/60 pb-space-md">
                <nav class="font-body-sm text-body-sm flex items-center gap-space-xs text-text-muted">
                  <NuxtLink to="/docs" class="flex items-center gap-1 transition-colors hover:text-on-surface">
                    <span class="font-code-inline text-[15px]">▤</span> {{ t('nav.docs') }}
                  </NuxtLink>
                  <span class="text-steel-accent">/</span>
                  <span class="font-medium text-amber-spark">{{ props.crumb }}</span>
                </nav>
                <span class="font-label-caps text-label-caps inline-flex items-center gap-1.5 rounded bg-surface-container-high px-2.5 py-1 text-on-surface-variant">
                  <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
                  {{ props.badge || 'API v1' }}
                </span>
              </div>

              <!-- Hero par défaut -->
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
            </template>

            <slot />
          </div>
        </main>

        <!-- Right TOC ("On this page") -->
        <aside v-if="props.toc && props.toc.length" class="hidden w-64 shrink-0 pr-space-lg pt-space-lg xl:block">
          <div class="sticky top-24">
            <div class="font-label-caps text-label-caps mb-space-sm uppercase text-text-muted">{{ t('docs.onThisPage') }}</div>
            <nav class="flex flex-col gap-space-xs">
              <a
                v-for="item in props.toc"
                :key="item.anchor"
                :href="item.anchor"
                class="font-body-sm text-body-sm py-0.5 text-on-surface-variant transition-colors hover:text-on-surface"
              >{{ item.label }}</a>
            </nav>
            <div class="mt-space-lg pt-space-md">
              <a
                :href="editUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="font-label-md text-label-md flex items-center gap-space-xs text-rust-light transition-colors hover:text-amber-spark"
              >
                <span class="font-code-inline text-[16px]">✎</span>
                <span>{{ t('docs.editOnGithub') }}</span>
              </a>
            </div>
          </div>
        </aside>
      </div>

      <!-- Docs footer -->
      <footer class="mt-space-3xl w-full bg-surface-container-lowest px-space-lg py-space-lg lg:px-space-xl">
        <div class="flex w-full flex-col items-center justify-between gap-space-md md:flex-row">
          <div class="flex items-center gap-space-sm">
            <span class="font-label-caps text-label-caps text-on-surface-variant">CORTEN INFRASTRUCTURE</span>
            <span class="text-steel-accent">•</span>
            <span class="font-body-sm text-body-sm text-text-muted">{{ t('docs.footer.license') }}</span>
          </div>
          <div class="font-label-md text-label-md flex flex-wrap items-center gap-space-lg text-on-surface-variant">
            <a href="https://github.com/yannick20/corten-backend" target="_blank" rel="noopener noreferrer" class="transition-colors hover:text-on-surface">{{ t('docs.footer.backendRepo') }}</a>
            <NuxtLink to="/docs/data" class="transition-colors hover:text-on-surface">{{ t('docs.footer.securityRules') }}</NuxtLink>
            <NuxtLink to="/docs/editions" class="transition-colors hover:text-on-surface">{{ t('docs.footer.editions') }}</NuxtLink>
            <NuxtLink to="/self-hosted" class="transition-colors hover:text-on-surface">{{ t('docs.footer.selfHosting') }}</NuxtLink>
          </div>
        </div>
      </footer>
    </div>
  </div>
</template>
