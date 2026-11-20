import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

type IngestDocumentArgs = {
  fileName: string;
  fileBuffer: Buffer;
  documentId: string;
  orgId: string;
  propertyId: string;
  storagePath: string;
};

type WorkerResult = {
  ok: boolean;
  document_id?: string;
  chunk_count?: number;
  engine?: string;
  error?: string;
};

function pythonExecutable() {
  return process.env.HOABUD_PYTHON_PATH || "python3";
}

export async function runLlamaIndexIngestion(args: IngestDocumentArgs): Promise<WorkerResult> {
  const workDir = await mkdtemp(join(tmpdir(), "hoabud-ingest-"));
  const filePath = join(workDir, `${randomUUID()}-${args.fileName.replace(/[^a-zA-Z0-9._-]+/g, "-")}`);

  await writeFile(filePath, args.fileBuffer);

  try {
    return await new Promise<WorkerResult>((resolve, reject) => {
      const child = spawn(
        pythonExecutable(),
        [
          "workers/ingest_document.py",
          "--file",
          filePath,
          "--document-id",
          args.documentId,
          "--org-id",
          args.orgId,
          "--property-id",
          args.propertyId,
          "--document-name",
          args.fileName,
          "--storage-path",
          args.storagePath
        ],
        {
          cwd: process.cwd(),
          env: process.env,
          stdio: ["ignore", "pipe", "pipe"]
        }
      );

      let stdout = "";
      let stderr = "";

      child.stdout.on("data", (chunk) => {
        stdout += chunk.toString();
      });

      child.stderr.on("data", (chunk) => {
        stderr += chunk.toString();
      });

      child.on("error", reject);
      child.on("close", (code) => {
        const trimmedOut = stdout.trim();
        const trimmedErr = stderr.trim();
        const raw = trimmedOut || trimmedErr;

        try {
          const parsed = JSON.parse(raw) as WorkerResult;
          if (code === 0 && parsed.ok) {
            resolve(parsed);
          } else {
            reject(new Error(parsed.error || trimmedErr || `Worker exited with code ${code}`));
          }
        } catch {
          reject(new Error(trimmedErr || trimmedOut || `Worker exited with code ${code}`));
        }
      });
    });
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}
