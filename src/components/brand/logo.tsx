import { cn } from "@/lib/utils";

/**
 * The Netritva logo, from the brand kit's files in public/brand (copied from
 * brand/logos). Never retyped in a font (BRAND_BRIEF.md 2). The lettering is
 * outlined in the SVGs, so they render with no font.
 *
 * tone "auto" shows the cream file on Night and the ink file on Paper.
 * Self-contained tiles ("on-red", "on-black", and the monograms) look the same
 * on any ground.
 */
type Kind = "wordmark" | "lockup" | "monogram";
type Tone = "auto" | "cream" | "ink" | "on-red" | "on-black" | "red" | "black";

const RATIO: Record<Kind, number> = { wordmark: 874 / 168, lockup: 874 / 316, monogram: 1 };

/** Below this width the wordmark is not legible: use the monogram (BRAND_BRIEF.md 2). */
export const WORDMARK_MIN = 96;

function file(kind: Kind, tone: Exclude<Tone, "auto">) {
  return `/brand/netritva-${kind}-${tone}.svg`;
}

export function Logo({
  kind,
  tone = "auto",
  width,
  className,
  decorative = false,
}: {
  kind: Kind;
  tone?: Tone;
  /** Width in px; the height follows the file's own proportions. */
  width: number;
  className?: string;
  /** True where the product name is already written next to the logo. */
  decorative?: boolean;
}) {
  const height = Math.round(width / RATIO[kind]);
  const alt = decorative ? "" : kind === "lockup" ? "Netritva, नेतृत्व" : "Netritva";
  const img = (src: string, extra?: string) => (
    // A plain img: the SVGs are tiny static files and need no resizing.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      draggable={false}
      className={cn("block shrink-0 select-none", extra, className)}
    />
  );
  if (tone !== "auto") return img(file(kind, tone));
  if (kind === "monogram") return img(file(kind, "red"));
  return (
    <>
      {img(file(kind, "ink"), "dark:hidden")}
      {img(file(kind, "cream"), "hidden dark:block")}
    </>
  );
}
