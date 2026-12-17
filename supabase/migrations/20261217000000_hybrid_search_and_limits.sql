-- Hybrid search (pgvector cosine distance + English full-text search fused with RRF).
-- Inherits existing RLS on public.document_chunks and public.documents.

alter table public.document_chunks
  add column if not exists search_tsv tsvector
  generated always as (to_tsvector('english', coalesce(content, ''))) stored;

create index if not exists document_chunks_search_tsv_idx
  on public.document_chunks
  using gin (search_tsv);

create or replace function public.match_document_chunks_hybrid(
  query_embedding extensions.vector(1536),
  query_text text,
  target_property_id uuid,
  match_count integer default 8,
  min_similarity double precision default 0.15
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
set hnsw.iterative_scan = 'relaxed_order'
as $$
  with vector_candidates as (
    select
      dc.id,
      row_number() over (
        order by dc.embedding operator(extensions.<=>) query_embedding
      ) as v_rank
    from public.document_chunks dc
    join public.documents d on d.id = dc.document_id
    where dc.property_id = target_property_id
      and d.status = 'ready'
      and public.is_org_member(dc.org_id)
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
    join public.documents d on d.id = dc.document_id
    where dc.property_id = target_property_id
      and d.status = 'ready'
      and public.is_org_member(dc.org_id)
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
    dc.chunk_index,
    dc.content,
    dc.page_start,
    dc.page_end,
    1 - (dc.embedding operator(extensions.<=>) query_embedding) as similarity
  from fused
  join public.document_chunks dc on dc.id = fused.id
  join public.documents d on d.id = dc.document_id
  where dc.property_id = target_property_id
    and d.status = 'ready'
    and public.is_org_member(dc.org_id)
  order by fused.rrf_score desc, similarity desc
  limit least(greatest(coalesce(match_count, 8), 1), 20);
$$;

revoke all on function public.match_document_chunks_hybrid(
  extensions.vector,
  text,
  uuid,
  integer,
  double precision
) from public, anon;

grant execute on function public.match_document_chunks_hybrid(
  extensions.vector,
  text,
  uuid,
  integer,
  double precision
) to authenticated, service_role;
