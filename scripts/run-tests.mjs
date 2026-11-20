import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);

function loadCommonJsFromTypeScript(path) {
  const source = readFileSync(path, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true
    }
  }).outputText;

  const exports = {};
  const module = { exports };
  const context = vm.createContext({
    exports,
    module,
    require,
    console
  });

  vm.runInContext(transpiled, context, { filename: path });
  return module.exports;
}

const { chunkDocumentText } = loadCommonJsFromTypeScript("lib/rag/chunking.ts");

function testChunking() {
  const longText = Array.from({ length: 80 }, (_, index) => `Sentence ${index}.`).join(" ");
  const chunks = chunkDocumentText(longText, { chunkSize: 120, overlap: 20 });

  assert.ok(chunks.length > 1, "long text should split into multiple chunks");
  assert.equal(chunks[0].chunkIndex, 0, "first chunk index should be stable");
  assert.equal(chunks[1].chunkIndex, 1, "second chunk index should be stable");
  assert.ok(
    chunks.every((chunk) => chunk.content.length <= 120),
    "chunks should respect the configured max size"
  );
  assert.ok(
    chunks.every((chunk) => chunk.tokenEstimate > 0),
    "chunks should include token estimates"
  );

  assert.throws(
    () => chunkDocumentText("hello", { chunkSize: 100, overlap: 100 }),
    /chunkSize must be greater than overlap/,
    "invalid chunk settings should be rejected"
  );

  return chunks.length;
}

function sqlFiles() {
  return readdirSync("supabase/migrations")
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .map((file) => join("supabase/migrations", file));
}

function combinedSql() {
  return sqlFiles()
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
}

function tableNames(sql) {
  return [...sql.matchAll(/create\s+table\s+public\.([a-z0-9_]+)/gi)].map(
    (match) => match[1]
  );
}

function assertIncludes(source, needle, message) {
  assert.ok(source.includes(needle), message);
}

function testSupabaseMigrations() {
  const sql = combinedSql();
  const normalized = sql.toLowerCase();
  const tables = tableNames(sql);
  const expectedTables = [
    "organizations",
    "profiles",
    "memberships",
    "membership_invitations",
    "properties",
    "documents",
    "document_ingestion_jobs",
    "document_chunks",
    "conversations",
    "messages",
    "faqs",
    "billing_customers",
    "billing_events"
  ];

  for (const table of expectedTables) {
    assert.ok(tables.includes(table), `migration should create public.${table}`);
  }

  for (const table of tables) {
    assertIncludes(
      normalized,
      `alter table public.${table} enable row level security`,
      `public.${table} must enable RLS`
    );
  }

  assert.doesNotMatch(normalized, /auth\.role\s*\(/, "RLS must not use deprecated auth.role()");
  assert.doesNotMatch(normalized, /security\s+definer/, "public functions must not bypass RLS");
  assert.doesNotMatch(
    normalized,
    /(raw_)?user_meta_data/,
    "authorization must not depend on user-editable metadata"
  );
  assert.doesNotMatch(normalized, /create\s+view\s+public\./, "public views must be reviewed manually");

  const policyStatements = [...normalized.matchAll(/create\s+policy[\s\S]*?;/g)].map(
    (match) => match[0]
  );

  for (const policy of policyStatements) {
    assert.match(policy, /to\s+authenticated/, "policies must target authenticated users");
  }

  for (const policy of policyStatements.filter((statement) => /\bfor\s+update\b/.test(statement))) {
    assert.match(policy, /with\s+check/, "update policies must include WITH CHECK");
  }

  assertIncludes(normalized, "create extension if not exists vector", "pgvector extension is required");
  assertIncludes(
    normalized,
    "embedding extensions.vector(1536)",
    "document chunks must use 1536-dimension vectors"
  );
  assertIncludes(normalized, "using hnsw", "document chunks need an ANN index");
  assertIncludes(
    normalized,
    "create or replace function public.match_document_chunks",
    "retrieval RPC must exist"
  );
  assertIncludes(
    normalized,
    "and public.is_org_member(dc.org_id)",
    "retrieval RPC must enforce membership"
  );
  assertIncludes(normalized, "storage.buckets", "migration must create the storage bucket");
  assertIncludes(normalized, "'hoa-documents'", "storage bucket name must be stable");
  assertIncludes(
    normalized,
    "public.claim_document_ingestion_job",
    "background ingestion claim RPC must exist"
  );
  assertIncludes(
    normalized,
    "grant execute on function public.claim_document_ingestion_job(text) to service_role",
    "job claim RPC should only be executable by service role"
  );
  assertIncludes(
    normalized,
    "grant select on public.document_ingestion_jobs to authenticated",
    "members must be able to see ingestion status through RLS"
  );
  assert.doesNotMatch(
    normalized,
    /grant\s+execute\s+on\s+function\s+public\.claim_document_ingestion_job\(text\)\s+to\s+authenticated/,
    "authenticated clients must not claim ingestion jobs"
  );

  return { tables: tables.length, files: sqlFiles().length };
}

function testEnvExample() {
  const env = readFileSync(".env.example", "utf8");
  const lines = env
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  const values = new Map(lines.map((line) => line.split("=", 2)));
  const requiredKeys = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_DATABASE_URL",
    "OPENAI_API_KEY",
    "OPENAI_CHAT_MODEL",
    "OPENAI_EMBEDDING_MODEL",
    "HOABUD_INGESTION_MODE",
    "HOABUD_JOB_SECRET",
    "CRON_SECRET",
    "NEXT_PUBLIC_APP_URL",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "STRIPE_PRICE_ID_STARTER",
    "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"
  ];

  for (const key of requiredKeys) {
    assert.ok(values.has(key), `.env.example must include ${key}`);
  }

  for (const [key, value = ""] of values) {
    if (/SECRET|TOKEN|SERVICE_ROLE|API_KEY|DATABASE_URL/.test(key)) {
      assert.equal(value, "", `${key} must not contain a real secret in .env.example`);
    }
  }

  assert.equal(values.get("HOABUD_INGESTION_MODE"), "sync");
  assert.match(values.get("NEXT_PUBLIC_SUPABASE_URL") ?? "", /^https:\/\/.+\.supabase\.co$/);
}

function testRouteInvariants() {
  const uploadRoute = readFileSync("app/api/documents/upload/route.ts", "utf8");
  const jobRoute = readFileSync("app/api/jobs/ingest/route.ts", "utf8");
  const normalizedJobRoute = jobRoute.toLowerCase();
  const chatRoute = readFileSync("app/api/chat/route.ts", "utf8");
  const webhookRoute = readFileSync("app/api/stripe/webhook/route.ts", "utf8");
  const checkoutRoute = readFileSync("app/api/billing/checkout/route.ts", "utf8");
  const portalRoute = readFileSync("app/api/billing/portal/route.ts", "utf8");
  const proxy = readFileSync("proxy.ts", "utf8");

  assertIncludes(uploadRoute, 'runtime = "nodejs"', "upload route must run in Node");
  assertIncludes(uploadRoute, "createIngestionJob", "upload route must enqueue ingestion");
  assertIncludes(uploadRoute, "HOABUD_INGESTION_MODE", "upload route must support async mode");
  assertIncludes(jobRoute, 'runtime = "nodejs"', "job route must run in Node");
  assertIncludes(normalizedJobRoute, "authorization", "job route must check authorization header");
  assertIncludes(jobRoute, "Bearer", "job route must require bearer auth");
  assertIncludes(jobRoute, "processNextIngestionJob", "job route must process queued work");
  assertIncludes(chatRoute, "text/event-stream", "chat route must stream SSE");
  assertIncludes(chatRoute, "retrievePropertyChunks", "chat route must use retrieval");
  assertIncludes(webhookRoute, "constructEvent", "Stripe webhook must verify signatures");
  assertIncludes(webhookRoute, "billing_customers", "Stripe webhook must sync billing state");
  assertIncludes(checkoutRoute, "orgId", "checkout must be organization scoped");
  assertIncludes(portalRoute, "billingPortal.sessions.create", "billing portal route must exist");
  assertIncludes(proxy, '"/dashboard/:path*"', "dashboard routes must be protected");
  assertIncludes(proxy, 'pathname = "/login"', "unauthenticated dashboard users must redirect to login");
}

function testWorkerInvariants() {
  const queueWorker = readFileSync("workers/run_queue.py", "utf8");
  const ingestWorker = readFileSync("workers/ingest_document.py", "utf8");

  assertIncludes(
    queueWorker,
    "claim_document_ingestion_job",
    "queue worker must claim jobs atomically"
  );
  assertIncludes(queueWorker, "/storage/v1/object/", "queue worker must download Storage objects");
  assertIncludes(queueWorker, "SUPABASE_SERVICE_ROLE_KEY", "queue worker needs private Storage access");
  assertIncludes(queueWorker, "mark_job_succeeded", "queue worker must mark succeeded jobs");
  assertIncludes(queueWorker, "mark_job_failed", "queue worker must mark failed jobs");
  assertIncludes(ingestWorker, "PDFReader", "ingestion worker must use LlamaIndex PDFReader");
  assertIncludes(ingestWorker, "SentenceSplitter", "ingestion worker must use LlamaIndex chunking");
  assertIncludes(ingestWorker, "OpenAIEmbedding", "ingestion worker must use LlamaIndex embeddings");
}

const chunkCount = testChunking();
const migrationStats = testSupabaseMigrations();
testEnvExample();
testRouteInvariants();
testWorkerInvariants();

console.log(
  `ok - tests passed (${chunkCount} chunks, ${migrationStats.tables} tables, ${migrationStats.files} migrations)`
);
