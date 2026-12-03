<script setup lang="ts">
const { l } = useI18n()
const copied = ref(false)

const code = `import { init } from '@corten/sdk';

const app = init({
  url: 'http://localhost:8080',
  apiKey: process.env.CORTEN_API_KEY,
});

await app.db.collection('todos').add({
  text: 'Hello Rust',
  done: false,
});

app.db.collection('todos').onSnapshot((docs) => {
  render(docs);
});`

async function copy() {
  await navigator.clipboard.writeText(code)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}
</script>

<template>
  <div class="relative mt-space-xl lg:mt-0 lg:col-span-5">
    <div class="pointer-events-none absolute -inset-1 rounded-xl bg-gradient-to-b from-rust-core/30 via-steel-accent/20 to-transparent blur-xl" />
    <div class="relative overflow-hidden rounded-lg border border-steel-accent bg-code-surface shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
      <!-- IDE Window Header -->
      <div class="flex select-none items-center justify-between border-b border-steel-accent/80 bg-charcoal-surface px-space-md py-2.5">
        <div class="flex items-center gap-2">
          <span class="inline-block h-3 w-3 rounded-full bg-[#E05252]/80" />
          <span class="inline-block h-3 w-3 rounded-full bg-[#E5C07B]/80" />
          <span class="inline-block h-3 w-3 rounded-full bg-[#98C379]/80" />
          <div class="ml-space-sm flex items-center gap-1.5 rounded border border-steel-accent/40 bg-code-surface px-space-sm py-0.5">
            <span class="font-code-inline text-[12px] text-text-primary">app.ts</span>
          </div>
        </div>
        <div class="flex items-center gap-space-sm">
          <span class="inline-flex items-center gap-1 rounded border border-amber-spark/30 bg-charcoal-base px-1.5 py-0.5 text-[10px] font-label-caps text-amber-spark">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
            {{ l('LIVE ENGINE', 'MOTEUR LIVE') }}
          </span>
          <button
            class="cursor-pointer p-1 text-text-muted transition-colors hover:text-text-primary"
            :title="l('Copy snippet', 'Copier le snippet')"
            @click="copy"
          >{{ copied ? '✓' : '⧉' }}</button>
        </div>
      </div>

      <!-- IDE Code Content -->
      <pre class="select-all overflow-x-auto p-space-lg font-code-inline text-code-inline leading-relaxed text-on-surface"><code><span class="font-semibold text-rust-light">import</span> { init } <span class="font-semibold text-rust-light">from</span> <span class="text-amber-spark">'@corten/sdk'</span>;

<span class="font-semibold text-rust-light">const</span> app = <span class="text-text-primary">init</span>({
  url: <span class="text-amber-spark">"http://localhost:8080"</span>,
  apiKey: process.env.<span class="text-text-primary">CORTEN_API_KEY</span>,
});

<span class="text-text-muted">// Insert item</span>
<span class="font-semibold text-rust-light">await</span> app.db.<span class="text-text-primary">collection</span>(<span class="text-amber-spark">"todos"</span>).<span class="text-text-primary">add</span>({
  text: <span class="text-amber-spark">"Hello Rust"</span>,
  done: <span class="text-rust-light">false</span>,
});

<span class="text-text-muted">// Real-time synchronization</span>
app.db.<span class="text-text-primary">collection</span>(<span class="text-amber-spark">"todos"</span>).<span class="text-text-primary">onSnapshot</span>((docs) => {
  <span class="text-text-primary">render</span>(docs); <span class="text-text-muted">// instant live sync</span>
});</code></pre>

      <!-- IDE Status Footer Bar -->
      <div class="flex items-center justify-between border-t border-steel-accent/60 bg-charcoal-base px-space-md py-1.5 text-[11px] font-label-caps text-text-muted">
        <div class="flex items-center gap-space-md">
          <span class="flex items-center gap-1 font-code-inline text-amber-spark">
            <span class="font-code-inline text-[14px]">⚡</span>
            @corten/sdk v0.1
          </span>
          <span>UTF-8</span>
        </div>
        <span class="text-steel-accent">TypeScript 5.4</span>
      </div>
    </div>
  </div>
</template>
