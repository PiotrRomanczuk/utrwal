import type { Production } from "./plan-schema";
import { tempoForBpm } from "./tempo";
import { VideoStatus } from "./video-status";

const PLATFORM_LABELS: Record<string, string> = { instagram: "IG", tiktok: "TikTok", facebook: "FB" };
const SERIES_LABELS: Record<string, string> = {
  wspolne: "Wspólne",
  egzaminy: "Egzaminy",
  praca: "Praca i podróże",
  quiz: "Quiz",
  powtorka: "Powtórka",
  profil: "Profil",
};

export type PostPlanData = {
  postId: string;
  platforms: string[];
  series: string | null;
  captionShort: string | null;
  hashtagsShort: string[];
  production: Production | null;
  videoStatus: "todo" | "recorded" | "rendered" | "ready" | null;
  videoPath: string | null;
  soundName: string | null;
  soundBpm: number | null;
};

/** Content-plan details of a post: where it goes, its series, the TikTok caption and how the reel is made. */
export function PostPlan({ plan }: { plan: PostPlanData }) {
  const { production } = plan;
  const fit = tempoForBpm(plan.soundBpm);
  return (
    <div className="flex flex-col gap-2 text-small">
      <p className="font-mono text-xs text-ink-2">
        {plan.platforms.map((platform) => PLATFORM_LABELS[platform] ?? platform).join(" + ")}
        {plan.series ? ` · seria: ${SERIES_LABELS[plan.series] ?? plan.series}` : ""}
      </p>
      {plan.videoStatus ? (
        <div className="flex flex-wrap items-center gap-3">
          <VideoStatus postId={plan.postId} status={plan.videoStatus} />
          <span className="font-mono text-xs text-ink-2">
            {plan.soundBpm ? `dźwięk: ${plan.soundName ?? "?"} · ${plan.soundBpm} BPM → tempo ${fit.tempo}${fit.isReadable ? "" : " ⚠️ nieczytelne"}` : "dźwięk: nie wybrany"}
          </span>
          {plan.videoPath ? <span className="font-mono text-xs text-ink-2">{plan.videoPath}</span> : null}
        </div>
      ) : null}
      {production?.kind === "voice" ? (
        <div className="flex flex-col gap-1 rounded-md bg-sunken px-3 py-2">
          <p>
            <span className="font-semibold">Kadr:</span> {production.shot}
          </p>
          <p>
            <span className="font-semibold">Głos (~{production.seconds} s):</span> {production.voiceover}
          </p>
        </div>
      ) : null}
      {production?.kind === "remotion" ? (
        <div className="flex flex-col gap-1 rounded-md bg-sunken px-3 py-2">
          <p className="font-semibold">Szablon Remotion: {production.template}</p>
          <pre className="whitespace-pre-wrap font-mono text-xs text-ink-2">{JSON.stringify(production.props, null, 1)}</pre>
        </div>
      ) : null}
      {plan.captionShort ? (
        <p className="text-ink-2">
          <span className="font-semibold text-ink">TikTok:</span> {[plan.captionShort, plan.hashtagsShort.join(" ")].filter(Boolean).join(" ")}
        </p>
      ) : null}
    </div>
  );
}
