"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBusy } from "@/lib/hooks/use-busy";
import { addFeedAction } from "./actions";

const field = "h-9 w-full rounded-md border border-line bg-panel-2 px-2 text-sm";

/** Admin only: add a public RSS feed for this campaign. */
export function AddFeed({ languages }: { languages: { code: string; name: string }[] }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [language, setLanguage] = useState(languages[0]?.code ?? "hi");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, run] = useBusy();

  return (
    <form
      className="flex flex-col gap-2 border-t border-line px-4 py-3"
      aria-label="Add a news feed"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const r = await addFeedAction({ name, url, language });
          if (r.ok) {
            setName("");
            setUrl("");
            setMsg({ ok: true, text: "Feed added. The next run reads it when demo mode is off." });
          } else setMsg({ ok: false, text: r.error });
        });
      }}
    >
      <p className="text-xs font-bold uppercase tracking-widest text-muted">Add a public RSS feed</p>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        Name
        <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: a Hindi daily, Lucknow edition" required />
      </label>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        RSS address
        <input className={field} type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." required />
      </label>
      <label className="flex flex-col gap-1 text-xs font-semibold">
        Language
        <select className={field} value={language} onChange={(e) => setLanguage(e.target.value)}>
          {languages.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={busy}>
          <Plus aria-hidden /> Add feed
        </Button>
        {msg && (
          <p role="status" className={msg.ok ? "text-xs text-ok" : "text-xs text-bad"}>
            {msg.text}
          </p>
        )}
      </div>
    </form>
  );
}
