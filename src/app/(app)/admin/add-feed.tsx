"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui-premium/button";
import { Input, Select } from "@/components/ui-premium/input";
import { useBusy } from "@/lib/hooks/use-busy";
import { addFeedAction } from "./actions";

const lab = "flex flex-col gap-1.5 text-label text-fg-2";

/** Admin only: add a public RSS feed for this campaign. */
export function AddFeed({ languages }: { languages: { code: string; name: string }[] }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [language, setLanguage] = useState(languages[0]?.code ?? "hi");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, run] = useBusy();

  return (
    <form
      className="flex flex-col gap-3 border-t border-line p-5"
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
      <p className="text-label text-fg-3">Add a public RSS feed</p>
      <label className={lab}>
        Name
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="For example: a Hindi daily, Lucknow edition"
          required
        />
      </label>
      <label className={lab}>
        RSS address
        <Input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          required
        />
      </label>
      <label className={lab}>
        Language
        <Select value={language} onChange={(e) => setLanguage(e.target.value)}>
          {languages.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </Select>
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" loading={busy}>
          <Plus aria-hidden /> Add feed
        </Button>
        {msg && (
          <p role="status" className={msg.ok ? "text-label text-gold-fg" : "text-label text-accent"}>
            {msg.text}
          </p>
        )}
      </div>
    </form>
  );
}
