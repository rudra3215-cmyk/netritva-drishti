"use client";

import { usePathname, useRouter } from "next/navigation";

export function ReaderPicker({ readers, value }: { readers: { id: string; label: string }[]; value: string }) {
  const router = useRouter();
  const path = usePathname();
  if (readers.length < 2) return null;
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted">Reader</span>
      <select className="h-9 rounded-md border border-line bg-panel-2 px-2" value={value} onChange={(e) => router.replace(`${path}?reader=${e.target.value}`)}>
        {readers.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </select>
    </label>
  );
}
