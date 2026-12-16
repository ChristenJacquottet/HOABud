create table public.document_pages (
  document_id uuid not null references public.documents(id) on delete cascade,
  page_number integer not null check (page_number >= 1),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  source text not null check (source in ('text_layer', 'ocr')),
  lines jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  primary key (document_id, page_number)
);

create index document_pages_org_doc_idx on public.document_pages(org_id, document_id);

alter table public.document_pages enable row level security;

create policy "Members can read document pages"
on public.document_pages
for select
to authenticated
using (public.is_org_member(org_id));

grant select on public.document_pages to authenticated;
