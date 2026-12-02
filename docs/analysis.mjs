const whitespace = /\s/u;
const normalized = text => text.toLowerCase().replaceAll("ي", "ی").replaceAll("ك", "ک").replaceAll("\u200c", " ");
const words = text => normalized(text).match(/[\p{L}\p{N}_\u0600-\u06ff]+/gu) ?? [];
const cleanLines = text => text.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/u).map(line => line.trim()).filter(Boolean);
const fullTableRow = /^\|.*\|$/u;
const sentenceEnds = new Set(Array.from(".!?\n؟۔»\"')]}"));
const roundScore = (score, digits) => Number(score.toFixed(digits));

function grams(text, length) {
  const points = Array.from(text.replace(/\s+/gu, " ").trim());
  if (points.length < length) return points.length ? [points.join("")] : [];
  return Array.from({ length: points.length - length + 1 }, (_, index) =>
    points.slice(index, index + length).join(""));
}

function frequencies(tokens) {
  const counts = new Map();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return counts;
}

export function scanDocument(text, size, overlap) {
  const points = Array.from(text);
  const step = Math.max(1, size - Math.max(0, Math.min(overlap, size - 1)));
  const chunks = [];
  for (let start = 0; start < points.length; start += step) {
    const end = Math.min(start + size, points.length);
    chunks.push({ start, end, text: points.slice(start, end).join(""), issues: [] });
    if (end === points.length) break;
  }

  const lines = chunks.map(chunk => cleanLines(chunk.text));
  const shingles = chunks.map(chunk => new Set(grams(chunk.text.toLowerCase(), 5)));
  for (const [index, chunk] of chunks.entries()) {
    const add = kind => chunk.issues.push({ kind });
    const text = chunk.text;
    if ((text.match(/```/g)?.length ?? 0) % 2) add("split_code_block");
    const previous = lines[index].slice(-2);
    const next = lines[index + 1]?.slice(0, 2) ?? [];
    const tail = previous.at(-1);
    const head = next[0];
    if (tail && head &&
        (tail.startsWith("|") || (fullTableRow.test(previous[0]) && tail.includes("|"))) &&
        (head.startsWith("|") || head.endsWith("|")) &&
        [...previous, ...next].some(line => fullTableRow.test(line))) {
      add("split_markdown_table");
    }
    const trailing = text.trimEnd();
    if (/(?:^|\n)#{1,6}\s+[^\n]+\s*$/u.test(trailing)) add("orphan_heading");
    if (chunk.end < points.length && trailing && !sentenceEnds.has(trailing.at(-1))) {
      const midWord = !whitespace.test(points[chunk.end]) && !whitespace.test(points[chunk.end - 1]);
      add(midWord ? "mid_word_split" : "mid_sentence_split");
    }
  }

  for (const [index, left] of shingles.entries()) {
    for (let other = index + 2; other < shingles.length; other++) {
      const right = shingles[other];
      const smaller = left.size <= right.size ? left : right;
      const bigger = left.size <= right.size ? right : left;
      if (!smaller.size || smaller.size / bigger.size < 0.8) continue;
      let shared = 0;
      for (const item of smaller) if (bigger.has(item)) shared++;
      const similarity = shared / (left.size + right.size - shared);
      if (similarity >= 0.8) {
        chunks[index].issues.push({ kind: "near_duplicate_chunk", other, similarity: roundScore(similarity, 3) });
      }
    }
  }
  return { length: points.length, chunks };
}

function bm25(query, chunks) {
  const terms = words(query);
  const documents = chunks.map(chunk => words(chunk.text));
  const documentCounts = frequencies(documents.flatMap(document => [...new Set(document)]));
  const averageLength = Math.max(1, documents.reduce((sum, document) => sum + document.length, 0) / documents.length);
  const k1 = 1.5;
  const b = 0.75;

  return documents.map(document => {
    const counts = frequencies(document);
    let score = 0;
    for (const term of terms) {
      const count = counts.get(term);
      if (!count) continue;
      const df = documentCounts.get(term);
      const idf = Math.log(1 + (documents.length - df + 0.5) / (df + 0.5));
      score += idf * count * (k1 + 1) / (count + k1 * (1 - b + b * document.length / averageLength));
    }
    return roundScore(score, 4);
  });
}

function trigramCosine(query, chunks) {
  const queryVector = frequencies(grams(normalized(query), 3));
  const magnitude = vector => Math.hypot(...vector.values()) || 1;
  const queryNorm = magnitude(queryVector);
  return chunks.map(chunk => {
    const document = frequencies(grams(normalized(chunk.text), 3));
    let dot = 0;
    for (const [gram, count] of queryVector) dot += count * (document.get(gram) ?? 0);
    return roundScore(dot / (queryNorm * magnitude(document)), 4);
  });
}

export function rankChunks(query, chunks, limit = 5) {
  const top = scores => scores.map((score, index) => ({ index, score }))
    .filter(result => result.score > 0).sort((a, b) => b.score - a.score).slice(0, limit);
  return { bm25: top(bm25(query, chunks)), trigram: top(trigramCosine(query, chunks)) };
}
