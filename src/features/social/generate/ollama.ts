import { z } from "zod";
import { generateJson, type OllamaTarget } from "@/lib/llm/ollama";
import { postInput, postShape, type PostInput } from "../post-schema";

export type OllamaOptions = OllamaTarget & { attempts?: number; log?: (line: string) => void; check?: (post: PostInput) => string[] };

type JsonSchemaObject = { required?: string[]; properties?: Record<string, { const?: string }> };

/** The post schema with the fields optional for authors but mandatory for the model (constrained decoding skips optionals). */
export function generationSchema(): Record<string, unknown> {
  const schema = z.toJSONSchema(postShape) as unknown as { properties: { slides: { items: { oneOf: JsonSchemaObject[] } } } };
  for (const slide of schema.properties.slides.items.oneOf) {
    const kind = slide.properties?.kind?.const;
    const extra = kind === "word" ? ["example", "ipa"] : kind === "cover" ? ["subtitle"] : kind === "mistake" ? ["note"] : kind === "rule" ? ["example"] : [];
    slide.required = [...new Set([...(slide.required ?? []), ...extra])];
  }
  return schema;
}

/** Asks the model for one post and feeds schema violations back until it validates or attempts run out. */
export async function generatePost(prompt: string, options: OllamaOptions): Promise<{ post: PostInput | null; issues: string[] }> {
  const { value, issues } = await generateJson(prompt, { ...options, schema: generationSchema(), parse: postInput });
  return { post: value, issues };
}
