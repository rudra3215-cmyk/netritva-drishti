"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Camera } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { shrinkPhoto } from "@/lib/offline-queue";
import type { PlayRow } from "@/lib/queries/ops";
import { addProofAction } from "./actions";

export function PlayList({ plays, today, canProof }: { plays: PlayRow[]; today: string; canProof: boolean }) {
  if (!plays.length) return <p className="py-8 text-center text-sm text-muted">Nothing booked on this day.</p>;
  return (
    <ul className="flex max-h-[420px] flex-col divide-y divide-line overflow-y-auto" aria-label="Plays">
      {plays.map((p) => (
        <PlayItem key={p.id} p={p} today={today} canProof={canProof} />
      ))}
    </ul>
  );
}

function PlayItem({ p, today, canProof }: { p: PlayRow; today: string; canProof: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const due = p.play_date <= today;
  return (
    <li className="flex items-center gap-3 py-2 text-sm" data-play-id={p.id}>
      {p.proof_photo_url ? (
        <a href={p.proof_photo_url} target="_blank" rel="noreferrer" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.proof_photo_url} alt={`Proof of play: ${p.film_title} at ${p.screen_label}`} className="h-12 w-20 rounded object-cover" loading="lazy" />
        </a>
      ) : (
        <div className="grid h-12 w-20 shrink-0 place-items-center rounded border border-dashed border-line text-[10px] text-muted">{due ? "No proof" : "Booked"}</div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{p.film_title}</p>
        <p className="truncate text-xs text-muted">
          {p.seat_number ? `${p.seat_number} · ` : ""}
          {p.screen_label} · {p.size} · {p.slot}
        </p>
        {err && <p className="text-xs text-bad">{err}</p>}
      </div>
      {p.screen_status !== "active" && <Badge variant="bad">{p.screen_status}</Badge>}
      {!p.proof_at && due && canProof && (
        <label className={`inline-flex cursor-pointer items-center gap-1 rounded border border-line px-2 py-1 text-xs ${pending ? "opacity-50" : ""}`}>
          <Camera className="size-3.5" /> Add proof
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
                if (r.ok) router.refresh();
                else setErr(r.error);
              });
            }}
          />
        </label>
      )}
    </li>
  );
}
