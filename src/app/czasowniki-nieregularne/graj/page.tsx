import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import { getSharedVerbs } from "@/db/queries/student";
import { ROUND_SIZE } from "@/features/games/catalog";
import { buildVerbRound } from "@/features/games/logic/verbs";
import { parseOnlyIds } from "@/features/games/retry";
import { ENGLISH } from "@/features/games/subjects/english";
import { GameRunner } from "@/features/games/ui/game-runner";
import { DEMO_TOKEN } from "@/lib/demo";

export const metadata: Metadata = {
  title: { absolute: "Ćwiczenie: czasowniki nieregularne" },
  robots: { index: false, follow: true },
};

const HOME = "/czasowniki-nieregularne";

/** Public round on the shared deck; the demo token makes the server ignore every answer. */
export default async function PublicVerbsGamePage({ searchParams }: PageProps<"/czasowniki-nieregularne/graj">) {
  const { tylko } = await searchParams;
  const onlyIds = parseOnlyIds(tylko);
  const verbs = (await getSharedVerbs()).filter((verb) => !onlyIds || onlyIds.has(verb.id));
  const questions = buildVerbRound(verbs, ROUND_SIZE);
  return (
    <GameRunner
      subject={ENGLISH}
      round={{ game: "czasowniki", questions }}
      roundKey={randomUUID()}
      ctx={{ token: DEMO_TOKEN, game: "czasowniki" }}
      exitHref={HOME}
      summary={{
        title: "Czasowniki nieregularne",
        pickerHref: HOME,
        backHref: HOME,
        backLabel: "Tabela czasowników",
        retryHref: `${HOME}/graj`,
        note: "Wyniki nie są nigdzie zapisywane. Zagraj jeszcze raz, żeby wylosować nowe czasowniki.",
      }}
    />
  );
}
