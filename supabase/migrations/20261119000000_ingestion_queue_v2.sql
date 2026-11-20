-- Ingestion queue v2: TypeScript worker, direct-to-storage uploads,
-- automatic retries with backoff, and stale-lock recovery.

-- Documents are created before the browser uploads the PDF directly to
-- Storage, so they need a pre-upload state.
alter table public.documents drop constraint if exists documents_status_check;
alter table public.documents
  add constraint documents_status_check
  check (status in ('uploading', 'uploaded', 'processing', 'ready', 'error'));

alter table public.document_ingestion_jobs
  add column if not exists run_after timestamptz not null default now();

drop index if exists public.document_ingestion_jobs_claim_idx;
create index document_ingestion_jobs_claim_idx
  on public.document_ingestion_jobs(run_after, created_at)
  where status in ('pending', 'running');

-- Replaced by the v2 signature below.
drop function if exists public.claim_document_ingestion_job(text);

-- Claims the next runnable job (or one specific job). A job is runnable when it
-- is pending and due, or when it has been "running" longer than the lock
-- timeout (the worker that held it crashed or hit a function timeout).
create or replace function public.claim_document_ingestion_job(
  worker_id text,
  target_job_id uuid default null,
  lock_timeout_seconds integer default 900
)
returns table (
  id uuid,
  org_id uuid,
  property_id uuid,
  document_id uuid,
  document_name text,
  storage_path text,
  attempts integer,
  max_attempts integer
)
language sql
set search_path = ''
as $$
  with next_job as (
    select j.id
    from public.document_ingestion_jobs j
    where
      (target_job_id is null or j.id = target_job_id)
      and (
        (j.status = 'pending' and j.run_after <= now())
        or (
          j.status = 'running'
          and j.attempts < j.max_attempts
          and j.locked_at < now() - make_interval(secs => lock_timeout_seconds)
        )
      )
    order by j.run_after asc, j.created_at asc
    for update of j skip locked
    limit 1
  ),
  claimed as (
    update public.document_ingestion_jobs j
    set
      status = 'running',
      attempts = j.attempts + 1,
      locked_by = worker_id,
      locked_at = now(),
      started_at = coalesce(j.started_at, now()),
      error_message = null
    from next_job
    where j.id = next_job.id
    returning j.id, j.org_id, j.property_id, j.document_id, j.attempts, j.max_attempts
  )
  select
    c.id,
    c.org_id,
    c.property_id,
    c.document_id,
    d.name as document_name,
    d.storage_path,
    c.attempts,
    c.max_attempts
  from claimed c
  join public.documents d on d.id = c.document_id;
$$;

-- Fails jobs whose worker died on their final attempt (e.g. a function
-- timeout), so they are not reclaimed forever. Returns the number expired.
create or replace function public.expire_stale_ingestion_jobs(lock_timeout_seconds integer default 900)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  expired integer;
begin
  with stale as (
    update public.document_ingestion_jobs j
    set
      status = 'failed',
      completed_at = now(),
      locked_by = null,
      locked_at = null,
      error_message = coalesce(j.error_message, 'Indexing timed out on every attempt.')
    where j.status = 'running'
      and j.attempts >= j.max_attempts
      and j.locked_at < now() - make_interval(secs => lock_timeout_seconds)
    returning j.document_id, j.error_message
  )
  update public.documents d
  set status = 'error', error_message = stale.error_message
  from stale
  where d.id = stale.document_id;

  get diagnostics expired = row_count;
  return expired;
end;
$$;

-- Marks a job succeeded and the document ready in one transaction.
create or replace function public.complete_document_ingestion_job(
  target_job_id uuid,
  final_chunk_count integer,
  document_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  target_document_id uuid;
begin
  update public.document_ingestion_jobs
  set
    status = 'succeeded',
    completed_at = now(),
    locked_by = null,
    locked_at = null,
    error_message = null
  where id = target_job_id
  returning document_id into target_document_id;

  if target_document_id is null then
    raise exception 'Ingestion job % not found', target_job_id;
  end if;

  update public.documents
  set
    status = 'ready',
    chunk_count = final_chunk_count,
    error_message = null,
    metadata = metadata || coalesce(document_metadata, '{}'::jsonb)
  where id = target_document_id;
end;
$$;

-- Records a failure. Retries with exponential backoff until max_attempts is
-- reached, then marks the job failed and the document errored.
-- Returns true when the job will be retried.
create or replace function public.fail_document_ingestion_job(
  target_job_id uuid,
  failure_message text,
  retryable boolean default true
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  job record;
  will_retry boolean;
begin
  select j.id, j.document_id, j.attempts, j.max_attempts
  into job
  from public.document_ingestion_jobs j
  where j.id = target_job_id
  for update;

  if job.id is null then
    raise exception 'Ingestion job % not found', target_job_id;
  end if;

  will_retry := retryable and job.attempts < job.max_attempts;

  if will_retry then
    update public.document_ingestion_jobs
    set
      status = 'pending',
      locked_by = null,
      locked_at = null,
      error_message = failure_message,
      run_after = now() + make_interval(secs => 30 * power(2, job.attempts - 1)::integer)
    where id = job.id;
  else
    update public.document_ingestion_jobs
    set
      status = 'failed',
      completed_at = now(),
      locked_by = null,
      locked_at = null,
      error_message = failure_message
    where id = job.id;

    update public.documents
    set status = 'error', error_message = failure_message
    where id = job.document_id;
  end if;

  return will_retry;
end;
$$;

revoke all on function public.claim_document_ingestion_job(text, uuid, integer) from public, anon, authenticated;
revoke all on function public.complete_document_ingestion_job(uuid, integer, jsonb) from public, anon, authenticated;
revoke all on function public.expire_stale_ingestion_jobs(integer) from public, anon, authenticated;
revoke all on function public.fail_document_ingestion_job(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.claim_document_ingestion_job(text, uuid, integer) to service_role;
grant execute on function public.complete_document_ingestion_job(uuid, integer, jsonb) to service_role;
grant execute on function public.expire_stale_ingestion_jobs(integer) to service_role;
grant execute on function public.fail_document_ingestion_job(uuid, text, boolean) to service_role;

-- Keep conversation ordering meaningful: any new message bumps the thread.
create or replace function public.touch_conversation_from_message()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.conversations
  set updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$;

revoke all on function public.touch_conversation_from_message() from public;

create trigger messages_touch_conversation
after insert on public.messages
for each row execute function public.touch_conversation_from_message();

-- Users may only rename their own conversations.
drop policy if exists "Members can update their conversations" on public.conversations;
create policy "Members can update their conversations"
on public.conversations
for update
to authenticated
using (public.is_org_member(org_id) and (select auth.uid()) = user_id)
with check (public.is_org_member(org_id) and (select auth.uid()) = user_id);

-- Messages may only be appended to a conversation the user owns.
drop policy if exists "Members can create messages" on public.messages;
create policy "Members can create messages"
on public.messages
for insert
to authenticated
with check (
  public.is_org_member(org_id)
  and exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and c.user_id = (select auth.uid())
  )
);

create policy "Owners and admins can delete documents"
on public.documents
for delete
to authenticated
using (public.has_org_role(org_id, array['owner', 'admin']));

-- Usage metering for plan limits (questions per org per month).
create index if not exists messages_org_role_created_idx
  on public.messages(org_id, role, created_at);
create index if not exists documents_org_idx on public.documents(org_id);

-- Tenant-filtered vector search. With one HNSW index shared by every tenant,
-- a plain filtered scan can return fewer than match_count rows for small
-- properties; pgvector 0.8 iterative scans keep searching until enough rows
-- pass the WHERE clause.
create or replace function public.match_document_chunks(
  query_embedding extensions.vector(1536),
  target_org_id uuid,
  target_property_id uuid,
  match_count integer default 6,
  min_similarity double precision default 0
)
returns table (
  id uuid,
  document_id uuid,
  document_name text,
  chunk_index integer,
  content text,
  page_start integer,
  page_end integer,
  similarity double precision
)
language sql
stable
set search_path = ''
set hnsw.iterative_scan = 'relaxed_order'
as $$
  select
    dc.id,
    dc.document_id,
    d.name as document_name,
    dc.chunk_index,
    dc.content,
    dc.page_start,
    dc.page_end,
    1 - (dc.embedding operator(extensions.<=>) query_embedding) as similarity
  from public.document_chunks dc
  join public.documents d on d.id = dc.document_id
  where dc.org_id = target_org_id
    and dc.property_id = target_property_id
    and d.status = 'ready'
    and public.is_org_member(dc.org_id)
    and 1 - (dc.embedding operator(extensions.<=>) query_embedding) >= min_similarity
  order by dc.embedding operator(extensions.<=>) query_embedding
  limit least(greatest(match_count, 1), 20);
$$;

-- Full UI message parts (text, sources, tool calls) so assistant-ui can restore
-- a conversation exactly as it streamed. `content` stays as plain text.
alter table public.messages
  add column if not exists parts jsonb not null default '[]'::jsonb;
