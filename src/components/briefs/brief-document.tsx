import { cn } from "@/lib/utils";

export type BriefPayload = {
  title: string;
  date: string;
  sections: { section: string; label: string; lines: { text: string; ai_drafted: boolean; sources: string[] }[] }[];
};

/** Repeating diagonal reader name across the whole brief (rule 9). */
export function Watermark({ text, dark = false }: { text: string; dark?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <div className="absolute -inset-1/2 flex rotate-[-24deg] flex-col justify-around">
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} className={cn("whitespace-nowrap text-[13px] font-bold tracking-wider", dark ? "text-white/[0.07]" : "text-black/[0.07]")}>
            {Array.from({ length: 6 })
              .map(() => text)
              .join("      ")}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The brief as a reader gets it: on the phone mock, on paper and in the PDF. */
export function BriefDocument({ payload, watermark, variant }: { payload: BriefPayload; watermark: string; variant: "phone" | "print" }) {
  const phone = variant === "phone";
  return (
    <div className={cn("relative", phone ? "text-[13px] leading-snug" : "text-[11pt] leading-relaxed")}>
      <Watermark text={watermark} />
      <div className="relative">
        <p className={cn("font-extrabold", phone ? "text-[14px]" : "text-[18pt]")}>7 am brief · {payload.title}</p>
        <p className={cn("mb-2", phone ? "text-[11px] opacity-70" : "text-[10pt] text-[#555]")}>{payload.date}</p>
        {payload.sections.map((s) => (
          <section key={s.section} className={phone ? "mt-2" : "mt-4 break-inside-avoid"}>
            <p className={cn("font-bold uppercase tracking-wider", phone ? "text-[11px]" : "border-b border-[#ccc] pb-1 text-[9pt] text-[#cb2525]")}>{s.label}</p>
            <ul className={phone ? "mt-1 space-y-1" : "mt-2 space-y-2"}>
              {s.lines.map((l, i) => (
                <li key={i} className="flex gap-1.5">
                  <span aria-hidden>•</span>
                  <span>
                    {l.text}
                    <span className={cn("block", phone ? "text-[10px] text-[#555]" : "text-[8.5pt] text-[#666]")}>Source: {l.sources.join(", ")}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className={cn("mt-3 border-t pt-2", phone ? "border-black/10 text-[10px] opacity-70" : "border-[#ccc] text-[8.5pt] text-[#555]")}>
          AI drafted, human checked. {watermark}. Do not forward.
        </p>
      </div>
    </div>
  );
}
