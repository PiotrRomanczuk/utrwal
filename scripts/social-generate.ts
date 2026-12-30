import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { config } from "dotenv";
import { buildBriefs, readMaterial, type BriefKind, type Material } from "../src/features/social/generate/briefs";
import { generatePost } from "../src/features/social/generate/ollama";
import { briefPrompt } from "../src/features/social/generate/prompt";
import { normalisePost, qualityIssues } from "../src/features/social/generate/quality";
import type { PostInput } from "../src/features/social/post-schema";
import { isOllamaUp, ollamaTarget } from "../src/lib/llm/ollama";

config({ path: ".env.local", quiet: true });

/** Words already posted live outside the repo on uwh (`SOCIAL_STATE_DIR`), next to nothing git pulls over. */
const USED_FILE = join(process.env.SOCIAL_STATE_DIR ?? "content/social", "used-words.json");

/**
 * Usage: npx tsx scripts/social-generate.ts --out content/social/<date>.json [--count 3] [--kinds word,mistake,quiz]
 *        [--material material.json] [--model qwen3.5:9b] [--host http://127.0.0.1:11434] [--seed 7]
 *   or:  npx tsx scripts/social-generate.ts --import [--min-queue 3] [--count 4] ...   (the daily job on uwh)
 * Drafts posts with a local Ollama model from the matura B2 word pool and anonymised lesson material.
 * --out writes a file to review with social:check, then social:import. --import reads the material from the
 * database, runs the privacy check and saves the drafts for the teacher to approve in /teacher/social;
 * with --min-queue it does nothing while that many drafts/approved posts already wait.
 */
function arg(name: string, fallback?: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

function has(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function readUsed(): Set<string> {
  return new Set<string>(existsSync(USED_FILE) ? (JSON.parse(readFileSync(USED_FILE, "utf8")) as string[]) : []);
}

function writeUsed(used: Set<string>) {
  mkdirSync(dirname(USED_FILE), { recursive: true });
  writeFileSync(USED_FILE, JSON.stringify([...used].sort(), null, 1) + "\n");
}

async function draftPosts(material: Material, count: number): Promise<PostInput[]> {
  const kinds = (arg("kinds", "word,mistake,quiz") as string).split(",") as BriefKind[];
  const seed = Number(arg("seed", String(Date.now() % 100000)));
  const options = { ...ollamaTarget({ host: arg("host"), model: arg("model") }), log: console.log };
  const used = readUsed();
  const briefs = buildBriefs(kinds, count, material, used, seed);
  if (briefs.length < count) console.log(`Materiału starczyło na ${briefs.length} z ${count} postów.`);

  const posts: PostInput[] = [];
  for (const [index, brief] of briefs.entries()) {
    console.log(`\n[${index + 1}/${briefs.length}] ${brief.kind}: ${brief.kind === "word" ? brief.words.join(", ") : brief.kind === "mistake" ? brief.correction.slice(0, 60) : brief.prompt.slice(0, 60)}`);
    const { post, issues } = await generatePost(briefPrompt(brief), { ...options, check: (candidate) => qualityIssues(candidate, brief) });
    if (!post) {
      console.log(`  odrzucony: ${issues.join("; ")}`);
      continue;
    }
    posts.push(normalisePost(post));
    if (brief.kind === "word") brief.words.forEach((word) => used.add(word));
    console.log(`  ok: „${post.topic}” (${post.slides.length} sl.)`);
  }
  writeUsed(used);
  return posts;
}

async function toFile(out: string, count: number) {
  const posts = await draftPosts(readMaterial(arg("material")), count);
  writeFileSync(out, JSON.stringify({ posts }, null, 2) + "\n");
  console.log(`\nZapisano ${posts.length} postów do ${out}. Dalej: npm run social:check -- ${out}`);
}

async function toDatabase(count: number) {
  const { db, pool } = await import("../src/db/client");
  const { collectMaterial, countQueuedPosts } = await import("../src/features/social/generate/material");
  const { checkPrivacy } = await import("../src/features/social/privacy");
  const { socialPosts, students } = await import("../src/db/schema");
  try {
    const minQueue = Number(arg("min-queue", "0"));
    const queued = await countQueuedPosts(db);
    if (queued >= minQueue) {
      console.log(`W kolejce czeka ${queued} postów (minimum ${minQueue}): nic nie generuję.`);
      return;
    }
    const target = ollamaTarget({ host: arg("host"), model: arg("model") });
    if (!(await isOllamaUp(target))) {
      console.log(`Ollama pod ${target.host} nie odpowiada: pomijam, spróbuję następnym razem.`);
      return;
    }
    const material = arg("material") ? readMaterial(arg("material")) : await collectMaterial(db);
    const posts = await draftPosts(material, count);
    const names = (await db.select({ firstName: students.firstName }).from(students)).map((row) => row.firstName);
    const safe = posts.filter((post) => {
      const { errors } = checkPrivacy(post, names);
      if (errors.length > 0) console.log(`  odrzucony (prywatność): „${post.topic}”: ${errors.join("; ")}`);
      return errors.length === 0;
    });
    if (safe.length > 0) await db.insert(socialPosts).values(safe.map((post) => ({ ...post, status: "draft" as const })));
    console.log(`\nZapisane szkice: ${safe.length} z ${posts.length} wygenerowanych. Przejrzyj je w /teacher/social`);
  } finally {
    await pool.end();
  }
}

async function main() {
  const count = Number(arg("count", "3"));
  const out = arg("out");
  if (has("import")) return toDatabase(count);
  if (!out) {
    console.error("Podaj --out <plik.json> albo --import");
    process.exit(1);
  }
  return toFile(out, count);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
