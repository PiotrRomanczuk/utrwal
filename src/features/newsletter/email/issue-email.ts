import { site, TEST_HREF } from "@/features/landing/site";
import { addDays, formatFullDate } from "@/lib/dates";
import { blockFor, type IssueContent, type LevelBlock } from "../content";
import { SEND_DAY_OFFSET } from "../week";
import type { RenderedMail } from "./confirm-email";
import { esc, inlineHtml, inlineText } from "./escape";
import { mailLayout, withUtm } from "./layout";
import { subscriberLinks } from "./links";
import { S } from "./styles";

export type IssueForMail = { week: string; subject: string; preheader: string; content: IssueContent };

const LETTERS = ["a", "b", "c"];

/** One issue as one subscriber sees it: shared mistake, the block for their level, their own unsubscribe link. */
export function issueEmail(issue: IssueForMail, level: string | null, base: string, token: string): RenderedMail {
  const picked = blockFor(issue.content, level);
  const games = withUtm(`${base}/#gry`, issue.week);
  const test = withUtm(`${base}${TEST_HREF}`, issue.week);
  const { unsubscribe } = subscriberLinks(base, token);
  const { mistake } = issue.content;
  const date = formatFullDate(addDays(issue.week, SEND_DAY_OFFSET));

  const html = [
    `<p style="${S.label}">Ściąga tygodnia · ${esc(date)}</p>`,
    `<h1 style="${S.h1}">Błąd tygodnia</h1>`,
    `<p style="${S.wrong}">${esc(mistake.wrong)}</p>`,
    `<p style="${S.right}"><span style="${S.hl}">${esc(mistake.right)}</span></p>`,
    ...mistake.paragraphs.map((paragraph) => `<p style="${S.p}">${inlineHtml(paragraph)}</p>`),
    picked ? blockHtml(picked.level, picked.block) : "",
    `<p style="${S.p}"><a href="${esc(games)}" style="${S.button}">Zagraj w gry ze słówkami</a></p>`,
    level ? "" : `<p style="${S.p}${S.muted}">Słówka są na poziomie A2. <a href="${esc(test)}" style="${S.link}">Zrób test poziomu (3 min)</a>, a następne będą pod Ciebie.</p>`,
    picked ? `<p style="${S.answer}">Odpowiedź z quizu: ${esc(answerText(picked.block))}</p>` : "",
  ].join("\n");
  const footer = `Dostajesz tę ściągę, bo ten adres jest zapisany na liście „Ściąga tygodnia” na ${esc(site.url.replace("https://", ""))}. Raz w tygodniu, w niedzielę.<br><a href="${esc(unsubscribe)}" style="${S.link}">Wypisz się jednym kliknięciem</a> · ${esc(site.teacherName)}, ${esc(site.email)}`;

  const text = [
    `ŚCIĄGA TYGODNIA · ${date}`,
    "",
    "Błąd tygodnia",
    `Źle: ${mistake.wrong}`,
    `Dobrze: ${mistake.right}`,
    "",
    ...mistake.paragraphs.flatMap((paragraph) => [inlineText(paragraph), ""]),
    picked ? blockText(picked.level, picked.block) : "",
    `Zagraj w gry ze słówkami: ${games}`,
    level ? "" : `Słówka są na poziomie A2. Zrób test poziomu (3 min): ${test}`,
    picked ? `\nOdpowiedź z quizu: ${answerText(picked.block)}` : "",
    "",
    "---",
    `Wypisz się: ${unsubscribe}`,
    `${site.teacherName}, ${site.email}`,
  ].join("\n");

  return { subject: issue.subject, html: mailLayout({ title: issue.subject, preheader: issue.preheader, body: html, footer }), text };
}

function blockHtml(level: string, block: LevelBlock): string {
  const words = block.words.map((word) => `<p style="${S.word}"><strong>${esc(word.en)}</strong> – ${esc(word.pl)}<br><span style="${S.muted}"><em>${esc(word.example)}</em></span></p>`);
  const options = block.quiz.options.map((option, index) => `${LETTERS[index]}) ${esc(option)}`).join("<br>");
  return [`<h2 style="${S.h2}">3 słówka na poziom ${esc(level)}</h2>`, ...words, `<h2 style="${S.h2}">Szybki quiz</h2>`, `<p style="${S.p}">${esc(block.quiz.question)}<br>${options}</p>`].join("\n");
}

function blockText(level: string, block: LevelBlock): string {
  const words = block.words.map((word) => `- ${word.en} – ${word.pl}\n  ${word.example}`);
  const options = block.quiz.options.map((option, index) => `${LETTERS[index]}) ${option}`);
  return [`3 słówka na poziom ${level}`, ...words, "", "Szybki quiz", block.quiz.question, ...options, ""].join("\n");
}

function answerText(block: LevelBlock): string {
  return `${LETTERS[block.quiz.answerIndex]}) ${block.quiz.options[block.quiz.answerIndex]}`;
}
