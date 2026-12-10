import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(n: number): string {
  if (n >= 1_00_00_000) return `₹${(n / 1_00_00_000).toFixed(2)} cr`;
  if (n >= 1_00_000) return `₹${(n / 1_00_000).toFixed(1)} lakh`;
  return `₹${n.toLocaleString("en-IN")}`;
}
