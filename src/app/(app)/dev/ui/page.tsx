import { notFound } from "next/navigation";
import { FileText, Inbox, Search } from "lucide-react";
import { Button } from "@/components/ui-premium/button";
import { Card, CardBody, CardHeader } from "@/components/ui-premium/card";
import { StatusPill } from "@/components/ui-premium/status-pill";
import { Stat } from "@/components/ui-premium/stat";
import { Table, THead, Th, Tr, Td, SkeletonRows, TableEmpty } from "@/components/ui-premium/table";
import { Skeleton } from "@/components/ui-premium/skeleton";
import { Input, Label, Select, Textarea } from "@/components/ui-premium/input";
import { Icon } from "@/components/ui-premium/icon";
import { KitInteractive } from "./client";

export const metadata = { title: "UI kit" };

const SWATCHES = [
  "bg",
  "surface-1",
  "surface-2",
  "surface-3",
  "line",
  "line-strong",
  "text",
  "text-2",
  "text-3",
  "red",
  "gold",
  "amber",
  "blue",
  "cream",
];

/** Every premium primitive in every state. Open in demo builds and in development only. */
export default function UiKit() {
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "true") notFound();
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10">
      <header className="flex flex-col gap-2">
        <p className="text-label text-fg-3">Design system</p>
        <h1 className="font-display text-display">UI kit</h1>
        <p className="max-w-2xl text-body text-fg-2">
          Every primitive the app is built from, in every state. Switch the theme from the sidebar to check
          both.
        </p>
      </header>

      <Section title="Colour">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {SWATCHES.map((s) => (
            <div key={s} className="flex flex-col gap-1.5">
              <div className="h-14 border border-line" style={{ background: `var(--${s})` }} />
              <code className="text-label text-fg-2">--{s}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type">
        <div className="flex flex-col gap-3">
          <div className="font-display text-display">Display 40 · 1,24,500</div>
          <div className="font-display text-display-sm">Display small 32</div>
          <div className="text-heading">Heading 22, sentence case</div>
          <div className="text-heading-sm">Heading small 18</div>
          <div className="text-body">
            Body 15. The 07:00 brief goes to 70 seat leads after a human checks it.
          </div>
          <div className="text-body-sm text-fg-2">Body small 14, secondary text.</div>
          <div className="text-label text-fg-3">Label 12, quiet</div>
          <div className="deva text-body" lang="hi">
            हिंदी पाठ: सुबह 7 बजे का ब्रीफ़ ₹40 लाख सीमा
          </div>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="gold">Approve</Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
            <Button variant="primary" loading>
              Loading
            </Button>
            <Button variant="secondary" size="icon" aria-label="Search">
              <Search />
            </Button>
            <Button variant="secondary" size="sm">
              Small
            </Button>
          </div>
          <KitInteractive />
        </div>
      </Section>

      <Section title="Status pills">
        <div className="flex flex-wrap gap-3">
          <StatusPill status="live" />
          <StatusPill status="approved" />
          <StatusPill status="review" />
          <StatusPill status="behind" />
          <StatusPill status="draft" />
        </div>
      </Section>

      <Section title="Stats">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardBody>
              <Stat label="Live seats" value={58} of={70} delta={6} />
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <Stat label="Booths reporting" value={10847} delta={-212} />
            </CardBody>
          </Card>
          <Card interactive>
            <CardBody>
              <Stat label="Interactive card" value={36} of={70} />
            </CardBody>
          </Card>
        </div>
      </Section>

      <Section title="Card">
        <Card className="max-w-md">
          <CardHeader
            label="Top issues tonight"
            action={
              <Button variant="ghost" size="sm">
                View all
              </Button>
            }
          />
          <CardBody className="text-body-sm text-fg-2">
            A card has a 1px hairline, a top highlight and 20px padding. The label sits quietly at the top.
          </CardBody>
        </Card>
      </Section>

      <Section title="Table">
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="overflow-hidden">
            <Table>
              <THead>
                <tr>
                  <Th>Seat</Th>
                  <Th>Status</Th>
                  <Th numeric>Margin 2022</Th>
                </tr>
              </THead>
              <tbody>
                <Tr>
                  <Td>Seat 390</Td>
                  <Td>
                    <StatusPill status="live" />
                  </Td>
                  <Td numeric>+4,312</Td>
                </Tr>
                <Tr selected>
                  <Td>Seat 391 (selected)</Td>
                  <Td>
                    <StatusPill status="review" />
                  </Td>
                  <Td numeric>−1,208</Td>
                </Tr>
                <Tr>
                  <Td>Seat 392</Td>
                  <Td>
                    <StatusPill status="behind" />
                  </Td>
                  <Td numeric>+12,040</Td>
                </Tr>
              </tbody>
            </Table>
          </Card>
          <div className="flex flex-col gap-4">
            <Card className="overflow-hidden">
              <Table>
                <tbody>
                  <SkeletonRows rows={3} cols={3} />
                </tbody>
              </Table>
            </Card>
            <Card className="overflow-hidden">
              <Table>
                <tbody>
                  <TableEmpty
                    cols={3}
                    icon={<Icon as={Inbox} size={20} />}
                    title="Nothing waiting for approval"
                    action={
                      <Button variant="secondary" size="sm">
                        Open briefs
                      </Button>
                    }
                  />
                </tbody>
              </Table>
            </Card>
          </div>
        </div>
      </Section>

      <Section title="Skeleton">
        <div className="flex max-w-md flex-col gap-2">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </Section>

      <Section title="Inputs">
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="kit-text">Text</Label>
            <Input id="kit-text" placeholder="Seat number" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="kit-select">Select</Label>
            <Select id="kit-select" defaultValue="hi">
              <option value="hi">Hindi</option>
              <option value="en">English</option>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="kit-disabled">Disabled</Label>
            <Input id="kit-disabled" disabled defaultValue="Locked after approval" />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="kit-area">Textarea</Label>
            <Textarea id="kit-area" rows={3} placeholder="Reviewer note" />
          </div>
        </div>
      </Section>

      <Section title="Icons">
        <div className="flex items-center gap-4 text-fg-2">
          <Icon as={FileText} />
          <Icon as={FileText} size={20} />
          <Icon as={FileText} size={20} active />
          <span className="text-label text-fg-3">16 and 20px, stroke 1.75, quiet unless active</span>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`kit-${title}`} className="flex flex-col gap-4">
      <h2 id={`kit-${title}`} className="text-heading">
        {title}
      </h2>
      {children}
    </section>
  );
}
