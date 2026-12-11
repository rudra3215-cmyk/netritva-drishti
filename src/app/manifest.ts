import type { MetadataRoute } from "next";
import { tokens } from "@/styles/tokens";

/** The web app manifest: the red monogram from the brand kit (brand/logos). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Netritva Drishti",
    short_name: "Drishti",
    description: "AI war room prototype (sample data)",
    start_url: "/",
    display: "standalone",
    background_color: tokens.dark.bg,
    theme_color: tokens.dark.bg,
    icons: [
      { src: "/icons/red-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/red-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/red-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
