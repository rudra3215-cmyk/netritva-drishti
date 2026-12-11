import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { inter, montserrat, notoDeva } from "./fonts";
import { HydrationMark } from "@/components/hydration-mark";
import { MotionProvider } from "@/components/motion-provider";

export const metadata: Metadata = {
  title: "Netritva Drishti",
  description: "AI war room prototype (sample data)",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // War room screens default to dark (they run on a TV); light is for print and mobile.
  const theme = (await cookies()).get("drishti_theme")?.value === "light" ? "" : "dark";
  return (
    <html lang="en" className={`${theme} ${inter.variable} ${montserrat.variable} ${notoDeva.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <HydrationMark />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
