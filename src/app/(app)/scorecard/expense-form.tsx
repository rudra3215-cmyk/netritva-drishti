"use client";

import { useState } from "react";
import { useBusy } from "@/lib/hooks/use-busy";
import { Button } from "@/components/ui-premium/button";
import { Input, Select } from "@/components/ui-premium/input";
import { addExpenseAction } from "../screens/actions";

export function ExpenseForm({ seats, today }: { seats: { id: string; label: string }[]; today: string }) {
  const [pending, start] = useBusy();
  const [f, setF] = useState({
    seat_id: "",
    item: "",
    vendor: "",
    amount: "",
    invoice_ref: "",
    spent_on: today,
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF({ ...f, [k]: e.target.value });
  const lab = "flex flex-col gap-1.5 text-label text-fg-2";
  return (
    <form
      aria-label="Book an expense"
      className="grid grid-cols-2 gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await addExpenseAction({
            seat_id: f.seat_id,
            item: f.item,
            vendor: f.vendor,
            amount_inr: Number(f.amount),
            invoice_ref: f.invoice_ref || undefined,
            spent_on: f.spent_on,
          });
          setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
          if (r.ok) {
            setF({ ...f, item: "", vendor: "", amount: "", invoice_ref: "" });
          }
        });
      }}
    >
      <label className={`${lab} col-span-2`}>
        Candidate seat
        <Select required aria-label="Candidate seat" value={f.seat_id} onChange={set("seat_id")}>
          <option value="">Pick one seat</option>
          {seats.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>
      </label>
      <label className={`${lab} col-span-2`}>
        Item
        <Input required minLength={3} value={f.item} onChange={set("item")} />
      </label>
      <label className={lab}>
        Vendor
        <Input required minLength={2} value={f.vendor} onChange={set("vendor")} />
      </label>
      <label className={lab}>
        Amount (₹)
        <Input
          required
          inputMode="numeric"
          className="tabular"
          value={f.amount}
          onChange={(e) => setF({ ...f, amount: e.target.value.replace(/\D/g, "") })}
        />
      </label>
      <label className={lab}>
        Invoice ref
        <Input value={f.invoice_ref} onChange={set("invoice_ref")} />
      </label>
      <label className={lab}>
        Date
        <Input type="date" max={today} required value={f.spent_on} onChange={set("spent_on")} />
      </label>
      <Button
        type="submit"
        variant="primary"
        className="col-span-2 mt-1"
        loading={pending}
        disabled={!f.seat_id}
      >
        Book expense
      </Button>
      {msg && (
        <p role="status" className={`col-span-2 text-label ${msg.ok ? "text-gold-fg" : "text-accent"}`}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
