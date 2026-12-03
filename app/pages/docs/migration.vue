<script setup lang="ts">
useHead({ title: 'Docs — Migration Guide — Corten' })
definePageMeta({ layout: 'docs' })

const toc = [
  { label: 'Overview', anchor: '#overview' },
  { label: '01 · Supported Sources', anchor: '#supported-sources' },
  { label: '02 · Import Workflow', anchor: '#import-workflow' },
  { label: '03 · SDK & API Mapping', anchor: '#sdk-mapping' },
  { label: '04 · Cutover Checklist', anchor: '#cutover-checklist' },
  { label: '05 · Next Steps', anchor: '#next-steps-section' },
]

// Section 02: Import script tabs (real SDKs & REST API)
type ImportTab = 'ts' | 'py' | 'curl'
const activeImportTab = ref<ImportTab>('ts')
const copyScriptDone = ref(false)

const importScripts: Record<ImportTab, { label: string; header: string; code: string }> = {
  ts: {
    label: 'TypeScript (@corten/sdk)',
    header: 'IMPORT SCRIPT // TYPESCRIPT (@corten/sdk)',
    code: `import { readFileSync } from 'node:fs';
import { init } from '@corten/sdk';

// 1. Boot Corten (SQL schema migrations run automatically on startup)
//    docker compose up -d  ->  GET http://localhost:8080/healthz
const corten = init({
  url: process.env.CORTEN_URL ?? 'http://localhost:8080',
  apiKey: process.env.CORTEN_API_KEY!,   // server-to-server key
});

// 2. Import exported Firestore / Supabase / MongoDB JSON rows into collections
const legacyTodos = JSON.parse(readFileSync('./export-todos.json', 'utf8'));
const todos = corten.db.collection('todos');

for (const row of legacyTodos) {
  await todos.add({
    text: row.text,
    done: Boolean(row.done),
    legacy_id: row.id,
  });
}

// 3. Migrate files (automatically sealed with per-project AES-256-GCM before MinIO/S3)
const bytes = new Uint8Array(readFileSync('./export-files/avatar.png'));
const uploaded = await corten.storage.upload(bytes, {
  filename: 'avatar.png',
  mimeType: 'image/png',
});
console.log('Migrated file:', uploaded.file_id);`,
  },
  py: {
    label: 'Python (corten-sdk)',
    header: 'IMPORT SCRIPT // PYTHON (corten-sdk)',
    code: `import asyncio, json, os
from pathlib import Path
from corten import init

async def migrate():
    async with init(
        url=os.environ.get("CORTEN_URL", "http://localhost:8080"),
        api_key=os.environ["CORTEN_API_KEY"],
    ) as corten:
        # 1. Stream exported JSON / NDJSON documents into Corten JSONB collections
        todos = corten.db.collection("todos")
        for line in Path("./export-todos.ndjson").read_text().splitlines():
            row = json.loads(line)
            await todos.add({
                "text": row["text"],
                "done": bool(row["done"]),
                "legacy_id": row["id"],
            })

        # 2. Upload files (encrypted AES-256-GCM server-side before hitting S3/MinIO)
        raw = Path("./export-files/invoice.pdf").read_bytes()
        uploaded = await corten.storage.upload(
            raw, filename="invoice.pdf", mime_type="application/pdf"
        )
        print("Migrated file:", uploaded.file_id)

asyncio.run(migrate())`,
  },
  curl: {
    label: 'cURL / REST API',
    header: 'IMPORT SCRIPT // BASH + REST API v1',
    code: `# 1. Verify Corten is healthy (schema migrations auto-apply on boot)
curl -fsS "$CORTEN_URL/healthz"

# 2. Configure collection security rules via the Developer Console API
curl -X PUT "$CORTEN_URL/console/rules?project=$PROJECT_ID" \\
  -H "Authorization: Bearer $CONSOLE_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{
    "collection": "todos",
    "read": "authenticated",
    "write": "owner",
    "encrypt": false
  }'

# 3. Push documents from an exported NDJSON file into POST /v1/docs/{collection}
while IFS= read -r doc; do
  curl -fsS -X POST "$CORTEN_URL/v1/docs/todos" \\
    -H "Authorization: Bearer $CORTEN_API_KEY" \\
    -H "Content-Type: application/json" \\
    -d "$doc" > /dev/null
done < ./export-todos.ndjson`,
  },
}

async function copyImportScript() {
  await navigator.clipboard.writeText(importScripts[activeImportTab.value].code)
  copyScriptDone.value = true
  setTimeout(() => (copyScriptDone.value = false), 1800)
}

// Section 03: SDK & API Mapping Tabs
type MappingTab = 'firebase' | 'supabase'
const activeMappingTab = ref<MappingTab>('firebase')

interface MappingRow {
  op: string
  source: string
  corten: string
}

const firebaseRows: MappingRow[] = [
  {
    op: 'Initialization',
    source: 'initializeApp(firebaseConfig)',
    corten: "init({ url: 'http://localhost:8080', apiKey })",
  },
  {
    op: 'Create Document',
    source: "addDoc(collection(db, 'todos'), { text, done: false })",
    corten: "corten.db.collection('todos').add({ text, done: false })",
  },
  {
    op: 'Filtered Query',
    source: "getDocs(query(col, where('done', '==', false), limit(20)))",
    corten: "corten.db.collection('todos').where('done', '==', false).limit(20).get()",
  },
  {
    op: 'Real-time Listener',
    source: "onSnapshot(collection(db, 'todos'), cb)",
    corten: "corten.db.collection('todos').onSnapshot(cb)",
  },
  {
    op: 'Authentication',
    source: 'signInWithEmailAndPassword(auth, email, pw)',
    corten: 'corten.auth.login(email, password)',
  },
  {
    op: 'File Upload',
    source: "uploadBytes(ref(storage, 'avatar.png'), file)",
    corten: 'corten.storage.upload(file)',
  },
  {
    op: 'Security Rules',
    source: 'firestore.rules (CEL expressions)',
    corten: 'PUT /console/rules (public | authenticated | owner | admin)',
  },
]

const supabaseRows: MappingRow[] = [
  {
    op: 'Initialization',
    source: 'createClient(SUPABASE_URL, ANON_KEY)',
    corten: "init({ url: 'http://localhost:8080', apiKey })",
  },
  {
    op: 'Insert Row / Doc',
    source: "supabase.from('todos').insert({ text, done: false })",
    corten: "corten.db.collection('todos').add({ text, done: false })",
  },
  {
    op: 'Filtered Query',
    source: "supabase.from('todos').select('*').eq('done', false).limit(20)",
    corten: "corten.db.collection('todos').where('done', '==', false).limit(20).get()",
  },
  {
    op: 'Real-time Listener',
    source: "supabase.channel('todos').on('postgres_changes', cb).subscribe()",
    corten: "corten.db.collection('todos').onSnapshot(cb)",
  },
  {
    op: 'Authentication',
    source: 'supabase.auth.signInWithPassword({ email, password })',
    corten: 'corten.auth.login(email, password)',
  },
  {
    op: 'File Upload',
    source: "supabase.storage.from('files').upload('avatar.png', file)",
    corten: 'corten.storage.upload(file)',
  },
  {
    op: 'Access Control',
    source: 'CREATE POLICY ... ON todos (PostgreSQL RLS)',
    corten: 'PUT /console/rules (read / write per collection)',
  },
]

const activeMappingRows = computed(() =>
  activeMappingTab.value === 'firebase' ? firebaseRows : supabaseRows,
)

// Section 04: Interactive Cutover Checklist
interface ChecklistItem {
  step: string
  title: string
  desc: string
  codeHint: string
}

const checklistItems: ChecklistItem[] = [
  {
    step: 'STEP 01',
    title: 'Staging Boot, Rules & Dry-Run Import',
    desc: 'Spin up a staging Corten instance, declare collection rules via',
    codeHint: 'PUT /console/rules',
  },
  {
    step: 'STEP 02',
    title: 'Dual-Write Sync (App / Webhook Bridge)',
    desc: 'Mirror new mutations from your existing backend into Corten',
    codeHint: 'POST /v1/docs/{collection}',
  },
  {
    step: 'STEP 03',
    title: 'Shadow Read & Auth Transition',
    desc: 'Verify JSONB query parity and plan user re-authentication (Argon2id hashes or OAuth Google / Apple / GitHub) on',
    codeHint: 'POST /v1/auth/*',
  },
  {
    step: 'STEP 04',
    title: 'SDK Cutover & Legacy Decommission',
    desc: 'Point production clients to Corten SDKs, verify WebSocket',
    codeHint: '/v1/realtime',
  },
]

const checkedSteps = ref<Record<string, boolean>>({})
function toggleStep(step: string) {
  checkedSteps.value[step] = !checkedSteps.value[step]
}
const completedCount = computed(() => Object.values(checkedSteps.value).filter(Boolean).length)

// Feedback
const feedbackGiven = ref(false)
</script>

<template>
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/migration.vue">
    <!-- 1. Header & Breadcrumb -->
    <section id="overview" class="scroll-mt-24 pt-space-lg pb-space-2xl">
      <nav class="mb-space-md flex flex-wrap items-center gap-space-xs font-label-md text-label-md text-text-muted">
        <NuxtLink to="/docs" class="transition-colors hover:text-on-surface">Docs</NuxtLink>
        <span class="text-steel-accent">/</span>
        <NuxtLink to="/docs/editions" class="transition-colors hover:text-on-surface">Core Guides</NuxtLink>
        <span class="text-steel-accent">/</span>
        <span class="text-rust-light">Migration Guide</span>
      </nav>

      <div class="mb-space-md flex flex-wrap items-center gap-space-xs">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-space-sm py-1 font-label-caps text-label-caps text-amber-spark">
          <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
          ZERO-DOWNTIME
        </span>
        <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">FIREBASE</span>
        <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">SUPABASE</span>
        <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">POSTGRES</span>
      </div>

      <h1 class="mb-space-sm font-headline-lg text-headline-lg text-text-primary">Migration Guide</h1>
      <p class="max-w-3xl font-body-lg text-body-lg text-on-surface-variant">
        Migrate your collections, authentication flows, encrypted files, and access rules from Firebase, Supabase, or a custom stack to Corten using our official SDKs, standard REST endpoints, and zero-downtime dual-write.
      </p>
    </section>

    <!-- 2. Section 01 — Supported Sources & Compatibility Matrix -->
    <section id="supported-sources" class="scroll-mt-24 pb-space-2xl">
      <div class="mb-space-lg flex items-center gap-space-sm">
        <span class="font-code-inline text-code-inline text-rust-light">01 //</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Supported Sources &amp; Compatibility Matrix</h2>
      </div>

      <div class="grid grid-cols-1 gap-gutter md:grid-cols-3">
        <!-- Card 1: Firebase -->
        <div class="flex w-full flex-col justify-between gap-space-md rounded-xl bg-surface-container p-space-lg shadow-md transition-colors hover:bg-surface-container-high">
          <div>
            <div class="mb-space-sm flex items-center justify-between">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container/20 font-code-inline text-[18px] text-rust-light">
                🔥
              </div>
              <span class="rounded bg-surface-container-lowest px-space-sm py-0.5 font-label-caps text-label-caps text-amber-spark">v9 / v10</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Firebase</h3>
            <p class="mb-space-md font-body-sm text-body-sm text-text-muted">Firestore collections, Auth users, Cloud Storage, Security Rules</p>
          </div>
          <div class="flex items-center gap-space-xs rounded-lg bg-surface-container-low p-space-sm">
            <span class="font-code-inline text-[14px] text-rust-light">⚡</span>
            <span class="truncate font-code-inline text-code-inline text-on-surface-variant">JSON export → REST / SDK batch</span>
          </div>
        </div>

        <!-- Card 2: Supabase -->
        <div class="flex w-full flex-col justify-between gap-space-md rounded-xl bg-surface-container p-space-lg shadow-md transition-colors hover:bg-surface-container-high">
          <div>
            <div class="mb-space-sm flex items-center justify-between">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container/20 font-code-inline text-[18px] text-rust-light">
                ▦
              </div>
              <span class="rounded bg-surface-container-lowest px-space-sm py-0.5 font-label-caps text-label-caps text-amber-spark">PG 14–16</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Supabase</h3>
            <p class="mb-space-md font-body-sm text-body-sm text-text-muted">PostgreSQL tables, GoTrue Auth, S3 Buckets, RLS policies</p>
          </div>
          <div class="flex items-center gap-space-xs rounded-lg bg-surface-container-low p-space-sm">
            <span class="font-code-inline text-[14px] text-rust-light">⇄</span>
            <span class="truncate font-code-inline text-code-inline text-on-surface-variant">pg_dump / JSONB &amp; S3 bucket sync</span>
          </div>
        </div>

        <!-- Card 3: Custom / Self-Hosted -->
        <div class="flex w-full flex-col justify-between gap-space-md rounded-xl bg-surface-container p-space-lg shadow-md transition-colors hover:bg-surface-container-high">
          <div>
            <div class="mb-space-sm flex items-center justify-between">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container/20 font-code-inline text-[18px] text-rust-light">
                ◈
              </div>
              <span class="rounded bg-surface-container-lowest px-space-sm py-0.5 font-label-caps text-label-caps text-amber-spark">NDJSON</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Custom / Self-Hosted</h3>
            <p class="mb-space-md font-body-sm text-body-sm text-text-muted">MongoDB, MySQL, custom S3 buckets, external JWT auth</p>
          </div>
          <div class="flex items-center gap-space-xs rounded-lg bg-surface-container-low p-space-sm">
            <span class="font-code-inline text-[14px] text-rust-light">{ }</span>
            <span class="truncate font-code-inline text-code-inline text-on-surface-variant">NDJSON stream via @corten/sdk</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. Section 02 — Step-by-Step Import Workflow -->
    <section id="import-workflow" class="scroll-mt-24 pb-space-2xl">
      <div class="mb-space-lg flex flex-col justify-between gap-space-md sm:flex-row sm:items-center">
        <div class="flex items-center gap-space-sm">
          <span class="font-code-inline text-code-inline text-rust-light">02 //</span>
          <h2 class="font-headline-md text-headline-md text-text-primary">Step-by-Step Import Workflow</h2>
        </div>

        <div class="inline-flex flex-wrap rounded-lg bg-surface-container-lowest p-1" role="tablist" aria-label="Import script language">
          <button
            v-for="tab in (['ts', 'py', 'curl'] as ImportTab[])"
            :key="tab"
            type="button"
            role="tab"
            :aria-selected="activeImportTab === tab"
            class="cursor-pointer rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
            :class="activeImportTab === tab
              ? 'bg-primary-container text-on-primary-container'
              : 'text-on-surface-variant hover:text-text-primary'"
            @click="activeImportTab = tab"
          >{{ importScripts[tab].label }}</button>
        </div>
      </div>

      <div class="mb-space-md overflow-hidden rounded-xl bg-code-surface shadow-xl">
        <!-- Terminal Header -->
        <div class="flex items-center justify-between bg-surface-container-lowest px-space-md py-space-sm">
          <div class="flex items-center gap-space-sm">
            <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
            <span class="font-label-caps text-label-caps text-on-surface-variant">{{ importScripts[activeImportTab].header }}</span>
          </div>
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded bg-surface-container-high px-space-sm py-1 font-label-md text-label-md transition-colors hover:text-text-primary"
            :class="copyScriptDone ? 'text-amber-spark' : 'text-on-surface-variant'"
            @click="copyImportScript"
          >
            <span>{{ copyScriptDone ? '✓ Copied' : 'Copy' }}</span>
          </button>
        </div>

        <!-- Terminal Body -->
        <pre class="overflow-x-auto p-space-lg font-code-inline text-[13px] leading-relaxed text-on-surface"><code>{{ importScripts[activeImportTab].code }}</code></pre>
      </div>

      <!-- Callout Note -->
      <div class="flex items-start gap-space-md rounded-xl bg-surface-container-low p-space-md shadow-sm">
        <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-container/20 font-code-inline text-[18px] text-amber-spark">
          ✓
        </div>
        <div>
          <div class="mb-space-xs font-label-md text-label-md text-text-primary">Automatic SQL Migrations &amp; Per-Project AES-256-GCM Sealing</div>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            <code class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-amber-spark">corten-server</code> applies all PostgreSQL schema migrations automatically on startup — no manual migration tool required. Uploaded files (and Cloud/Enterprise collections with <code class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-amber-spark">encrypt: true</code>) are transparently sealed with per-project <code class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-amber-spark">AES-256-GCM</code> keys derived via HKDF-SHA256.
          </p>
        </div>
      </div>
    </section>

    <!-- 4. Section 03 — SDK & API Mapping -->
    <section id="sdk-mapping" class="scroll-mt-24 pb-space-2xl">
      <div class="mb-space-lg flex flex-col justify-between gap-space-md sm:flex-row sm:items-center">
        <div class="flex items-center gap-space-sm">
          <span class="font-code-inline text-code-inline text-rust-light">03 //</span>
          <h2 class="font-headline-md text-headline-md text-text-primary">SDK &amp; API Mapping</h2>
        </div>

        <!-- Tabs -->
        <div class="inline-flex rounded-lg bg-surface-container-lowest p-1" role="tablist" aria-label="Source SDK mapping">
          <button
            type="button"
            role="tab"
            :aria-selected="activeMappingTab === 'firebase'"
            class="cursor-pointer rounded px-space-md py-1.5 font-label-md text-label-md transition-colors"
            :class="activeMappingTab === 'firebase'
              ? 'bg-primary-container text-on-primary-container'
              : 'text-on-surface-variant hover:text-text-primary'"
            @click="activeMappingTab = 'firebase'"
          >
            Firebase → Corten
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="activeMappingTab === 'supabase'"
            class="cursor-pointer rounded px-space-md py-1.5 font-label-md text-label-md transition-colors"
            :class="activeMappingTab === 'supabase'
              ? 'bg-primary-container text-on-primary-container'
              : 'text-on-surface-variant hover:text-text-primary'"
            @click="activeMappingTab = 'supabase'"
          >
            Supabase → Corten
          </button>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl bg-surface-container shadow-md">
        <div class="grid grid-cols-1 bg-surface-container-lowest px-space-lg py-space-sm font-label-caps text-label-caps text-text-muted lg:grid-cols-12">
          <div class="lg:col-span-2">Operation</div>
          <div class="lg:col-span-5">{{ activeMappingTab === 'firebase' ? 'Firebase SDK (v9+)' : 'Supabase JS (v2)' }}</div>
          <div class="text-rust-light lg:col-span-5">Corten SDK (@corten/sdk)</div>
        </div>

        <div class="flex flex-col gap-space-xs p-space-sm">
          <div
            v-for="row in activeMappingRows"
            :key="row.op"
            class="grid grid-cols-1 items-center gap-space-sm rounded-lg bg-surface-container-low p-space-md lg:grid-cols-12"
          >
            <div class="font-label-md text-label-md text-text-primary lg:col-span-2">{{ row.op }}</div>
            <div class="overflow-x-auto rounded bg-code-surface px-space-sm py-1.5 font-code-inline text-code-inline text-text-muted lg:col-span-5">
              {{ row.source }}
            </div>
            <div class="overflow-x-auto rounded bg-code-surface px-space-sm py-1.5 font-code-inline text-code-inline text-amber-spark lg:col-span-5">
              {{ row.corten }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 5. Section 04 — Dual-Write & Cutover Checklist -->
    <section id="cutover-checklist" class="scroll-mt-24 pb-space-3xl">
      <div class="mb-space-lg flex flex-wrap items-center justify-between gap-space-sm">
        <div class="flex items-center gap-space-sm">
          <span class="font-code-inline text-code-inline text-rust-light">04 //</span>
          <h2 class="font-headline-md text-headline-md text-text-primary">Dual-Write &amp; Cutover Checklist</h2>
        </div>
        <span class="rounded bg-surface-container-high px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">
          {{ completedCount }} / {{ checklistItems.length }} completed
        </span>
      </div>

      <div class="grid grid-cols-1 gap-gutter md:grid-cols-2">
        <button
          v-for="item in checklistItems"
          :key="item.step"
          type="button"
          class="flex w-full cursor-pointer items-start gap-space-md rounded-xl bg-surface-container p-space-lg text-left shadow-md transition-colors hover:bg-surface-container-high"
          @click="toggleStep(item.step)"
        >
          <div
            class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded font-code-inline text-[14px] transition-colors"
            :class="checkedSteps[item.step]
              ? 'bg-primary-container text-on-primary-container'
              : 'bg-surface-container-lowest text-transparent'"
          >
            ✓
          </div>
          <div>
            <div class="mb-space-xs font-label-caps text-label-caps text-rust-light">{{ item.step }}</div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ item.title }}</h3>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              {{ item.desc }}
              <code class="font-code-inline text-code-inline text-amber-spark">{{ item.codeHint }}</code>
              <template v-if="item.step === 'STEP 01'"> and run a sample import batch to validate payloads and query indexes.</template>
              <template v-else-if="item.step === 'STEP 02'"> and <code class="font-code-inline text-code-inline text-amber-spark">POST /v1/files</code> so live writes replicate continuously.</template>
              <template v-else-if="item.step === 'STEP 03'"> — existing Firebase/GoTrue password hashes are not reused directly.</template>
              <template v-else> subscriptions and presence metrics, then retire legacy instances.</template>
            </p>
          </div>
        </button>
      </div>
    </section>

    <!-- SECTION 05 // CONTINUATIONS & NEXT STEPS -->
    <section id="next-steps-section" class="mb-space-2xl scroll-mt-24">
      <div class="mb-space-xs flex items-center gap-space-xs">
        <span class="font-label-caps text-label-caps text-amber-spark">SECTION 05</span>
        <span class="text-steel-accent">/</span>
        <span class="font-label-caps text-label-caps text-text-muted">SYSTEM CONTINUATIONS</span>
      </div>
      <h2 class="mb-space-lg font-headline-md text-headline-md text-text-primary">Next Steps &amp; Related Architecture</h2>

      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <NuxtLink to="/docs/editions" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">INFRASTRUCTURE</span>
              <span class="text-primary transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-primary">Self-Hosting &amp; Docker Compose</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Boot the exact PostgreSQL 16 + MinIO + Caddy stack locally or in production before running your import script.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            Read: Self-Hosting &amp; Editions →
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/data" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">COLLECTIONS &amp; RULES</span>
              <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-rust-light">Real-Time Database &amp; Rules</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Map Firestore rules or Postgres RLS policies to Corten collection rules and stream live updates over WebSockets.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-rust-light">
            Read: Real-Time Database →
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/auth" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">IDENTITY &amp; OAUTH</span>
              <span class="text-amber-spark transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">Authentication &amp; OAuth 2.0</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Configure Google, Apple, and GitHub OAuth credentials alongside Argon2id email/password accounts and multi-device sessions.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            Read: Authentication →
          </div>
        </NuxtLink>
      </div>

      <!-- Technical Feedback Box -->
      <div class="mt-space-xl flex flex-col items-center justify-between gap-space-md rounded-xl bg-surface-container-low p-space-md sm:flex-row">
        <div class="flex items-center gap-space-sm">
          <span class="font-code-inline text-[20px] text-amber-spark">▌_</span>
          <span class="font-body-md text-body-md text-text-primary">Was this migration guide helpful?</span>
        </div>
        <div v-if="feedbackGiven" class="font-label-md text-label-md text-amber-spark">
          ✓ Thank you for your feedback!
        </div>
        <div v-else class="flex items-center gap-space-xs">
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-sm py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container"
            @click="feedbackGiven = true"
          >
            <span class="text-amber-spark">👍</span>
            <span>Yes</span>
          </button>
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-sm py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container"
            @click="feedbackGiven = true"
          >
            <span class="text-text-muted">👎</span>
            <span>No</span>
          </button>
          <a
            href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/migration.vue"
            target="_blank"
            rel="noopener noreferrer"
            class="ml-space-xs flex items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-rust-light transition-colors hover:text-amber-spark"
          >
            <span>✎</span>
            <span>Edit on GitHub</span>
          </a>
        </div>
      </div>
    </section>
  </DocsShell>
</template>
