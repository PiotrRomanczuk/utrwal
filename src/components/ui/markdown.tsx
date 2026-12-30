import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { remarkHighlight } from "@/lib/remark-highlight";

const plugins = [remarkGfm, remarkHighlight];

/** Lesson note. Raw HTML is never rendered; ==text== becomes a highlighter mark. */
export function Note({ markdown }: { markdown: string }) {
  return (
    <div className="note">
      <ReactMarkdown remarkPlugins={plugins}>{markdown}</ReactMarkdown>
    </div>
  );
}

/** One correction line: **right form**, ~~what was said~~. */
export function Correction({ markdown }: { markdown: string }) {
  return (
    <span className="correction">
      <ReactMarkdown remarkPlugins={plugins} components={{ p: ({ children }) => <>{children}</> }}>
        {markdown}
      </ReactMarkdown>
    </span>
  );
}
