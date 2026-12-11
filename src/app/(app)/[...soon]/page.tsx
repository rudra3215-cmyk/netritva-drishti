import { notFound } from "next/navigation";
import { Construction } from "lucide-react";
import { NAV } from "@/lib/nav";
import { Card } from "@/components/ui-premium/card";
import { EmptyState } from "@/components/empty-state";

/** Placeholder for screens from later milestones, so the nav never 404s in a demo. */
export default async function Soon({ params }: { params: Promise<{ soon: string[] }> }) {
  const { soon } = await params;
  const item = NAV.find((n) => n.href === `/${soon[0]}`);
  if (!item) notFound();
  return (
    <Card>
      <EmptyState
        icon={Construction}
        title={`${item.label} arrives in milestone ${item.milestone}`}
        hint="This screen is part of the prototype plan (docs/plan.md) and is not built yet."
      />
    </Card>
  );
}
