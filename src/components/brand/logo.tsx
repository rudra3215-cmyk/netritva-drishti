import { cn } from "@/lib/utils";

/**
 * The two logos from the brand kit (brand/logos, copied to public/brand), as
 * files: never retyped in a font (BRAND_BRIEF.md 2 and 3).
 *
 * Drishti is the product and leads inside the app (Logo). Netritva is the
 * maker and signs the work, small (NetritvaLogo): the login foot, the sidebar
 * foot, the PDF footer.
 *
 * tone "auto" shows the cream file on Night and the ink file on Paper.
 * Self-contained tiles ("on-red", "on-black", the icons and the Netritva
 * monograms) look the same on any ground.
 */
type DrishtiKind = "lockup" | "wordmark" | "mark" | "icon";
type NetritvaKind = "lockup" | "wordmark" | "monogram";
type Tone = "auto" | "cream" | "ink" | "on-red" | "on-black" | "red" | "black";

type Props = {
  /** Width in px; the height follows the file's own proportions. */
  width: number;
  tone?: Tone;
  className?: string;
  /** True where the product name is already written next to the logo. */
  decorative?: boolean;
};

const RATIO: Record<string, number> = {
  "drishti-lockup": 893 / 291,
  "drishti-wordmark": 628 / 210,
  "drishti-mark": 1,
  "drishti-icon": 1,
  "netritva-lockup": 874 / 316,
  "netritva-wordmark": 874 / 168,
  "netritva-monogram": 1,
};

const ALT: Record<string, string> = {
  "drishti-lockup": "Drishti by Netritva, दृष्टि",
  "netritva-lockup": "Netritva, नेतृत्व",
};

/** Below these widths a logo is not legible: use the eye mark (BRAND_BRIEF.md 2 and 3). */
export const MIN_WIDTH = { drishtiLockup: 160, drishtiWordmark: 80, netritvaWordmark: 96 } as const;

function render(
  brand: "drishti" | "netritva",
  kind: string,
  { width, tone = "auto", className, decorative = false }: Props,
) {
  const key = `${brand}-${kind}`;
  const height = Math.round(width / RATIO[key]!);
  const alt = decorative ? "" : (ALT[key] ?? (brand === "drishti" ? "Drishti" : "Netritva"));
  const base = brand === "drishti" ? `/brand/drishti/${key}` : `/brand/${key}`;
  const img = (t: string, extra?: string) => (
    // A plain img: the SVGs are tiny static files and need no resizing.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${base}-${t}.svg`}
      alt={alt}
      width={width}
      height={height}
      draggable={false}
      className={cn("block shrink-0 select-none", extra, className)}
    />
  );
  if (tone !== "auto") return img(tone);
  if (kind === "monogram") return img("red");
  if (kind === "icon") return img("black");
  return (
    <>
      {img("ink", "dark:hidden")}
      {img("cream", "hidden dark:block")}
    </>
  );
}

/** The Drishti logo: the product, which leads inside the app. */
export function Logo({ kind, ...props }: Props & { kind: DrishtiKind }) {
  return render("drishti", kind, props);
}

/** The Netritva logo: the maker's mark, shown small. */
export function NetritvaLogo({ kind, ...props }: Props & { kind: NetritvaKind }) {
  return render("netritva", kind, props);
}
