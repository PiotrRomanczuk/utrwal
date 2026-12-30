import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

const FONTS = [
  { family: "Bricolage Grotesque", file: "BricolageGrotesque-Bold.ttf", weight: "700" },
  { family: "Bricolage Grotesque", file: "BricolageGrotesque-ExtraBold.ttf", weight: "800" },
  { family: "IBM Plex Sans", file: "IBMPlexSans-Regular.ttf", weight: "400" },
  { family: "IBM Plex Sans", file: "IBMPlexSans-Medium.ttf", weight: "500" },
  { family: "IBM Plex Sans", file: "IBMPlexSans-SemiBold.ttf", weight: "600" },
  { family: "IBM Plex Mono", file: "IBMPlexMono-Regular.ttf", weight: "400" },
  { family: "IBM Plex Mono", file: "IBMPlexMono-Medium.ttf", weight: "500" },
];

/** Same faces as the feed slides; loadFont blocks the render until each file is ready. */
export const fontsReady = Promise.all(FONTS.map(({ family, file, weight }) => loadFont({ family, url: staticFile(`fonts/${file}`), weight })));
