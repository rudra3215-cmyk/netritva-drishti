/**
 * Fonts, self-hosted from npm packages through next/font (no call to any
 * font service at build or run time). next/font adds size-matched fallbacks,
 * so text does not jump when the real font arrives.
 *
 * Inter: body and UI. Montserrat: display and headings.
 * Noto Sans Devanagari: Hindi, and the rupee sign, which the Latin files lack.
 */
import localFont from "next/font/local";

export const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-inter",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const montserrat = localFont({
  src: "../../node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-montserrat",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const notoDeva = localFont({
  src: [
    { path: "../../node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff2", weight: "400" },
    { path: "../../node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-600-normal.woff2", weight: "600" },
  ],
  display: "swap",
  variable: "--font-noto-deva",
  fallback: ["sans-serif"],
});
