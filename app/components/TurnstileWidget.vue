<script setup lang="ts">
// Cloudflare Turnstile — widget anti-bot réutilisable.
//
// - Site key via NUXT_PUBLIC_TURNSTILE_SITE_KEY (runtime public).
// - Si la clé n'est pas configurée → le widget ne s'affiche pas et aucun
//   token n'est requis (le backend saute aussi la vérification).
// - Le token est exposé via v-model (field `turnstile_token` des requêtes).

const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()

const config = useRuntimeConfig()
const siteKey = config.public.turnstileSiteKey as string | undefined

const container = ref<HTMLElement | null>(null)
const widgetId = ref<string | null>(null)
const ready = ref(false)

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string
      remove: (id: string) => void
      reset: (id?: string) => void
    }
    onLoadTurnstileCallback?: () => void
  }
}

function loadScript() {
  return new Promise<void>((resolve) => {
    if (window.turnstile) return resolve()
    const prev = window.onLoadTurnstileCallback
    window.onLoadTurnstileCallback = () => {
      prev?.()
      resolve()
    }
    const s = document.createElement('script')
    s.src =
      'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onLoadTurnstileCallback&render=explicit'
    s.async = true
    s.defer = true
    document.head.appendChild(s)
  })
}

async function renderWidget() {
  if (!siteKey || !container.value || !window.turnstile) return
  await nextTick()
  if (widgetId.value !== null) return
  widgetId.value = window.turnstile.render(container.value, {
    sitekey: siteKey,
    callback: (token: string) => {
      emit('update:modelValue', token)
      ready.value = true
    },
    'expired-callback': () => {
      emit('update:modelValue', '')
      window.turnstile?.reset(widgetId.value ?? undefined)
    },
    'error-callback': () => {
      emit('update:modelValue', '')
    },
    theme: 'dark',
    language: document.documentElement.lang === 'fr' ? 'fr' : 'auto',
  })
}

onMounted(async () => {
  if (!siteKey) return // protection désactivée côté déploiement
  await loadScript()
  await renderWidget()
  // Filet de sécurité : si le challenge n'a pas produit de token après
  // 7 s (init avortée lors d'une navigation SPA), on force un reset.
  let retries = 0
  const retryTimer = setInterval(() => {
    retries += 1
    if (props.modelValue || retries > 2) {
      clearInterval(retryTimer)
      return
    }
    if (widgetId.value !== null) window.turnstile?.reset(widgetId.value)
  }, 7000)
  onBeforeUnmount(() => clearInterval(retryTimer))
})

onBeforeUnmount(() => {
  if (widgetId.value !== null) window.turnstile?.remove(widgetId.value)
})

defineExpose({ reset: () => window.turnstile?.reset(widgetId.value ?? undefined) })
</script>

<template>
  <div v-if="siteKey">
    <div ref="container" class="turnstile-container" />
    <slot v-if="!ready" />
  </div>
</template>
