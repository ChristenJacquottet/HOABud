#!/usr/bin/env python3
"""Claim and process queued HOA Bud ingestion jobs.

This is the production-friendly companion to ``ingest_document.py``. It lets a
separate Python worker host claim pending jobs, download private PDFs from
Supabase Storage, run LlamaIndex ingestion, and update job status without
requiring the Next.js runtime to spawn Python.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from uuid import uuid4

import psycopg
from dotenv import load_dotenv
from psycopg.rows import dict_row

from ingest_document import (
    WorkerArgs,
    WorkerConfig,
    build_nodes,
    load_config,
    load_llamaindex_documents,
    mark_error,
    write_chunks,
)


@dataclass(frozen=True)
class StorageConfig:
    supabase_url: str
    service_role_key: str
    bucket: str = "hoa-documents"


@dataclass(frozen=True)
class ClaimedJob:
    id: str
    org_id: str
    property_id: str
    document_id: str
    document_name: str
    storage_path: str
    attempts: int


def load_storage_config() -> StorageConfig:
    load_dotenv()
    supabase_url = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL") or ""
    service_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_SECRET_KEY") or ""

    if not supabase_url:
        raise RuntimeError("SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL is required")
    if not service_role_key:
        raise RuntimeError("SUPABASE_SERVICE_ROLE_KEY is required")

    return StorageConfig(
        supabase_url=supabase_url.rstrip("/"),
        service_role_key=service_role_key,
    )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Process queued HOA Bud document ingestion jobs")
    parser.add_argument("--limit", type=int, default=1, help="Maximum jobs to process before exiting")
    parser.add_argument("--loop", action="store_true", help="Keep polling instead of exiting when idle")
    parser.add_argument("--sleep", type=float, default=5.0, help="Seconds to sleep between idle polls")
    parser.add_argument("--worker-id", default=f"python-worker-{uuid4()}")
    return parser.parse_args()


def claim_job(config: WorkerConfig, worker_id: str) -> ClaimedJob | None:
    with psycopg.connect(config.database_url, row_factory=dict_row) as connection:
        with connection.cursor() as cursor:
            cursor.execute("select * from public.claim_document_ingestion_job(%s)", (worker_id,))
            row = cursor.fetchone()
        connection.commit()

    if not row:
        return None

    return ClaimedJob(
        id=str(row["id"]),
        org_id=str(row["org_id"]),
        property_id=str(row["property_id"]),
        document_id=str(row["document_id"]),
        document_name=str(row["document_name"]),
        storage_path=str(row["storage_path"]),
        attempts=int(row["attempts"]),
    )


def download_storage_object(storage: StorageConfig, storage_path: str, destination: Path) -> None:
    quoted_path = urllib.parse.quote(storage_path, safe="/")
    url = f"{storage.supabase_url}/storage/v1/object/{storage.bucket}/{quoted_path}"
    request = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {storage.service_role_key}",
            "apikey": storage.service_role_key,
        },
    )

    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            destination.write_bytes(response.read())
    except urllib.error.HTTPError as exc:
        detail = exc.read(300).decode("utf-8", errors="replace")
        raise RuntimeError(f"Could not download {storage_path}: HTTP {exc.code} {detail}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Could not download {storage_path}: {exc.reason}") from exc


def mark_job_succeeded(config: WorkerConfig, job_id: str) -> None:
    with psycopg.connect(config.database_url) as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                update public.document_ingestion_jobs
                set
                  status = 'succeeded',
                  completed_at = now(),
                  locked_by = null,
                  locked_at = null,
                  error_message = null
                where id = %s
                """,
                (job_id,),
            )
        connection.commit()


def mark_job_failed(config: WorkerConfig, job_id: str, message: str) -> None:
    with psycopg.connect(config.database_url) as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                update public.document_ingestion_jobs
                set
                  status = 'failed',
                  completed_at = now(),
                  locked_by = null,
                  locked_at = null,
                  error_message = %s
                where id = %s
                """,
                (message, job_id),
            )
        connection.commit()


def process_job(config: WorkerConfig, storage: StorageConfig, job: ClaimedJob) -> dict[str, Any]:
    safe_name = "".join(char if char.isalnum() or char in "._-" else "-" for char in job.document_name)
    with tempfile.TemporaryDirectory(prefix="hoabud-worker-") as temp_dir:
        file_path = Path(temp_dir) / f"{job.document_id}-{safe_name[:140]}"
        worker_args = WorkerArgs(
            file_path=file_path,
            document_id=job.document_id,
            org_id=job.org_id,
            property_id=job.property_id,
            document_name=job.document_name,
            storage_path=job.storage_path,
        )

        try:
            download_storage_object(storage, job.storage_path, file_path)
            documents = load_llamaindex_documents(worker_args)
            nodes = build_nodes(documents, config)
            write_chunks(worker_args, config, nodes)
            mark_job_succeeded(config, job.id)
            return {
                "ok": True,
                "processed": True,
                "job_id": job.id,
                "document_id": job.document_id,
                "chunk_count": len(nodes),
                "engine": "llamaindex-python",
            }
        except Exception as exc:  # noqa: BLE001 - worker must persist failure state
            message = str(exc)
            try:
                mark_error(worker_args, config, message)
                mark_job_failed(config, job.id, message)
            except Exception as persist_exc:  # noqa: BLE001
                message = f"{message}; additionally failed to persist error: {persist_exc}"

            return {
                "ok": False,
                "processed": True,
                "job_id": job.id,
                "document_id": job.document_id,
                "error": message,
            }


def main() -> int:
    args = parse_args()
    if args.limit < 1:
        raise RuntimeError("--limit must be at least 1")

    config = load_config()
    storage = load_storage_config()
    processed = 0

    while processed < args.limit:
        job = claim_job(config, args.worker_id)
        if not job:
            result = {"ok": True, "processed": False}
            print(json.dumps(result), flush=True)
            if not args.loop:
                return 0
            time.sleep(max(args.sleep, 0.1))
            continue

        result = process_job(config, storage, job)
        print(json.dumps(result), flush=True)
        processed += 1
        if not result["ok"]:
            return 1

    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": str(exc)}), file=sys.stderr)
        raise SystemExit(1)
