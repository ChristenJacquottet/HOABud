-- Public and authenticated data deletion request tracking for Meta Login
-- compliance and privacy requests. Writes go exclusively through the
-- validated server API route using the service role; signed-in users can
-- read only requests tied to their own auth_user_id.

create table public.data_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  email text not null,
  scope text not null check (scope in ('account', 'facebook_login', 'workspace', 'other')),
  workspace_name text,
  details text,
  auth_user_id uuid references auth.users(id) on delete set null,
  status text not null default 'received' check (status in ('received', 'in_review', 'completed', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index data_deletion_requests_email_created_idx
  on public.data_deletion_requests(email, created_at desc);

create index data_deletion_requests_auth_user_idx
  on public.data_deletion_requests(auth_user_id)
  where auth_user_id is not null;

create trigger data_deletion_requests_set_updated_at
before update on public.data_deletion_requests
for each row execute function public.set_updated_at();

alter table public.data_deletion_requests enable row level security;

create policy "Users can read their own data deletion requests"
on public.data_deletion_requests
for select
to authenticated
using ((select auth.uid()) = auth_user_id);
