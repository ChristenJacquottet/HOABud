create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique check (email = lower(email) and position('@' in email) > 1),
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.membership_invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  email text not null check (email = lower(email) and position('@' in email) > 1),
  role text not null check (role in ('admin', 'member')),
  invited_by uuid references auth.users(id) on delete set null,
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (accepted_at is null or revoked_at is null)
);

create index profiles_email_idx on public.profiles(email);
create index membership_invitations_email_idx
  on public.membership_invitations(email)
  where accepted_at is null and revoked_at is null;
create index membership_invitations_org_pending_idx
  on public.membership_invitations(org_id, created_at desc)
  where accepted_at is null and revoked_at is null;
create unique index membership_invitations_one_pending_per_org_email_idx
  on public.membership_invitations(org_id, email)
  where accepted_at is null and revoked_at is null;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger membership_invitations_set_updated_at
before update on public.membership_invitations
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.membership_invitations enable row level security;

create policy "Users can read their own profile"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

create policy "Users can create their own profile"
on public.profiles
for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Owners and admins can read invitations"
on public.membership_invitations
for select
to authenticated
using (public.has_org_role(org_id, array['owner', 'admin']));

create policy "Invited users can read their invitations"
on public.membership_invitations
for select
to authenticated
using (
  accepted_at is null
  and revoked_at is null
  and expires_at > now()
  and email = (
    select p.email
    from public.profiles p
    where p.id = (select auth.uid())
  )
);

create policy "Owners and admins can create invitations"
on public.membership_invitations
for insert
to authenticated
with check (public.has_org_role(org_id, array['owner', 'admin']));

create policy "Owners and admins can update invitations"
on public.membership_invitations
for update
to authenticated
using (public.has_org_role(org_id, array['owner', 'admin']))
with check (public.has_org_role(org_id, array['owner', 'admin']));

grant select, insert, update on
  public.profiles,
  public.membership_invitations
to authenticated;
