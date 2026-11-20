create extension if not exists pgcrypto with schema extensions;
create extension if not exists vector with schema extensions;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 140),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.memberships (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 160),
  location text,
  contact_email text,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  uploaded_by uuid references auth.users(id) on delete set null,
  name text not null,
  storage_path text not null unique,
  mime_type text not null default 'application/pdf',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  status text not null default 'uploaded' check (status in ('uploaded', 'processing', 'ready', 'error')),
  chunk_count integer not null default 0 check (chunk_count >= 0),
  error_message text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null,
  page_start integer,
  page_end integer,
  token_count integer not null default 0 check (token_count >= 0),
  embedding extensions.vector(1536) not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('system', 'user', 'assistant')),
  content text not null,
  citations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid references public.properties(id) on delete cascade,
  question text not null,
  answer text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.billing_customers (
  org_id uuid primary key references public.organizations(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  stripe_price_id text,
  status text not null default 'trialing',
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.billing_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'stripe',
  event_id text not null unique,
  event_type text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index memberships_user_id_idx on public.memberships(user_id);
create index memberships_org_role_idx on public.memberships(org_id, role);
create index properties_org_id_idx on public.properties(org_id);
create index documents_property_status_idx on public.documents(property_id, status);
create index document_chunks_property_idx on public.document_chunks(property_id, document_id);
create index document_chunks_embedding_idx
  on public.document_chunks
  using hnsw (embedding extensions.vector_cosine_ops);
create index conversations_property_user_idx on public.conversations(property_id, user_id);
create index messages_conversation_created_idx on public.messages(conversation_id, created_at);
create index faqs_property_idx on public.faqs(property_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public;

create trigger organizations_set_updated_at
before update on public.organizations
for each row execute function public.set_updated_at();

create trigger properties_set_updated_at
before update on public.properties
for each row execute function public.set_updated_at();

create trigger documents_set_updated_at
before update on public.documents
for each row execute function public.set_updated_at();

create trigger conversations_set_updated_at
before update on public.conversations
for each row execute function public.set_updated_at();

create trigger faqs_set_updated_at
before update on public.faqs
for each row execute function public.set_updated_at();

create trigger billing_customers_set_updated_at
before update on public.billing_customers
for each row execute function public.set_updated_at();

create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.org_id = target_org_id
      and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_org_role(target_org_id uuid, allowed_roles text[])
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.org_id = target_org_id
      and m.user_id = (select auth.uid())
      and m.role = any(allowed_roles)
  );
$$;

grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.has_org_role(uuid, text[]) to authenticated;

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.properties enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.faqs enable row level security;
alter table public.billing_customers enable row level security;
alter table public.billing_events enable row level security;

create policy "Members can read their organizations"
on public.organizations
for select
to authenticated
using (public.is_org_member(id));

create policy "Owners and admins can update organizations"
on public.organizations
for update
to authenticated
using (public.has_org_role(id, array['owner', 'admin']))
with check (public.has_org_role(id, array['owner', 'admin']));

create policy "Users can read their own memberships"
on public.memberships
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Members can read properties"
on public.properties
for select
to authenticated
using (public.is_org_member(org_id));

create policy "Owners and admins can create properties"
on public.properties
for insert
to authenticated
with check (public.has_org_role(org_id, array['owner', 'admin']));

create policy "Owners and admins can update properties"
on public.properties
for update
to authenticated
using (public.has_org_role(org_id, array['owner', 'admin']))
with check (public.has_org_role(org_id, array['owner', 'admin']));

create policy "Members can read documents"
on public.documents
for select
to authenticated
using (public.is_org_member(org_id));

create policy "Owners and admins can create documents"
on public.documents
for insert
to authenticated
with check (public.has_org_role(org_id, array['owner', 'admin']));

create policy "Owners and admins can update documents"
on public.documents
for update
to authenticated
using (public.has_org_role(org_id, array['owner', 'admin']))
with check (public.has_org_role(org_id, array['owner', 'admin']));

create policy "Members can read document chunks"
on public.document_chunks
for select
to authenticated
using (public.is_org_member(org_id));

create policy "Members can read conversations"
on public.conversations
for select
to authenticated
using (public.is_org_member(org_id));

create policy "Members can create conversations"
on public.conversations
for insert
to authenticated
with check (public.is_org_member(org_id) and (select auth.uid()) = user_id);

create policy "Members can update their conversations"
on public.conversations
for update
to authenticated
using (public.is_org_member(org_id))
with check (public.is_org_member(org_id));

create policy "Members can read messages"
on public.messages
for select
to authenticated
using (public.is_org_member(org_id));

create policy "Members can create messages"
on public.messages
for insert
to authenticated
with check (public.is_org_member(org_id));

create policy "Members can read FAQs"
on public.faqs
for select
to authenticated
using (public.is_org_member(org_id));

create policy "Owners and admins can manage FAQs"
on public.faqs
for all
to authenticated
using (public.has_org_role(org_id, array['owner', 'admin']))
with check (public.has_org_role(org_id, array['owner', 'admin']));

create policy "Owners and admins can read billing"
on public.billing_customers
for select
to authenticated
using (public.has_org_role(org_id, array['owner', 'admin']));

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

grant execute on function public.match_document_chunks(
  extensions.vector,
  uuid,
  uuid,
  integer,
  double precision
) to authenticated;

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.organizations,
  public.memberships,
  public.properties,
  public.documents,
  public.document_chunks,
  public.conversations,
  public.messages,
  public.faqs,
  public.billing_customers,
  public.billing_events
to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'hoa-documents',
  'hoa-documents',
  false,
  20971520,
  array['application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Members can read HOA documents"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'hoa-documents'
  and public.is_org_member(((storage.foldername(name))[1])::uuid)
);

create policy "Owners and admins can upload HOA documents"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'hoa-documents'
  and public.has_org_role(((storage.foldername(name))[1])::uuid, array['owner', 'admin'])
);

create policy "Owners and admins can update HOA documents"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'hoa-documents'
  and public.has_org_role(((storage.foldername(name))[1])::uuid, array['owner', 'admin'])
)
with check (
  bucket_id = 'hoa-documents'
  and public.has_org_role(((storage.foldername(name))[1])::uuid, array['owner', 'admin'])
);

create policy "Owners and admins can delete HOA documents"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'hoa-documents'
  and public.has_org_role(((storage.foldername(name))[1])::uuid, array['owner', 'admin'])
);
