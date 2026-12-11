"use client";

import { usePathname, useRouter } from "next/navigation";
import { Select } from "@/components/ui-premium/input";

export function ReaderPicker({
  readers,
  value,
}: {
  readers: { id: string; label: string }[];
  value: string;
}) {
  const router = useRouter();
  const path = usePathname();
  if (readers.length < 2) return null;
  return (
    <label className="flex items-center gap-2 text-body-sm">
      <span className="text-fg-2">Reader</span>
      <Select
        wrapperClassName="w-auto"
        value={value}
        onChange={(e) => router.replace(`${path}?reader=${e.target.value}`)}
      >
        {readers.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </Select>
    </label>
  );
}
