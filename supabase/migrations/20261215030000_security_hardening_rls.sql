-- Security hardening:
-- 1. Make organizations.created_at immutable so owners/admins cannot reset their trial clock.
-- 2. Scope conversations and messages RLS policies to the conversation owner,
--    matching application-level privacy in app/(app)/chat and lib/app/chat.ts.

create or replace function public.prevent_org_created_at_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.created_at is distinct from old.created_at then
    raise exception 'organizations.created_at is immutable';
  end if;
  return new;
end;
$$;

drop trigger if exists organizations_immutable_created_at on public.organizations;
create trigger organizations_immutable_created_at
before update on public.organizations
for each row
execute function public.prevent_org_created_at_change();

drop policy if exists "Members can read conversations" on public.conversations;
create policy "Members can read their own conversations"
on public.conversations
for select
to authenticated
using (public.is_org_member(org_id) and (select auth.uid()) = user_id);

drop policy if exists "Members can update their conversations" on public.conversations;
create policy "Members can update their own conversations"
on public.conversations
for update
to authenticated
using (public.is_org_member(org_id) and (select auth.uid()) = user_id)
with check (public.is_org_member(org_id) and (select auth.uid()) = user_id);

drop policy if exists "Members can read messages" on public.messages;
create policy "Members can read messages in their own conversations"
on public.messages
for select
to authenticated
using (
  public.is_org_member(org_id)
  and exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and c.user_id = (select auth.uid())
  )
);

drop policy if exists "Members can create messages" on public.messages;
create policy "Members can create messages in their own conversations"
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
