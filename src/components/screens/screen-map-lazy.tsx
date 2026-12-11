"use client";

import dynamic from "next/dynamic";

export const ScreenMapLazy = dynamic(() => import("./screen-map"), {
  ssr: false,
  loading: () => (
    <div className="h-[448px] animate-shimmer border border-line" role="status">
      <span className="sr-only">Loading screen map</span>
    </div>
  ),
});
