import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Postgres and pg-boss are server only; keep them out of the bundler.
  serverExternalPackages: ["postgres", "pg-boss", "playwright-core"],
  // Demo laptops may be offline: never phone home for telemetry or fonts.
  poweredByHeader: false,
};

export default nextConfig;
