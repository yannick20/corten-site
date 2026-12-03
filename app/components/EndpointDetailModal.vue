<script setup lang="ts">
export interface EndpointHeader {
  name: string
  value: string
  required?: boolean
}

export interface EndpointParam {
  in: 'path' | 'query'
  name: string
  type: string
  required?: boolean
  desc: string
}

export interface EndpointBodyField {
  name: string
  type: string
  required: boolean
  desc: string
}

export interface EndpointError {
  status: number
  code: string
  message: string
  when: string
}

export interface EndpointDoc {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  path: string
  auth: string
  bodySummary: string
  status: string
  desc: string
  headers: EndpointHeader[]
  params: EndpointParam[]
  bodyFields?: EndpointBodyField[]
  bodyJson: string | null
  responseStatus: string
  responseJson: string | null
  errors: EndpointError[]
}

const props = defineProps<{
  endpoint: EndpointDoc | null
  baseUrl?: string
}>()

const emit = defineEmits<{
  close: []
}>()

const { t, l } = useI18n()

const resolvedBase = computed(() => (props.baseUrl || 'http://localhost:8080').replace(/\/$/, ''))
const fullUrl = computed(() => (props.endpoint ? `${resolvedBase.value}${props.endpoint.path}` : ''))

const copiedUrl = ref(false)
const copiedCurl = ref(false)

async function copyUrl() {
  if (!fullUrl.value) return
  await navigator.clipboard.writeText(fullUrl.value)
  copiedUrl.value = true
  setTimeout(() => (copiedUrl.value = false), 1500)
}

function buildCurl(ep: EndpointDoc): string {
  const lines = [`curl -X ${ep.method} "${resolvedBase.value}${ep.path}"`]
  for (const h of ep.headers) {
    lines.push(`  -H "${h.name}: ${h.value}"`)
  }
  if (ep.bodyJson) {
    lines.push(`  -d '${ep.bodyJson.replace(/\s+/g, ' ').trim()}'`)
  }
  return lines.join(' \\\n')
}

async function copyCurl() {
  if (!props.endpoint) return
  await navigator.clipboard.writeText(buildCurl(props.endpoint))
  copiedCurl.value = true
  setTimeout(() => (copiedCurl.value = false), 1500)
}

function methodBadgeClass(method: EndpointDoc['method']) {
  if (method === 'GET') return 'bg-surface-container-high text-amber-spark'
  if (method === 'DELETE') return 'bg-error-container/60 text-error'
  if (method === 'PUT') return 'bg-secondary-container/40 text-secondary'
  return 'bg-primary-container/25 text-rust-light'
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.endpoint) {
    emit('close')
  }
}

watch(
  () => props.endpoint,
  (ep) => {
    if (import.meta.client) {
      document.body.style.overflow = ep ? 'hidden' : ''
    }
  },
)

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  if (import.meta.client) {
    document.body.style.overflow = ''
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="props.endpoint"
        class="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/75 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        :aria-label="`${props.endpoint.method} ${props.endpoint.path}`"
        @click.self="emit('close')"
      >
        <div class="modal-card relative w-full max-w-3xl overflow-hidden rounded-xl border border-steel-accent bg-charcoal-surface shadow-2xl">
          <!-- Header fixe -->
          <div class="flex shrink-0 items-start justify-between gap-space-md border-b border-steel-accent/60 bg-surface-container-lowest px-space-lg py-space-md">
            <div class="min-w-0 flex-1">
              <div class="mb-space-xs flex flex-wrap items-center gap-space-xs">
                <span
                  class="rounded px-2.5 py-0.5 font-code-inline text-[12px] font-bold"
                  :class="methodBadgeClass(props.endpoint.method)"
                >{{ props.endpoint.method }}</span>
                <span class="rounded bg-surface-container-high px-2 py-0.5 font-code-inline text-[11px] text-primary">
                  {{ props.endpoint.responseStatus }}
                </span>
                <span class="font-label-caps text-label-caps text-text-muted">{{ t('modal.endpointRef') }}</span>
              </div>
              <p class="font-body-sm text-body-sm text-on-surface-variant">{{ props.endpoint.desc }}</p>
            </div>
            <button
              type="button"
              :aria-label="t('modal.close')"
              class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded bg-surface-container text-text-muted transition-colors hover:bg-surface-container-high hover:text-text-primary"
              @click="emit('close')"
            >
              <span class="font-code-inline text-[16px]">✕</span>
            </button>
          </div>

          <!-- Body scrollable (uniquement à l'intérieur du modal) -->
          <div class="modal-body-scroll space-y-space-md overflow-y-auto overscroll-contain px-space-lg py-space-md">
            <!-- 1. URL & Method -->
            <div class="flex flex-col gap-1.5">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('URL & Method', 'URL & Méthode') }}</span>
                <div class="flex items-center gap-space-xs">
                  <button
                    type="button"
                    class="cursor-pointer rounded bg-surface-container px-2 py-0.5 font-label-caps text-[10px] text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-text-primary"
                    @click="copyUrl"
                  >{{ copiedUrl ? t('modal.copied') : t('modal.copyUrl') }}</button>
                  <button
                    type="button"
                    class="cursor-pointer rounded bg-primary-container px-2 py-0.5 font-label-caps text-[10px] text-on-primary-container transition-colors hover:bg-rust-light"
                    @click="copyCurl"
                  >{{ copiedCurl ? t('modal.curlCopied') : t('modal.copyCurl') }}</button>
                </div>
              </div>
              <div class="flex min-w-0 items-center gap-space-sm overflow-x-auto whitespace-nowrap rounded bg-code-surface p-space-sm font-code-inline text-[13px]">
                <span class="font-bold" :class="methodBadgeClass(props.endpoint.method)" style="padding: 1px 6px; border-radius: 3px;">{{ props.endpoint.method }}</span>
                <code class="select-all text-text-primary">{{ fullUrl }}</code>
              </div>
            </div>

            <!-- 2. En-têtes (Headers) -->
            <div class="flex flex-col gap-1.5">
              <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ t('modal.headers') }}</span>
              <div v-if="props.endpoint.headers.length" class="overflow-x-auto rounded bg-code-surface">
                <table class="w-full text-left font-code-inline text-[12px]">
                  <tbody>
                    <tr
                      v-for="h in props.endpoint.headers"
                      :key="h.name"
                      class="border-b border-surface-container-high/40 last:border-0"
                    >
                      <td class="whitespace-nowrap px-space-sm py-2 font-semibold text-amber-spark">{{ h.name }}</td>
                      <td class="px-space-sm py-2 text-text-primary">{{ h.value }}</td>
                      <td class="whitespace-nowrap px-space-sm py-2 text-right">
                        <span
                          class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                          :class="h.required === false
                            ? 'bg-surface-container-high text-text-muted'
                            : 'bg-primary-container/25 text-rust-light'"
                        >{{ h.required === false ? t('modal.optional') : t('modal.required') }}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div v-else class="rounded bg-surface-container-low px-space-sm py-2 font-body-sm text-body-sm text-text-muted">
                {{ l('No authentication headers required.', "Aucun en-tête d'authentification requis.") }}
              </div>
            </div>

            <!-- 3. Params (Path / Query) -->
            <div class="flex flex-col gap-1.5">
              <span class="font-label-caps text-label-caps uppercase text-secondary">{{ t('modal.params') }}</span>
              <div v-if="props.endpoint.params.length" class="overflow-x-auto rounded bg-code-surface">
                <table class="w-full text-left font-code-inline text-[12px]">
                  <tbody>
                    <tr
                      v-for="p in props.endpoint.params"
                      :key="p.in + p.name"
                      class="border-b border-surface-container-high/40 last:border-0"
                    >
                      <td class="whitespace-nowrap px-space-sm py-2">
                        <span class="rounded bg-surface-container-high px-1.5 py-0.5 text-[10px] uppercase text-text-muted">{{ p.in }}</span>
                      </td>
                      <td class="whitespace-nowrap px-space-sm py-2 font-semibold text-primary">{{ p.name }}</td>
                      <td class="whitespace-nowrap px-space-sm py-2 text-amber-spark">{{ p.type }}</td>
                      <td class="whitespace-nowrap px-space-sm py-2">
                        <span
                          class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                          :class="p.required === false
                            ? 'bg-surface-container-high text-text-muted'
                            : 'bg-primary-container/25 text-rust-light'"
                        >{{ p.required === false ? t('modal.optional') : t('modal.required') }}</span>
                      </td>
                      <td class="px-space-sm py-2 font-body-sm text-text-muted">{{ p.desc }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div v-else class="rounded bg-surface-container-low px-space-sm py-2 font-body-sm text-body-sm text-text-muted">
                {{ l('No path or query parameters.', "Aucun paramètre d'URL ou de query.") }}
              </div>
            </div>

            <!-- 4. Body -->
            <div class="flex flex-col gap-1.5">
              <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ t('modal.bodyExample') }}</span>
              <div
                v-if="props.endpoint.bodyFields && props.endpoint.bodyFields.length"
                class="overflow-x-auto rounded bg-code-surface"
              >
                <table class="w-full text-left font-code-inline text-[12px]">
                  <tbody>
                    <tr
                      v-for="f in props.endpoint.bodyFields"
                      :key="f.name"
                      class="border-b border-surface-container-high/40 last:border-0"
                    >
                      <td class="whitespace-nowrap px-space-sm py-2 font-semibold text-primary">{{ f.name }}</td>
                      <td class="whitespace-nowrap px-space-sm py-2 text-amber-spark">{{ f.type }}</td>
                      <td class="whitespace-nowrap px-space-sm py-2">
                        <span
                          class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                          :class="f.required
                            ? 'bg-primary-container/25 text-rust-light'
                            : 'bg-surface-container-high text-text-muted'"
                        >{{ f.required ? t('modal.required') : t('modal.optional') }}</span>
                      </td>
                      <td class="px-space-sm py-2 font-body-sm text-text-muted">{{ f.desc }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <pre
                v-if="props.endpoint.bodyJson"
                class="w-full overflow-x-auto rounded bg-code-surface p-space-sm font-code-inline text-[12px] leading-relaxed text-text-primary"
              ><code>{{ props.endpoint.bodyJson }}</code></pre>
              <div v-else class="rounded bg-surface-container-low px-space-sm py-2 font-body-sm text-body-sm text-text-muted">
                {{ t('modal.noBody') }}
              </div>
            </div>

            <!-- 5. Response -->
            <div class="flex flex-col gap-1.5">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-primary">{{ t('modal.response') }}</span>
                <span class="font-code-inline text-[12px] font-semibold text-amber-spark">{{ props.endpoint.responseStatus }}</span>
              </div>
              <pre
                v-if="props.endpoint.responseJson"
                class="w-full overflow-x-auto rounded bg-code-surface p-space-sm font-code-inline text-[12px] leading-relaxed text-text-primary"
              ><code>{{ props.endpoint.responseJson }}</code></pre>
              <div v-else class="rounded bg-surface-container-low px-space-sm py-2 font-body-sm text-body-sm text-text-muted">
                {{ t('modal.noResponseBody') }} ({{ props.endpoint.responseStatus }}).
              </div>
            </div>

            <!-- 6. Errors -->
            <div class="flex flex-col gap-1.5">
              <span class="font-label-caps text-label-caps uppercase text-error">{{ t('modal.errors') }}</span>
              <div class="space-y-1.5">
                <div
                  v-for="err in props.endpoint.errors"
                  :key="err.status + err.code + err.when"
                  class="flex flex-col gap-1 rounded bg-code-surface p-space-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div class="flex flex-wrap items-center gap-space-xs font-code-inline text-[12px]">
                    <span class="rounded bg-error-container/60 px-1.5 py-0.5 font-bold text-error">{{ err.status }}</span>
                    <span class="font-semibold text-text-primary">{{ err.code }}</span>
                    <span class="text-on-surface-variant">"{{ err.message }}"</span>
                  </div>
                  <span class="font-body-sm text-body-sm text-text-muted">{{ err.when }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-card {
  display: flex;
  flex-direction: column;
  max-height: 85vh;
  max-height: 85dvh;
}
.modal-body-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #4A4A52 #16161A;
}
.modal-body-scroll::-webkit-scrollbar {
  width: 8px;
}
.modal-body-scroll::-webkit-scrollbar-track {
  background: #16161A;
}
.modal-body-scroll::-webkit-scrollbar-thumb {
  background: #4A4A52;
  border-radius: 4px;
}
.modal-body-scroll::-webkit-scrollbar-thumb:hover {
  background: #C0512F;
}
</style>
