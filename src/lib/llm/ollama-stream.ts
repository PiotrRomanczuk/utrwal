/** Token statistics of one chat turn (from Ollama's final chunk). */
export type ChatStats = { content: string; thinkingChars: number; evalTokens: number; evalSeconds: number };

type StreamChunk = {
  message?: { content?: string; thinking?: string };
  eval_count?: number;
  eval_duration?: number;
  error?: string;
};

/**
 * Reads an NDJSON chat stream. Streaming keeps bytes flowing while a thinking model reasons for
 * minutes, so fetch never hits its header/body timeouts (ported from scripts/batch/tournament.ts).
 */
export async function readChatStream(body: ReadableStream<Uint8Array>): Promise<ChatStats> {
  const stats: ChatStats = { content: "", thinkingChars: 0, evalTokens: 0, evalSeconds: 0 };
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const consume = (line: string) => {
    const part = JSON.parse(line) as StreamChunk;
    if (part.error) throw new Error(`Ollama: ${part.error}`);
    stats.content += part.message?.content ?? "";
    stats.thinkingChars += part.message?.thinking?.length ?? 0;
    if (part.eval_count) stats.evalTokens = part.eval_count;
    if (part.eval_duration) stats.evalSeconds = part.eval_duration / 1e9;
  };
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    buffer += decoder.decode(next.value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    lines.filter(Boolean).forEach(consume);
  }
  if (buffer.trim()) consume(buffer);
  return stats;
}

/** Tokens per second of one finished generation; 0 when Ollama reported no timing. */
export function tokensPerSecond(evalTokens: number, evalSeconds: number): number {
  return evalSeconds > 0 ? evalTokens / evalSeconds : 0;
}
