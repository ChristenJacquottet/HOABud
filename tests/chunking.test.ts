import assert from "node:assert/strict";
import { test } from "node:test";
import { chunkDocumentText, chunkPages } from "../lib/ingestion/chunking.ts";

const sentence = (n: number) => `Section ${n} applies to every lot in the community.`;
const pageText = (from: number, count: number) =>
  Array.from({ length: count }, (_, index) => sentence(from + index)).join(" ");

test("splits long text into ordered chunks within the size limit", () => {
  const chunks = chunkDocumentText(pageText(0, 80), { chunkSize: 200, overlap: 40 });
  assert.ok(chunks.length > 1);
  chunks.forEach((chunk, index) => {
    assert.equal(chunk.chunkIndex, index);
    assert.ok(chunk.content.length <= 200);
    assert.ok(chunk.tokenEstimate > 0);
  });
});

test("rejects overlap that is not smaller than the chunk size", () => {
  assert.throws(() => chunkDocumentText("hello", { chunkSize: 100, overlap: 100 }), /greater than overlap/);
});

test("never merges pages, even short ones, so each citation names one page", () => {
  const chunks = chunkPages(
    [
      { pageNumber: 1, text: pageText(0, 3) },
      { pageNumber: 2, text: pageText(3, 3) },
      { pageNumber: 3, text: pageText(6, 3) }
    ],
    { chunkSize: 2000, overlap: 100 }
  );
  assert.deepEqual(
    chunks.map((chunk) => [chunk.pageStart, chunk.pageEnd]),
    [[1, 1], [2, 2], [3, 3]]
  );
  assert.ok(chunks[1].content.startsWith("Section 3"));
});

test("splits long pages into several chunks that stay on that page", () => {
  const pages = [1, 2, 3, 4].map((pageNumber) => ({ pageNumber, text: pageText(pageNumber * 10, 20) }));
  const chunks = chunkPages(pages, { chunkSize: 500, overlap: 120 });
  for (const chunk of chunks) {
    assert.equal(chunk.pageStart, chunk.pageEnd, `chunk ${chunk.chunkIndex} should not span pages`);
  }
  assert.deepEqual(
    [...new Set(chunks.map((chunk) => chunk.pageStart))],
    [1, 2, 3, 4]
  );
});

test("skips empty pages but keeps original page numbers", () => {
  const chunks = chunkPages([
    { pageNumber: 1, text: "   " },
    { pageNumber: 2, text: "Pets must be leashed in common areas." }
  ]);
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0].pageStart, 2);
});

test("returns no chunks for documents without text", () => {
  assert.deepEqual(chunkPages([{ pageNumber: 1, text: "" }]), []);
});
