import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { montserrat, notoDeva } from "./fonts";
import { HydrationMark } from "@/components/hydration-mark";
import { MotionProvider } from "@/components/motion-provider";

export const metadata: Metadata = {
  // Shared links need an absolute address for the share image (src/app/opengraph-image.png).
  // Render sets RENDER_EXTERNAL_URL; locally it falls back to the dev server.
  metadataBase: new URL(process.env.RENDER_EXTERNAL_URL || `http://localhost:${process.env.PORT || 3000}`),
  title: "Netritva Drishti",
  description: "AI war room prototype (sample data)",
  openGraph: {
    title: "Netritva Drishti",
    description: "AI war room prototype (sample data)",
    siteName: "Netritva Drishti",
    type: "website",
  },
  // The brand kit's monogram: red by default, black where the browser is in dark mode.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icons/red-32.png", sizes: "32x32", type: "image/png", media: "(prefers-color-scheme: light)" },
      {
        url: "/icons/black-32.png",
        sizes: "32x32",
        type: "image/png",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    apple: { url: "/icons/red-180.png", sizes: "180x180" },
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // War room screens default to dark (they run on a TV); light is for print and mobile.
  const theme = (await cookies()).get("drishti_theme")?.value === "light" ? "" : "dark";
  return (
    <html lang="en" className={`${theme} ${montserrat.variable} ${notoDeva.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <HydrationMark />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
