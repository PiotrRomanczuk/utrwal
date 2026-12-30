import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { ollamaTarget } from "../../src/lib/llm/ollama";
import { appendJsonl, outPath, readJsonl, timestamp } from "./common";

/**
 * Embeds the OCR text of the private teaching materials (materialy/tekst, never in git) with bge-m3.
 * Output: embeddings.f32 (row-major float32, 1024 per chunk) + embeddings.jsonl (one index row per vector,
 * same order). Resumable per file. Usage: tsx scripts/batch/embed-materials.ts <tekst-dir>
 */
const MODEL = process.env.EMBED_MODEL ?? "bge-m3";
const CHUNK = 1200;
const BATCH = 32;

/** Paragraph-packed chunks of roughly CHUNK characters; layout whitespace from OCR is collapsed. */
export function chunkText(text: string): string[] {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter((p) => p.length > 40);
  const chunks: string[] = [];
  let current = "";
  for (const paragraph of paragraphs) {
    if (current && current.length + paragraph.length > CHUNK) {
      chunks.push(current);
      current = "";
    }
    current = current ? `${current}\n${paragraph}` : paragraph;
    while (current.length > CHUNK * 1.5) {
      chunks.push(current.slice(0, CHUNK));
      current = current.slice(CHUNK);
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function embed(host: string, input: string[]): Promise<number[][]> {
  const response = await fetch(`${host}/api/embed`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, input, keep_alive: "10m", truncate: true }),
  });
  if (!response.ok) throw new Error(`Ollama ${response.status}: ${(await response.text()).slice(0, 200)}`);
  return ((await response.json()) as { embeddings: number[][] }).embeddings;
}

async function main() {
  const dir = process.argv[2];
  if (!dir || !existsSync(dir)) throw new Error("Podaj katalog z plikami .txt");
  const { host } = ollamaTarget();
  const index = outPath("embeddings.jsonl");
  const vectors = outPath("embeddings.f32");
  const done = new Set(readJsonl<{ file: string; last?: boolean }>(index).filter((r) => r.last).map((r) => r.file));
  const files = readdirSync(dir).filter((f) => f.endsWith(".txt") && !done.has(f)).sort();
  console.log(`${timestamp()} embed: ${files.length} plików do zrobienia, ${done.size} gotowych`);

  for (const file of files) {
    const chunks = chunkText(readFileSync(path.join(dir, file), "utf8"));
    const started = Date.now();
    const embeddings: number[][] = [];
    for (let start = 0; start < chunks.length; start += BATCH) embeddings.push(...(await embed(host, chunks.slice(start, start + BATCH))));
    // Whole file written at once so a kill mid-file never leaves the index and the vectors misaligned.
    appendFileSync(vectors, Buffer.from(new Float32Array(embeddings.flat()).buffer));
    chunks.forEach((text, i) => appendJsonl(index, { file, chunk: i, chars: text.length, preview: text.slice(0, 160), last: i === chunks.length - 1 }));
    console.log(`${timestamp()} ${file}: ${chunks.length} fragmentów, ${((Date.now() - started) / 1000).toFixed(1)}s`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
