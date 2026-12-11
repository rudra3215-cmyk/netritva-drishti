"use client";

import dynamic from "next/dynamic";

/** Leaflet touches window, so it only loads in the browser. */
export const BoothMapLazy = dynamic(() => import("./booth-map"), {
  ssr: false,
  loading: () => (
    <div className="h-[512px] animate-shimmer border border-line" role="status">
      <span className="sr-only">Loading booth map</span>
    </div>
  ),
});
