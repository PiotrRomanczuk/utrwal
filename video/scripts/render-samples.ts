/**
 * Renders every sample in content/samples.json to out/<id>.mp4 and prints render time and size.
 * --draft: half resolution and lower quality, for checking timing quickly.
 */
import { statSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { enableTailwind } from "@remotion/tailwind-v4";
import samples from "../content/samples.json";
import { siteEnv } from "../src/site";

const root = path.resolve(import.meta.dirname, "..");
const theme = process.argv.includes("--dark") ? "dark" : "light";
const isDraft = process.argv.includes("--draft");
const only = process.argv.find((arg) => arg.startsWith("--only="))?.slice(7);

const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), webpackOverride: (config) => enableTailwind(config) });
const jobs = [
  ...samples.wrongRight.map((props) => ({ id: "WrongRight", props: { ...props, theme } })),
  ...samples.quiz.map((props) => ({ id: "Quiz", props: { ...props, theme } })),
  ...samples.word.map((props) => ({ id: "WordOfDay", props: { ...props, theme } })),
  ...samples.threeWords.map((props) => ({ id: "ThreeWords", props: { ...props, theme } })),
  ...samples.countdown.map((props) => ({ id: "Countdown", props: { ...props, theme } })),
].filter((job) => !only || job.props.id.includes(only));

for (const { id, props } of jobs) {
  const started = Date.now();
  const composition = await selectComposition({ serveUrl, id, inputProps: props, envVariables: siteEnv() });
  const outputLocation = path.join(root, "out", `${props.id}${theme === "dark" ? "-dark" : ""}.mp4`);
  await renderMedia({ composition, serveUrl, codec: "h264", outputLocation, inputProps: props, envVariables: siteEnv(), chromiumOptions: { enableMultiProcessOnLinux: true }, ...(isDraft && { scale: 0.5, crf: 32, jpegQuality: 60 }) });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`${props.id}: ${seconds} s, ${(statSync(outputLocation).size / 1e6).toFixed(2)} MB`);
}
