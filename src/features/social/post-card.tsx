"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { approvePost, deletePost, markPublished, setPostStatus, updateCaption, type ActionResult } from "./actions";
import { PostPlan, type PostPlanData } from "./post-plan";
import { SlideGallery } from "./slide-gallery";

export type PostCardData = {
  id: string;
  status: "draft" | "approved" | "published" | "rejected" | "failed";
  format: string;
  topic: string;
  slideCount: number;
  caption: string;
  hashtags: string[];
  when: string | null;
  permalink: string | null;
  error: string | null;
  plan: PostPlanData;
};

/** One post in the queue: slide previews, editable caption for drafts, and the next step. */
export function PostCard({ post, suggestedWhen }: { post: PostCardData; suggestedWhen: string }) {
  const [caption, setCaption] = useState(post.caption);
  const [hashtags, setHashtags] = useState(post.hashtags.join(" "));
  const [when, setWhen] = useState(post.when ?? suggestedWhen);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isDraft = post.status === "draft";
  const isManual = post.format === "reel" || !post.plan.platforms.includes("instagram") || post.plan.platforms.length > 1;
  const isEdited = caption !== post.caption || hashtags !== post.hashtags.join(" ");

  function run(action: () => Promise<ActionResult>) {
    startTransition(async () => setMessage((await action()).error));
  }

  async function copyCaption() {
    await navigator.clipboard.writeText([caption, hashtags].filter(Boolean).join("\n\n"));
    setMessage("Opis skopiowany.");
  }

  return (
    <article className="flex flex-col gap-3 rounded-lg border-[1.5px] border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-bold">{post.topic}</h3>
        <span className="font-mono text-xs text-ink-2">
          {post.format === "carousel" ? `karuzela · ${post.slideCount} sl.` : post.format === "reel" ? "rolka · pierwsza klatka" : "pojedynczy"}
          {post.when ? ` · ${post.status === "published" ? "opublikowano" : "termin"} ${post.when.replace("T", " ")}` : ""}
        </span>
      </div>
      <SlideGallery postId={post.id} slideCount={post.slideCount} isReel={post.format === "reel"} />
      <PostPlan plan={post.plan} />
      {isDraft ? (
        <>
          <textarea aria-label="Opis posta" value={caption} rows={4} onChange={(event) => setCaption(event.target.value)} className={`${inputClass} resize-y py-2`} />
          <input aria-label="Hashtagi" value={hashtags} onChange={(event) => setHashtags(event.target.value)} className={inputClass} />
        </>
      ) : (
        <p className="whitespace-pre-line text-small text-ink-2">{[post.caption, post.hashtags.join(" ")].filter(Boolean).join("\n\n")}</p>
      )}
      {post.error ? <p className="rounded-md bg-bad-soft px-3 py-2 text-small text-bad">{post.error}</p> : null}
      {post.permalink ? (
        <a href={post.permalink} target="_blank" className="text-small font-semibold text-accent underline underline-offset-4">
          Zobacz na Instagramie
        </a>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {isDraft && isEdited ? (
          <button type="button" disabled={isPending} onClick={() => run(() => updateCaption(post.id, caption, hashtags))} className={buttonClass("secondary", "panel")}>
            Zapisz opis
          </button>
        ) : null}
        {(isDraft || post.status === "failed") && !isEdited ? (
          <>
            <input type="datetime-local" aria-label="Termin publikacji" value={when} onChange={(event) => setWhen(event.target.value)} className={`${inputClass} w-auto`} />
            <button type="button" disabled={isPending} onClick={() => run(() => approvePost(post.id, when))} className={buttonClass("primary", "panel")}>
              Zaakceptuj
            </button>
          </>
        ) : null}
        {isDraft || post.status === "failed" ? (
          <button type="button" disabled={isPending} onClick={() => run(() => setPostStatus(post.id, "rejected"))} className={buttonClass("text", "panel")}>
            Odrzuć
          </button>
        ) : null}
        {post.status === "approved" || post.status === "rejected" ? (
          <button type="button" disabled={isPending} onClick={() => run(() => setPostStatus(post.id, "draft"))} className={buttonClass("secondary", "panel")}>
            Wróć do szkicu
          </button>
        ) : null}
        {isManual && (post.status === "approved" || post.status === "failed") ? (
          <button type="button" disabled={isPending} onClick={() => run(() => markPublished(post.id))} className={buttonClass("secondary", "panel")}>
            Opublikowane ręcznie
          </button>
        ) : null}
        {post.status === "rejected" ? (
          <button type="button" disabled={isPending} onClick={() => run(() => deletePost(post.id))} className={buttonClass("danger", "panel")}>
            Usuń
          </button>
        ) : null}
        <button type="button" onClick={copyCaption} className={buttonClass("text", "panel", "ml-auto")}>
          Kopiuj opis
        </button>
      </div>
      {message ? <p role="status" className="text-small text-ink-2">{message}</p> : null}
    </article>
  );
}
