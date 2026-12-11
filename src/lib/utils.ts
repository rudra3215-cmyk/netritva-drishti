import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge must know the custom type sizes, or it reads `text-body` as a
 * colour and drops a real colour like `text-cream` that sits beside it.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["hero", "headline", "stat", "title", "lede", "table", "caption", "eyebrow", "display", "display-sm", "heading", "heading-sm", "body", "body-sm", "label"],
      radius: ["input", "card", "panel"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(n: number): string {
  if (n >= 1_00_00_000) return `₹${(n / 1_00_00_000).toFixed(2)} cr`;
  if (n >= 1_00_000) return `₹${(n / 1_00_000).toFixed(1)} lakh`;
  return `₹${n.toLocaleString("en-IN")}`;
}
