-- Citation accuracy feedback loop ("Was this page highlight accurate?").
-- Stores thumbs up/down ratings and optional quick reasons scoped per org/property/user.

create table public.citation_feedback (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating text not null check (rating in ('up', 'down')),
  reason text check (reason is null or char_length(reason) <= 200),
  document_name text check (document_name is null or char_length(document_name) <= 260),
  page_number integer check (page_number is null or page_number > 0),
  created_at timestamptz not null default now()
);

create index citation_feedback_property_created_idx
  on public.citation_feedback(property_id, created_at desc);

create index citation_feedback_org_user_idx
  on public.citation_feedback(org_id, user_id);

alter table public.citation_feedback enable row level security;

create policy "Members can read their own citation feedback"
on public.citation_feedback
for select
to authenticated
using (
  public.is_org_member(org_id)
  and (select auth.uid()) = user_id
);

create policy "Members can create citation feedback"
on public.citation_feedback
for insert
to authenticated
with check (
  public.is_org_member(org_id)
  and (select auth.uid()) = user_id
  and exists (
    select 1
    from public.properties p
    where p.id = citation_feedback.property_id
      and p.org_id = citation_feedback.org_id
  )
);

grant select, insert on public.citation_feedback to authenticated;
