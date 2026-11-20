create table public.document_ingestion_jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'running', 'succeeded', 'failed')),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 3 check (max_attempts > 0),
  locked_by text,
  locked_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index document_ingestion_jobs_active_document_idx
  on public.document_ingestion_jobs(document_id)
  where status in ('pending', 'running');
create index document_ingestion_jobs_claim_idx
  on public.document_ingestion_jobs(status, created_at)
  where status in ('pending', 'failed');
create index document_ingestion_jobs_property_idx
  on public.document_ingestion_jobs(property_id, created_at desc);

create trigger document_ingestion_jobs_set_updated_at
before update on public.document_ingestion_jobs
for each row execute function public.set_updated_at();

alter table public.document_ingestion_jobs enable row level security;

create policy "Members can read ingestion jobs"
on public.document_ingestion_jobs
for select
to authenticated
using (public.is_org_member(org_id));

grant select on public.document_ingestion_jobs to authenticated;
grant select, insert, update on public.document_ingestion_jobs to service_role;

create or replace function public.claim_document_ingestion_job(worker_id text)
returns table (
  id uuid,
  org_id uuid,
  property_id uuid,
  document_id uuid,
  document_name text,
  storage_path text,
  attempts integer
)
language sql
set search_path = ''
as $$
  with next_job as (
    select j.id
    from public.document_ingestion_jobs j
    join public.documents d on d.id = j.document_id
    where
      d.status = 'processing'
      and (
        j.status = 'pending'
        or (
          j.status = 'failed'
          and j.attempts < j.max_attempts
        )
      )
    order by j.created_at asc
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
    returning
      j.id,
      j.org_id,
      j.property_id,
      j.document_id,
      j.attempts
  )
  select
    c.id,
    c.org_id,
    c.property_id,
    c.document_id,
    d.name as document_name,
    d.storage_path,
    c.attempts
  from claimed c
  join public.documents d on d.id = c.document_id;
$$;

revoke all on function public.claim_document_ingestion_job(text) from public;
grant execute on function public.claim_document_ingestion_job(text) to service_role;
