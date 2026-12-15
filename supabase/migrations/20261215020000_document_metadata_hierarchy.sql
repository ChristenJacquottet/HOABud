-- Document hierarchy metadata: governing document type and effective date.
-- Inherits existing RLS policies on public.documents (members can read,
-- owners and admins can insert/update).

alter table public.documents
  add column if not exists doc_type text
    check (doc_type is null or doc_type in ('declaration', 'bylaws', 'rules', 'amendment', 'policy', 'minutes', 'other')),
  add column if not exists effective_date date;

create index if not exists documents_property_doc_type_idx
  on public.documents(property_id, doc_type);
