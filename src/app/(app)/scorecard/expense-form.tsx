"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { addExpenseAction } from "../screens/actions";

export function ExpenseForm({ seats, today }: { seats: { id: string; label: string }[]; today: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [f, setF] = useState({ seat_id: "", item: "", vendor: "", amount: "", invoice_ref: "", spent_on: today });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const input = "w-full rounded-md border border-line bg-bg px-2 py-1.5";
  return (
    <form
      aria-label="Book an expense"
      className="grid grid-cols-2 gap-2 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await addExpenseAction({ seat_id: f.seat_id, item: f.item, vendor: f.vendor, amount_inr: Number(f.amount), invoice_ref: f.invoice_ref || undefined, spent_on: f.spent_on });
          setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
          if (r.ok) {
            setF({ ...f, item: "", vendor: "", amount: "", invoice_ref: "" });
            router.refresh();
          }
        });
      }}
    >
      <label className="col-span-2">
        Candidate seat
        <select required aria-label="Candidate seat" className={input} value={f.seat_id} onChange={set("seat_id")}>
          <option value="">Pick one seat</option>
          {seats.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label className="col-span-2">
        Item
        <input required minLength={3} className={input} value={f.item} onChange={set("item")} />
      </label>
      <label>
        Vendor
        <input required minLength={2} className={input} value={f.vendor} onChange={set("vendor")} />
      </label>
      <label>
        Amount (₹)
        <input required inputMode="numeric" className={`${input} tabular`} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/\D/g, "") })} />
      </label>
      <label>
        Invoice ref
        <input className={input} value={f.invoice_ref} onChange={set("invoice_ref")} />
      </label>
      <label>
        Date
        <input type="date" max={today} required className={input} value={f.spent_on} onChange={set("spent_on")} />
      </label>
      <Button type="submit" className="col-span-2" disabled={pending || !f.seat_id}>
        Book expense
      </Button>
      {msg && (
        <p role="status" className={`col-span-2 text-xs ${msg.ok ? "text-ok" : "text-bad"}`}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
