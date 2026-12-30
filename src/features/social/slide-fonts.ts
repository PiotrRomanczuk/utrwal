// next/og's Tailwind has no config, so fonts are registered under the family names its utilities
// resolve to: font-sans → IBM Plex Sans (also the default), font-mono → Plex Mono, font-serif → Bricolage
// (the display face used for headings). Static TTFs only; see fonts/README.md.
export const SLIDE_FONTS = [
  { name: "ui-sans-serif", file: "IBMPlexSans-Regular.ttf", weight: 400 },
  { name: "ui-sans-serif", file: "IBMPlexSans-Medium.ttf", weight: 500 },
  { name: "ui-sans-serif", file: "IBMPlexSans-SemiBold.ttf", weight: 600 },
  { name: "ui-monospace", file: "IBMPlexMono-Regular.ttf", weight: 400 },
  { name: "ui-monospace", file: "IBMPlexMono-Medium.ttf", weight: 500 },
  { name: "ui-serif", file: "BricolageGrotesque-ExtraBold.ttf", weight: 800 },
] as const;
