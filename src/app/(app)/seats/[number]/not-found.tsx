import Link from "next/link";
import { MapPinOff } from "lucide-react";
import { Button } from "@/components/ui-premium/button";

export default function NotFound() {
  return (
    <div className="mx-auto mt-16 flex max-w-md flex-col items-center gap-3 rounded-card border border-line bg-surface-1 p-8 text-center shadow-highlight">
      <span className="grid size-11 place-items-center rounded-full bg-surface-3 text-fg-2">
        <MapPinOff className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <h1 className="font-display text-heading text-fg">No such seat in this campaign</h1>
      <p className="text-body-sm text-fg-2">Check the number, or switch campaign in the sidebar.</p>
      <Button variant="secondary" className="mt-2" asChild>
        <Link href="/seats">See all seats</Link>
      </Button>
    </div>
  );
}
