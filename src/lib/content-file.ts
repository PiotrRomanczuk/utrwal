import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Teaching material lives outside the repository, in `content/` (gitignored) or wherever CONTENT_DIR points.
 * A file missing there falls back to the small fictional sample in `examples/`, so a fresh clone runs.
 */
export function contentFile(relativePath: string): string {
  const privateFile = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.CONTENT_DIR ?? "content", relativePath);
  return existsSync(privateFile) ? privateFile : path.join(/* turbopackIgnore: true */ process.cwd(), "examples", relativePath);
}
