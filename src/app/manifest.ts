import type { MetadataRoute } from "next";
import { tokens } from "@/styles/tokens";

/** The web app manifest: the Drishti eye on black, the default app icon (BRAND_BRIEF.md 2). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Drishti by Netritva",
    short_name: "Drishti",
    description: "AI war room prototype (sample data)",
    start_url: "/",
    display: "standalone",
    background_color: tokens.dark.bg,
    theme_color: tokens.dark.bg,
    icons: [
      { src: "/icons/drishti-black-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/drishti-black-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/drishti-black-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
