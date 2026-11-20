/**
 * Integration tests against a local Supabase stack (`npx supabase start`).
 * Run with `npm run test:db`, which reads .env.local. To protect real
 * projects, the .env.local fallback only applies to localhost URLs; set
 * SUPABASE_TEST_URL / SUPABASE_TEST_SECRET_KEY / SUPABASE_TEST_PUBLISHABLE_KEY
 * explicitly to target anything else.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const localUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const useLocalEnv =
  process.env.HOABUD_DB_TESTS === "1" && Boolean(localUrl && /^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(localUrl));

const url = process.env.SUPABASE_TEST_URL ?? (useLocalEnv ? localUrl : undefined);
const secretKey = process.env.SUPABASE_TEST_SECRET_KEY ?? (useLocalEnv ? process.env.SUPABASE_SERVICE_ROLE_KEY : undefined);
const publishableKey =
  process.env.SUPABASE_TEST_PUBLISHABLE_KEY ?? (useLocalEnv ? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY : undefined);
const enabled = Boolean(url && secretKey && publishableKey);

describe("ingestion queue and tenant isolation", { skip: !enabled && "local Supabase not configured" }, () => {
  let admin: SupabaseClient;
  const ids = { org: randomUUID(), otherOrg: randomUUID(), property: randomUUID(), document: randomUUID() };
  const users: string[] = [];

  async function claim(jobId?: string, lockTimeoutSeconds = 900) {
    const { data, error } = await admin.rpc("claim_document_ingestion_job", {
      worker_id: "test",
      target_job_id: jobId ?? null,
      lock_timeout_seconds: lockTimeoutSeconds
    });
    assert.ifError(error);
    return data?.[0] ?? null;
  }

  async function job(id: string) {
    const { data } = await admin.from("document_ingestion_jobs").select("*").eq("id", id).single();
    return data;
  }

  before(async () => {
    admin = createClient(url!, secretKey!, { auth: { persistSession: false } });
    await admin.from("organizations").insert([
      { id: ids.org, name: "Queue Test Org", slug: `queue-test-${ids.org.slice(0, 8)}` },
      { id: ids.otherOrg, name: "Other Org", slug: `other-${ids.otherOrg.slice(0, 8)}` }
    ]);
    await admin.from("properties").insert({ id: ids.property, org_id: ids.org, name: "Queue Test HOA" });
    await admin.from("documents").insert({
      id: ids.document,
      org_id: ids.org,
      property_id: ids.property,
      name: "rules.pdf",
      storage_path: `${ids.org}/${ids.property}/${ids.document}/rules.pdf`,
      status: "processing"
    });
  });

  after(async () => {
    if (!admin) return;
    await admin.from("organizations").delete().in("id", [ids.org, ids.otherOrg]);
    for (const id of users) await admin.auth.admin.deleteUser(id);
  });

  test("retries with backoff, recovers stale locks, then fails permanently", async () => {
    const { data: inserted, error } = await admin
      .from("document_ingestion_jobs")
      .insert({ org_id: ids.org, property_id: ids.property, document_id: ids.document })
      .select("id")
      .single();
    assert.ifError(error);
    const jobId = inserted!.id as string;

    const first = await claim(jobId);
    assert.equal(first?.attempts, 1);
    assert.equal(await claim(jobId), null, "a running job with a fresh lock cannot be claimed twice");

    const { data: willRetry } = await admin.rpc("fail_document_ingestion_job", {
      target_job_id: jobId,
      failure_message: "temporary failure"
    });
    assert.equal(willRetry, true);
    const afterFailure = await job(jobId);
    assert.equal(afterFailure.status, "pending");
    assert.ok(new Date(afterFailure.run_after).getTime() > Date.now(), "retry is delayed by backoff");
    assert.equal(await claim(jobId), null, "a backed-off job is not due yet");

    await admin.from("document_ingestion_jobs").update({ run_after: new Date(Date.now() - 1000).toISOString() }).eq("id", jobId);
    assert.equal((await claim(jobId))?.attempts, 2);

    // Simulate a worker that died mid-run: the lock goes stale and the job is reclaimed.
    await admin
      .from("document_ingestion_jobs")
      .update({ locked_at: new Date(Date.now() - 60 * 60 * 1000).toISOString() })
      .eq("id", jobId);
    assert.equal((await claim(jobId))?.attempts, 3);

    const { data: retryAgain } = await admin.rpc("fail_document_ingestion_job", {
      target_job_id: jobId,
      failure_message: "still broken"
    });
    assert.equal(retryAgain, false, "max_attempts reached");
    assert.equal((await job(jobId)).status, "failed");

    const { data: document } = await admin.from("documents").select("status, error_message").eq("id", ids.document).single();
    assert.equal(document?.status, "error");
    assert.equal(document?.error_message, "still broken");
  });

  test("a job that dies on its last attempt is expired, not reclaimed forever", async () => {
    await admin.from("documents").update({ status: "processing", error_message: null }).eq("id", ids.document);
    const { data: inserted } = await admin
      .from("document_ingestion_jobs")
      .insert({
        org_id: ids.org,
        property_id: ids.property,
        document_id: ids.document,
        status: "running",
        attempts: 3,
        locked_at: new Date(Date.now() - 60 * 60 * 1000).toISOString()
      })
      .select("id")
      .single();

    assert.equal(await claim(inserted!.id), null, "exhausted stale jobs are not reclaimed");
    const { data: expired } = await admin.rpc("expire_stale_ingestion_jobs", {});
    assert.ok((expired as number) >= 1);
    assert.equal((await job(inserted!.id)).status, "failed");
    const { data: document } = await admin.from("documents").select("status").eq("id", ids.document).single();
    assert.equal(document?.status, "error");
  });

  test("complete marks the document ready with its chunk count", async () => {
    await admin.from("documents").update({ status: "processing", error_message: null }).eq("id", ids.document);
    const { data: inserted } = await admin
      .from("document_ingestion_jobs")
      .insert({ org_id: ids.org, property_id: ids.property, document_id: ids.document })
      .select("id")
      .single();
    await claim(inserted!.id);
    const { error } = await admin.rpc("complete_document_ingestion_job", {
      target_job_id: inserted!.id,
      final_chunk_count: 7,
      document_metadata: { ocr_pages: 2 }
    });
    assert.ifError(error);
    const { data: document } = await admin.from("documents").select("status, chunk_count, metadata").eq("id", ids.document).single();
    assert.equal(document?.status, "ready");
    assert.equal(document?.chunk_count, 7);
    assert.equal((document?.metadata as { ocr_pages?: number }).ocr_pages, 2);
  });

  test("users cannot read another organization's data or call queue RPCs", async () => {
    const email = `outsider-${randomUUID().slice(0, 8)}@example.com`;
    const password = "outsider-password-123";
    const { data: created, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    assert.ifError(error);
    users.push(created.user!.id);
    await admin.from("memberships").insert({ org_id: ids.otherOrg, user_id: created.user!.id, role: "owner" });

    const outsider = createClient(url!, publishableKey!, { auth: { persistSession: false } });
    const { error: signInError } = await outsider.auth.signInWithPassword({ email, password });
    assert.ifError(signInError);

    for (const table of ["properties", "documents", "document_ingestion_jobs", "conversations"]) {
      const { data } = await outsider.from(table).select("id").eq("org_id", ids.org);
      assert.deepEqual(data, [], `${table} must be invisible to other tenants`);
    }

    const { error: rpcError } = await outsider.rpc("claim_document_ingestion_job", { worker_id: "evil" });
    assert.ok(rpcError, "authenticated users must not be able to claim jobs");
  });
});
