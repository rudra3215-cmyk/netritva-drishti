"use client";

import dynamic from "next/dynamic";

export const ScreenMapLazy = dynamic(() => import("./screen-map"), {
  ssr: false,
  loading: () => <div className="grid h-[380px] place-items-center rounded-md border border-line text-sm text-muted">Loading screen map…</div>,
});
