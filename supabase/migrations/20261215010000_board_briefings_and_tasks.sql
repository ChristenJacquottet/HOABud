-- Board briefings ("Saved for the board") and community follow-up checklist ("Still to check").

create table public.saved_answers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 240),
  answer_markdown text not null check (char_length(btrim(answer_markdown)) >= 1),
  citations jsonb not null default '[]'::jsonb,
  note text,
  created_at timestamptz not null default now()
);

create table public.community_tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 240),
  source_url text,
  source_label text,
  status text not null default 'open' check (status in ('open', 'done')),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index saved_answers_property_created_idx
  on public.saved_answers(property_id, created_at desc);
create index saved_answers_org_id_idx
  on public.saved_answers(org_id);
create index community_tasks_property_status_created_idx
  on public.community_tasks(property_id, status, created_at desc);
create index community_tasks_org_id_idx
  on public.community_tasks(org_id);

alter table public.saved_answers enable row level security;
alter table public.community_tasks enable row level security;

create policy "Members can read saved answers"
on public.saved_answers
for select
to authenticated
using (public.is_org_member(org_id));

create policy "Members can create saved answers"
on public.saved_answers
for insert
to authenticated
with check (
  public.is_org_member(org_id)
  and (select auth.uid()) = created_by
  and exists (
    select 1
    from public.properties p
    where p.id = saved_answers.property_id
      and p.org_id = saved_answers.org_id
  )
);

create policy "Members can update saved answers"
on public.saved_answers
for update
to authenticated
using (public.is_org_member(org_id))
with check (
  public.is_org_member(org_id)
  and exists (
    select 1
    from public.properties p
    where p.id = saved_answers.property_id
      and p.org_id = saved_answers.org_id
  )
);

create policy "Members can delete saved answers"
on public.saved_answers
for delete
to authenticated
using (public.is_org_member(org_id));

create policy "Members can read community tasks"
on public.community_tasks
for select
to authenticated
using (public.is_org_member(org_id));

create policy "Members can create community tasks"
on public.community_tasks
for insert
to authenticated
with check (
  public.is_org_member(org_id)
  and (select auth.uid()) = created_by
  and exists (
    select 1
    from public.properties p
    where p.id = community_tasks.property_id
      and p.org_id = community_tasks.org_id
  )
);

create policy "Members can update community tasks"
on public.community_tasks
for update
to authenticated
using (public.is_org_member(org_id))
with check (
  public.is_org_member(org_id)
  and exists (
    select 1
    from public.properties p
    where p.id = community_tasks.property_id
      and p.org_id = community_tasks.org_id
  )
);

create policy "Members can delete community tasks"
on public.community_tasks
for delete
to authenticated
using (public.is_org_member(org_id));

grant select, insert, update, delete on
  public.saved_answers,
  public.community_tasks
to authenticated;
