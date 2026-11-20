#!/usr/bin/env python3
"""Index one HOA document with LlamaIndex and write chunks to Supabase Postgres.

The Next.js upload route owns authentication and Supabase Storage persistence.
This worker owns the document processing path so parsing/chunking/embedding can
evolve independently from the web request surface.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import psycopg
from dotenv import load_dotenv
from psycopg.types.json import Jsonb


DEFAULT_CHUNK_SIZE = 1400
DEFAULT_CHUNK_OVERLAP = 220


@dataclass(frozen=True)
class WorkerConfig:
    database_url: str
    openai_api_key: str
    embedding_model: str
    chunk_size: int
    chunk_overlap: int


@dataclass(frozen=True)
class WorkerArgs:
    file_path: Path
    document_id: str
    org_id: str
    property_id: str
    document_name: str
    storage_path: str


def load_config() -> WorkerConfig:
    load_dotenv()

    database_url = (
        os.getenv("SUPABASE_DATABASE_URL")
        or os.getenv("DIRECT_URL")
        or os.getenv("DATABASE_URL")
        or ""
    )
    openai_api_key = os.getenv("OPENAI_API_KEY", "")
    embedding_model = os.getenv("OPENAI_EMBEDDING_MODEL", "text-embedding-3-small")

    if not database_url:
        raise RuntimeError("SUPABASE_DATABASE_URL, DIRECT_URL, or DATABASE_URL is required")
    if not openai_api_key:
        raise RuntimeError("OPENAI_API_KEY is required")

    return WorkerConfig(
        database_url=database_url,
        openai_api_key=openai_api_key,
        embedding_model=embedding_model,
        chunk_size=int(os.getenv("HOABUD_CHUNK_SIZE", DEFAULT_CHUNK_SIZE)),
        chunk_overlap=int(os.getenv("HOABUD_CHUNK_OVERLAP", DEFAULT_CHUNK_OVERLAP)),
    )


def parse_args() -> WorkerArgs:
    parser = argparse.ArgumentParser(description="Index a PDF into HOA Bud document chunks")
    parser.add_argument("--file", required=True, help="Local PDF file path")
    parser.add_argument("--document-id", required=True)
    parser.add_argument("--org-id", required=True)
    parser.add_argument("--property-id", required=True)
    parser.add_argument("--document-name", required=True)
    parser.add_argument("--storage-path", required=True)
    args = parser.parse_args()

    file_path = Path(args.file)
    if not file_path.is_file():
        raise RuntimeError(f"PDF file does not exist: {file_path}")

    return WorkerArgs(
        file_path=file_path,
        document_id=args.document_id,
        org_id=args.org_id,
        property_id=args.property_id,
        document_name=args.document_name,
        storage_path=args.storage_path,
    )


def load_llamaindex_documents(args: WorkerArgs) -> list[Any]:
    from llama_index.readers.file import PDFReader

    reader = PDFReader(return_full_document=False)
    documents = reader.load_data(
        file=args.file_path,
        extra_info={
            "document_id": args.document_id,
            "org_id": args.org_id,
            "property_id": args.property_id,
            "document_name": args.document_name,
            "storage_path": args.storage_path,
        },
    )
    if not documents:
        raise RuntimeError("No readable pages were returned by LlamaIndex PDFReader")
    return documents


def build_nodes(documents: list[Any], config: WorkerConfig) -> list[Any]:
    from llama_index.core.ingestion import IngestionPipeline
    from llama_index.core.node_parser import SentenceSplitter
    from llama_index.embeddings.openai import OpenAIEmbedding

    embed_model = OpenAIEmbedding(
        model=config.embedding_model,
        api_key=config.openai_api_key,
    )
    pipeline = IngestionPipeline(
        transformations=[
            SentenceSplitter(
                chunk_size=config.chunk_size,
                chunk_overlap=config.chunk_overlap,
            ),
            embed_model,
        ]
    )
    nodes = pipeline.run(documents=documents)
    nodes = [node for node in nodes if node.get_content().strip()]
    if not nodes:
        raise RuntimeError("LlamaIndex produced no non-empty chunks")
    return nodes


def page_number(metadata: dict[str, Any]) -> int | None:
    for key in ("page_label", "page_number", "page"):
        value = metadata.get(key)
        if isinstance(value, int):
            return value
        if isinstance(value, str) and value.strip().isdigit():
            return int(value.strip())
    return None


def vector_literal(embedding: list[float]) -> str:
    return "[" + ",".join(f"{value:.8f}" for value in embedding) + "]"


def write_chunks(args: WorkerArgs, config: WorkerConfig, nodes: list[Any]) -> None:
    rows = []
    for index, node in enumerate(nodes):
        embedding = getattr(node, "embedding", None)
        if not embedding:
            raise RuntimeError(f"Chunk {index} has no embedding")

        metadata = dict(getattr(node, "metadata", {}) or {})
        page = page_number(metadata)
        content = node.get_content().strip()
        rows.append(
            (
                args.org_id,
                args.property_id,
                args.document_id,
                index,
                content,
                page,
                page,
                max(1, round(len(content) / 4)),
                vector_literal(embedding),
                Jsonb(
                    {
                        **metadata,
                        "source": "llamaindex",
                        "parser": "PDFReader",
                        "chunker": "SentenceSplitter",
                        "embedding_model": config.embedding_model,
                    }
                ),
            )
        )

    with psycopg.connect(config.database_url) as connection:
        with connection.cursor() as cursor:
            cursor.execute("delete from public.document_chunks where document_id = %s", (args.document_id,))
            cursor.executemany(
                """
                insert into public.document_chunks (
                  org_id,
                  property_id,
                  document_id,
                  chunk_index,
                  content,
                  page_start,
                  page_end,
                  token_count,
                  embedding,
                  metadata
                )
                values (
                  %s,
                  %s,
                  %s,
                  %s,
                  %s,
                  %s,
                  %s,
                  %s,
                  %s::extensions.vector,
                  %s
                )
                """,
                rows,
            )
            cursor.execute(
                """
                update public.documents
                set
                  status = 'ready',
                  chunk_count = %s,
                  error_message = null,
                  metadata = metadata || %s::jsonb
                where id = %s
                """,
                (
                    len(rows),
                    Jsonb(
                        {
                            "ingestion_engine": "llamaindex-python",
                            "chunk_size": config.chunk_size,
                            "chunk_overlap": config.chunk_overlap,
                            "embedding_model": config.embedding_model,
                        }
                    ),
                    args.document_id,
                ),
            )
        connection.commit()


def mark_error(args: WorkerArgs, config: WorkerConfig, message: str) -> None:
    with psycopg.connect(config.database_url) as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                update public.documents
                set
                  status = 'error',
                  error_message = %s,
                  metadata = metadata || %s::jsonb
                where id = %s
                """,
                (
                    message,
                    Jsonb({"ingestion_engine": "llamaindex-python"}),
                    args.document_id,
                ),
            )
        connection.commit()


def main() -> int:
    args = parse_args()
    config = load_config()

    try:
        documents = load_llamaindex_documents(args)
        nodes = build_nodes(documents, config)
        write_chunks(args, config, nodes)
    except Exception as exc:  # noqa: BLE001 - worker must persist failure state
        message = str(exc)
        try:
            mark_error(args, config, message)
        except Exception:
            pass
        print(json.dumps({"ok": False, "error": message}), file=sys.stderr)
        return 1

    print(
        json.dumps(
            {
                "ok": True,
                "document_id": args.document_id,
                "chunk_count": len(nodes),
                "engine": "llamaindex-python",
            }
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
