"use client";

import { useState } from "react";
import { useBusy } from "@/lib/hooks/use-busy";
import { Camera } from "lucide-react";
import { StatusPill } from "@/components/ui-premium/status-pill";
import { shrinkPhoto } from "@/lib/offline-queue";
import type { PlayRow } from "@/lib/queries/ops";
import { addProofAction } from "./actions";

export function PlayList({ plays, today, canProof }: { plays: PlayRow[]; today: string; canProof: boolean }) {
  if (!plays.length)
    return <p className="py-10 text-center text-body-sm text-fg-2">Nothing booked on this day.</p>;
  return (
    <ul className="flex max-h-[448px] flex-col divide-y divide-line overflow-y-auto" aria-label="Plays">
      {plays.map((p) => (
        <PlayItem key={p.id} p={p} today={today} canProof={canProof} />
      ))}
    </ul>
  );
}

function PlayItem({ p, today, canProof }: { p: PlayRow; today: string; canProof: boolean }) {
  const [pending, start] = useBusy();
  const [err, setErr] = useState<string | null>(null);
  const due = p.play_date <= today;
  return (
    <li className="flex items-center gap-3 py-2.5 text-body-sm" data-play-id={p.id}>
      {p.proof_photo_url ? (
        <a href={p.proof_photo_url} target="_blank" rel="noreferrer" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={p.proof_photo_url}
            alt={`Proof of play: ${p.film_title} at ${p.screen_label}`}
            className="aspect-video h-12 border border-line object-cover"
            loading="lazy"
          />
        </a>
      ) : (
        <div className="grid aspect-video h-12 shrink-0 place-items-center border border-dashed border-line text-[10px] text-fg-3">
          {due ? "No proof" : "Booked"}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-fg">{p.film_title}</p>
        <p className="truncate text-label text-fg-3">
          {p.seat_number ? `${p.seat_number} · ` : ""}
          {p.screen_label} · {p.size} · {p.slot}
        </p>
        {err && <p className="text-label text-accent">{err}</p>}
      </div>
      {p.screen_status !== "active" && (
        <StatusPill status="behind" className="capitalize">
          {p.screen_status}
        </StatusPill>
      )}
      {!p.proof_at && due && canProof && (
        <label
          className={`inline-flex h-8 cursor-pointer items-center gap-1.5  border border-line bg-surface-2 px-2.5 text-label text-fg transition-colors hover:border-line-strong hover:bg-surface-3 focus-within:outline-2 focus-within:outline-[var(--focus)] ${pending ? "opacity-50" : ""}`}
        >
          <Camera className="size-3.5" strokeWidth={1.75} aria-hidden /> Add proof
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={`Proof photo for ${p.film_title} at ${p.screen_label}`}
            disabled={pending}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const data = await shrinkPhoto(f);
              start(async () => {
                const r = await addProofAction(p.id, data);
                if (!r.ok) setErr(r.error);
              });
            }}
          />
        </label>
      )}
    </li>
  );
}
