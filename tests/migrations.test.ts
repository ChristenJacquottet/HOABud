/** Static safety checks over the SQL migrations (no database required). */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const dir = "supabase/migrations";
const sql = readdirSync(dir)
  .filter((file) => file.endsWith(".sql"))
  .sort()
  .map((file) => readFileSync(join(dir, file), "utf8"))
  .join("\n")
  .toLowerCase();

const tables = [...sql.matchAll(/create\s+table\s+public\.([a-z0-9_]+)/g)].map((match) => match[1]);
const policies = [...sql.matchAll(/create\s+policy[\s\S]*?;/g)].map((match) => match[0]);

test("every public table enables row level security", () => {
  assert.ok(tables.length >= 13);
  for (const table of tables) {
    assert.ok(sql.includes(`alter table public.${table} enable row level security`), `${table} needs RLS`);
  }
});

test("policies target authenticated users and updates have WITH CHECK", () => {
  for (const policy of policies) {
    assert.match(policy, /to\s+authenticated/);
    if (/\bfor\s+update\b/.test(policy)) assert.match(policy, /with\s+check/);
  }
});

test("no RLS bypasses or user-editable authorization inputs", () => {
  assert.doesNotMatch(sql, /security\s+definer/, "functions must not bypass RLS");
  assert.doesNotMatch(sql, /auth\.role\s*\(/, "auth.role() is deprecated");
  assert.doesNotMatch(sql, /(raw_)?user_meta_data/, "authorization must not use user-editable metadata");
});

test("vector operators are schema-qualified (search_path is empty in functions)", () => {
  assert.doesNotMatch(sql, /embedding\s+<=>/, "use operator(extensions.<=>) inside functions");
});

test("queue RPCs are service-role only", () => {
  for (const fn of [
    "claim_document_ingestion_job(text, uuid, integer)",
    "complete_document_ingestion_job(uuid, integer, jsonb)",
    "fail_document_ingestion_job(uuid, text, boolean)"
  ]) {
    assert.ok(sql.includes(`grant execute on function public.${fn} to service_role`), `${fn} grant`);
    assert.ok(sql.includes(`revoke all on function public.${fn} from public, anon, authenticated`), `${fn} revoke`);
  }
});

test("retrieval enforces membership and the pgvector size matches the embedding model", () => {
  assert.ok(sql.includes("and public.is_org_member(dc.org_id)"));
  assert.ok(sql.includes("embedding extensions.vector(1536)"));
});
