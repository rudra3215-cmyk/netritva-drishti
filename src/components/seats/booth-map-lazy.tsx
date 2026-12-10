"use client";

import dynamic from "next/dynamic";

/** Leaflet touches window, so it only loads in the browser. */
export const BoothMapLazy = dynamic(() => import("./booth-map"), {
  ssr: false,
  loading: () => <div className="grid h-[420px] place-items-center rounded-md border border-line text-sm text-muted">Loading booth map…</div>,
});
