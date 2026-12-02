import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { rankChunks, scanDocument } from "../docs/analysis.mjs";
import { examples } from "../docs/copy.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const data = [
  { text: examples.en.document, query: examples.en.query, size: 120, overlap: 20 },
  { text: examples.fa.document, query: examples.fa.query, size: 80, overlap: 10 },
  { text: "🚀 alpha beta gamma delta\n# Last heading", query: " beta", size: 13, overlap: 2 },
  { text: "token test. ".repeat(20), query: "token", size: 48, overlap: 0 },
  { text: "alpha beta gamma delta", query: "beta", size: 11, overlap: 0 },
  { text: "", query: "", size: 80, overlap: 0 }
];

test("browser chunk offsets, diagnostics and ranking agree with the Python CLI logic", () => {
  const fromPython = execFileSync(process.env.PYTHON || "python", ["-c", `
import json, sys
from ragxray.chunker import chunk_text
from ragxray.diagnostics import diagnose_chunks
from ragxray.retriever import _bm25_scores, _trigram_cosine_scores

def top(scores):
    return [{"index": i, "score": scores[i]}
            for i in sorted(range(len(scores)), key=lambda i: -scores[i])[:5] if scores[i] > 0]

results = []
for fixture in json.load(sys.stdin):
    text, query = fixture["text"], fixture["query"]
    chunks = chunk_text(text, "example.md", fixture["size"], fixture["overlap"])
    issues = diagnose_chunks(text, chunks)
    result = {"length": len(text), "chunks": []}
    for chunk in chunks:
        findings = []
        for issue in issues:
            if issue["chunk"] != chunk.index:
                continue
            finding = {"kind": issue["kind"]}
            if "other_chunk" in issue:
                finding.update(other=issue["other_chunk"], similarity=issue["similarity"])
            findings.append(finding)
        result["chunks"].append({"start": chunk.start, "end": chunk.end, "text": chunk.text, "issues": findings})
    results.append({"scan": result, "rank": {"bm25": top(_bm25_scores(query, chunks)),
                    "trigram": top(_trigram_cosine_scores(query, chunks))}})
print(json.dumps(results))
`], { cwd: root, input: JSON.stringify(data), encoding: "utf8" });
  const actual = data.map(({ text, query, size, overlap }) => {
    const scan = scanDocument(text, size, overlap);
    return { scan, rank: rankChunks(query, scan.chunks) };
  });
  assert.deepEqual(actual, JSON.parse(fromPython));
});
