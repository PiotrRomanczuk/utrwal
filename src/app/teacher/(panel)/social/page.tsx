import { EmptyState } from "@/components/ui/empty-state";
import { listSocialPosts } from "@/db/queries/social";
import { instagramConfigFromEnv } from "@/features/social/instagram";
import { PostCard, type PostCardData } from "@/features/social/post-card";
import { nextFreeSlot, toWarsawLocal } from "@/features/social/schedule";
import { requireTeacher } from "@/lib/session";

const SECTIONS = [
  { status: "draft", title: "Do akceptacji", empty: "Brak szkiców. Nowe powstają skillem social-from-lessons." },
  { status: "approved", title: "Zaplanowane", empty: "Nic nie czeka na publikację." },
  { status: "failed", title: "Błędy publikacji", empty: null },
  { status: "published", title: "Opublikowane", empty: null },
  { status: "rejected", title: "Odrzucone", empty: null },
] as const;

export default async function SocialPage() {
  await requireTeacher();
  const posts = await listSocialPosts();
  const scheduled = posts.filter((post) => post.status === "approved" && post.scheduledAt).map((post) => post.scheduledAt as Date);
  const suggestedWhen = toWarsawLocal(nextFreeSlot(scheduled));
  const isAutomatic = instagramConfigFromEnv() !== null;

  const toCard = (post: (typeof posts)[number]): PostCardData => {
    const instagram = post.platform.instagram as { permalink?: string | null } | undefined;
    const at = post.status === "published" ? post.publishedAt : post.scheduledAt;
    return {
      id: post.id,
      status: post.status,
      format: post.format,
      topic: post.topic,
      slideCount: post.slides.length,
      caption: post.caption,
      hashtags: post.hashtags,
      when: at ? toWarsawLocal(at) : null,
      permalink: instagram?.permalink ?? null,
      error: post.error,
      plan: {
        postId: post.id,
        videoStatus: post.videoStatus,
        videoPath: post.videoPath,
        soundName: post.soundName,
        soundBpm: post.soundBpm,
        platforms: post.platforms, series: post.series, captionShort: post.captionShort, hashtagsShort: post.hashtagsShort, production: post.production },
    };
  };

  return (
    <main className="flex max-w-[1000px] flex-col gap-8 px-5 pb-14 pt-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.025em]">Social media</h1>
        <p className="text-small text-ink-2">
          {isAutomatic
            ? "Automatyczna publikacja na Instagramie jest włączona: zaakceptowane posty wychodzą o swoim terminie (sprawdzane co 15 minut)."
            : "Automatyczna publikacja jest wyłączona (brak tokenu Instagrama). Zaakceptowane posty czekają; możesz je opublikować ręcznie: pobierz slajdy i skopiuj opis."}
        </p>
      </div>
      {SECTIONS.map((section) => {
        const list = posts.filter((post) => post.status === section.status);
        if (!list.length && !section.empty) return null;
        return (
          <section key={section.status} className="flex flex-col gap-3">
            <h2 className="section-title text-xl">
              {section.title} <span className="font-mono text-sm font-normal text-ink-2">{list.length}</span>
            </h2>
            {list.length ? list.map((post) => <PostCard key={post.id} post={toCard(post)} suggestedWhen={suggestedWhen} />) : <EmptyState title={section.empty ?? ""} text="" />}
          </section>
        );
      })}
    </main>
  );
}
