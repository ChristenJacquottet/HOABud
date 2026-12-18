-- Moat Layer: "One Vault, Two Strict Doors"
-- Adds resident-portal publishing flags on documents, portal/inbound settings on
-- properties, homeowner inquiry triage inbox, anonymous portal analytics logs,
-- and strict RPCs for resident retrieval and service-role inbox drafting.

alter table public.documents
  add column if not exists published_for_residents boolean not null default false;

create index if not exists documents_property_resident_ready_idx
  on public.documents(property_id)
  where status = 'ready' and published_for_residents = true;

alter table public.properties
  add column if not exists resident_portal_enabled boolean not null default false,
  add column if not exists resident_portal_slug text unique
    check (
      resident_portal_slug is null
      or (
        char_length(resident_portal_slug) between 3 and 64
        and resident_portal_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
      )
    ),
  add column if not exists resident_portal_passcode_hash text,
  add column if not exists resident_portal_brand_color text
    check (
      resident_portal_brand_color is null
      or resident_portal_brand_color ~ '^#[0-9a-fA-F]{6}$'
    ),
  add column if not exists resident_portal_welcome text
    check (resident_portal_welcome is null or char_length(resident_portal_welcome) <= 500),
  add column if not exists resident_portal_show_branding boolean not null default true,
  add column if not exists inbound_email_token text unique;

-- Keep portal passcode hashes and inbound webhook tokens inaccessible to direct authenticated PostgREST reads.
revoke select on public.properties from authenticated;
grant select (
  id,
  org_id,
  name,
  location,
  contact_email,
  status,
  created_by,
  created_at,
  updated_at,
  resident_portal_enabled,
  resident_portal_slug,
  resident_portal_brand_color,
  resident_portal_welcome,
  resident_portal_show_branding
) on public.properties to authenticated;

create table public.resident_inquiries (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  channel text not null check (channel in ('portal', 'email', 'sms', 'manual')),
  sender_name text,
  sender_contact text,
  subject text,
  question text not null,
  status text not null default 'new' check (status in ('new', 'draft_ready', 'approved', 'sent', 'dismissed')),
  ai_draft_subject text,
  ai_draft_body text,
  ai_citations jsonb not null default '[]'::jsonb,
  reviewed_by uuid references auth.users(id) on delete set null,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index resident_inquiries_property_status_created_idx
  on public.resident_inquiries(property_id, status, created_at desc);

create index resident_inquiries_org_created_idx
  on public.resident_inquiries(org_id, created_at desc);

create or replace function public.prevent_inquiry_scope_or_sent_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.org_id is distinct from old.org_id
     or new.property_id is distinct from old.property_id then
    raise exception 'Cannot change org_id or property_id on resident_inquiries';
  end if;

  if old.status = 'sent' and new.status is distinct from 'sent' then
    raise exception 'Cannot change status away from sent on resident_inquiries';
  end if;

  return new;
end;
$$;

revoke all on function public.prevent_inquiry_scope_or_sent_mutation() from public;

create trigger resident_inquiries_set_updated_at
before update on public.resident_inquiries
for each row execute function public.set_updated_at();

create trigger resident_inquiries_prevent_scope_or_sent_mutation
before update on public.resident_inquiries
for each row execute function public.prevent_inquiry_scope_or_sent_mutation();

alter table public.resident_inquiries enable row level security;

create policy "Members can read resident inquiries"
on public.resident_inquiries
for select
to authenticated
using (public.is_org_member(org_id));

create policy "Members can create resident inquiries"
on public.resident_inquiries
for insert
to authenticated
with check (
  public.is_org_member(org_id)
  and exists (
    select 1
    from public.properties p
    where p.id = resident_inquiries.property_id
      and p.org_id = resident_inquiries.org_id
  )
);

create policy "Owners and admins can update resident inquiries"
on public.resident_inquiries
for update
to authenticated
using (public.has_org_role(org_id, array['owner', 'admin']))
with check (
  public.has_org_role(org_id, array['owner', 'admin'])
  and exists (
    select 1
    from public.properties p
    where p.id = resident_inquiries.property_id
      and p.org_id = resident_inquiries.org_id
  )
);

create policy "Owners and admins can delete resident inquiries"
on public.resident_inquiries
for delete
to authenticated
using (public.has_org_role(org_id, array['owner', 'admin']));

grant select, insert, update, delete on public.resident_inquiries to authenticated;

create table public.resident_portal_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  question_summary text not null,
  answered boolean not null default false,
  cited_documents jsonb not null default '[]'::jsonb,
  escalated boolean not null default false,
  created_at timestamptz not null default now()
);

create index resident_portal_logs_property_created_idx
  on public.resident_portal_logs(property_id, created_at desc);

create index resident_portal_logs_org_created_idx
  on public.resident_portal_logs(org_id, created_at desc);

alter table public.resident_portal_logs enable row level security;

create policy "Members can read resident portal logs"
on public.resident_portal_logs
for select
to authenticated
using (public.is_org_member(org_id));

grant select on public.resident_portal_logs to authenticated;

-- Strict resident door: only callable by service_role and only returns chunks
-- from ready documents explicitly published for residents on an enabled portal.
create or replace function public.match_resident_document_chunks(
  query_embedding extensions.vector(1536),
  query_text text,
  target_property_id uuid,
  match_count integer default 6,
  min_similarity double precision default 0.2
)
returns table (
  id uuid,
  document_id uuid,
  document_name text,
  doc_type text,
  effective_date date,
  chunk_index integer,
  content text,
  page_start integer,
  page_end integer,
  similarity double precision
)
language sql
stable
set search_path = ''
as $$
  with vector_candidates as (
    select
      dc.id,
      row_number() over (
        order by dc.embedding operator(extensions.<=>) query_embedding
      ) as v_rank
    from public.document_chunks dc
    join public.documents d on d.id = dc.document_id and d.org_id = dc.org_id
    join public.properties p on p.id = d.property_id and p.org_id = d.org_id
    where dc.property_id = target_property_id
      and d.property_id = target_property_id
      and d.status = 'ready'
      and d.published_for_residents = true
      and p.resident_portal_enabled = true
      and p.status <> 'archived'
      and 1 - (dc.embedding operator(extensions.<=>) query_embedding) >= coalesce(min_similarity, 0.2)
    order by dc.embedding operator(extensions.<=>) query_embedding
    limit least(greatest(coalesce(match_count, 6), 1), 20) * 4
  ),
  fts_candidates as (
    select
      dc.id,
      row_number() over (
        order by ts_rank_cd(dc.search_tsv, websearch_to_tsquery('english', coalesce(query_text, ''))) desc,
                 dc.embedding operator(extensions.<=>) query_embedding
      ) as t_rank
    from public.document_chunks dc
    join public.documents d on d.id = dc.document_id and d.org_id = dc.org_id
    join public.properties p on p.id = d.property_id and p.org_id = d.org_id
    where dc.property_id = target_property_id
      and d.property_id = target_property_id
      and d.status = 'ready'
      and d.published_for_residents = true
      and p.resident_portal_enabled = true
      and p.status <> 'archived'
      and nullif(btrim(coalesce(query_text, '')), '') is not null
      and dc.search_tsv @@ websearch_to_tsquery('english', coalesce(query_text, ''))
    order by ts_rank_cd(dc.search_tsv, websearch_to_tsquery('english', coalesce(query_text, ''))) desc,
             dc.embedding operator(extensions.<=>) query_embedding
    limit least(greatest(coalesce(match_count, 6), 1), 20) * 4
  ),
  fused as (
    select
      coalesce(vc.id, fc.id) as id,
      coalesce(1.0::double precision / (60 + vc.v_rank), 0.0::double precision)
        + coalesce(1.0::double precision / (60 + fc.t_rank), 0.0::double precision) as rrf_score
    from vector_candidates vc
    full outer join fts_candidates fc on fc.id = vc.id
  )
  select
    dc.id,
    dc.document_id,
    d.name as document_name,
    d.doc_type,
    d.effective_date,
    dc.chunk_index,
    dc.content,
    dc.page_start,
    dc.page_end,
    1 - (dc.embedding operator(extensions.<=>) query_embedding) as similarity
  from fused
  join public.document_chunks dc on dc.id = fused.id
  join public.documents d on d.id = dc.document_id and d.org_id = dc.org_id
  join public.properties p on p.id = d.property_id and p.org_id = d.org_id
  where dc.property_id = target_property_id
    and d.property_id = target_property_id
    and d.status = 'ready'
    and d.published_for_residents = true
    and p.resident_portal_enabled = true
    and p.status <> 'archived'
  order by fused.rrf_score desc, similarity desc
  limit least(greatest(coalesce(match_count, 6), 1), 20);
$$;

revoke all on function public.match_resident_document_chunks(extensions.vector(1536), text, uuid, integer, double precision) from public, anon, authenticated;
grant execute on function public.match_resident_document_chunks(extensions.vector(1536), text, uuid, integer, double precision) to service_role;

-- Service-role-only hybrid search scoped by explicit org_id and property_id so
-- inbound webhooks and escalations (where auth.uid() is null) can draft
-- manager-reviewed replies from the property's ready governing documents.
create or replace function public.match_property_document_chunks_admin(
  query_embedding extensions.vector(1536),
  query_text text,
  target_org_id uuid,
  target_property_id uuid,
  match_count integer default 8,
  min_similarity double precision default 0.15
)
returns table (
  id uuid,
  document_id uuid,
  document_name text,
  doc_type text,
  effective_date date,
  chunk_index integer,
  content text,
  page_start integer,
  page_end integer,
  similarity double precision
)
language sql
stable
set search_path = ''
as $$
  with vector_candidates as (
    select
      dc.id,
      row_number() over (
        order by dc.embedding operator(extensions.<=>) query_embedding
      ) as v_rank
    from public.document_chunks dc
    join public.documents d on d.id = dc.document_id and d.org_id = dc.org_id
    where dc.org_id = target_org_id
      and dc.property_id = target_property_id
      and d.org_id = target_org_id
      and d.property_id = target_property_id
      and d.status = 'ready'
      and 1 - (dc.embedding operator(extensions.<=>) query_embedding) >= coalesce(min_similarity, 0.15)
    order by dc.embedding operator(extensions.<=>) query_embedding
    limit least(greatest(coalesce(match_count, 8), 1), 20) * 4
  ),
  fts_candidates as (
    select
      dc.id,
      row_number() over (
        order by ts_rank_cd(dc.search_tsv, websearch_to_tsquery('english', coalesce(query_text, ''))) desc,
                 dc.embedding operator(extensions.<=>) query_embedding
      ) as t_rank
    from public.document_chunks dc
    join public.documents d on d.id = dc.document_id and d.org_id = dc.org_id
    where dc.org_id = target_org_id
      and dc.property_id = target_property_id
      and d.org_id = target_org_id
      and d.property_id = target_property_id
      and d.status = 'ready'
      and nullif(btrim(coalesce(query_text, '')), '') is not null
      and dc.search_tsv @@ websearch_to_tsquery('english', coalesce(query_text, ''))
    order by ts_rank_cd(dc.search_tsv, websearch_to_tsquery('english', coalesce(query_text, ''))) desc,
             dc.embedding operator(extensions.<=>) query_embedding
    limit least(greatest(coalesce(match_count, 8), 1), 20) * 4
  ),
  fused as (
    select
      coalesce(vc.id, fc.id) as id,
      coalesce(1.0::double precision / (60 + vc.v_rank), 0.0::double precision)
        + coalesce(1.0::double precision / (60 + fc.t_rank), 0.0::double precision) as rrf_score
    from vector_candidates vc
    full outer join fts_candidates fc on fc.id = vc.id
  )
  select
    dc.id,
    dc.document_id,
    d.name as document_name,
    d.doc_type,
    d.effective_date,
    dc.chunk_index,
    dc.content,
    dc.page_start,
    dc.page_end,
    1 - (dc.embedding operator(extensions.<=>) query_embedding) as similarity
  from fused
  join public.document_chunks dc on dc.id = fused.id
  join public.documents d on d.id = dc.document_id and d.org_id = dc.org_id
  where dc.org_id = target_org_id
    and dc.property_id = target_property_id
    and d.org_id = target_org_id
    and d.property_id = target_property_id
    and d.status = 'ready'
  order by fused.rrf_score desc, similarity desc
  limit least(greatest(coalesce(match_count, 8), 1), 20);
$$;

revoke all on function public.match_property_document_chunks_admin(extensions.vector(1536), text, uuid, uuid, integer, double precision) from public, anon, authenticated;
grant execute on function public.match_property_document_chunks_admin(extensions.vector(1536), text, uuid, uuid, integer, double precision) to service_role;
